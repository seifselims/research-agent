"""Text embeddings with EmbeddingGemma 2, run inside the worker process.

The API never imports this module (it never runs research), so torch is only loaded by workers.
Model notes (from the model card, https://huggingface.co/google/embeddinggemma-2):
- Text only: the vision and audio encoders are not loaded (270M params instead of 740M).
- Queries and documents get different prefixes; documents carry their page title.
- Never run in float16 (silently returns NaN): float32 on CPU/MPS, bfloat16 on CUDA if supported.
- Vectors are L2-normalized, so cosine distance and inner product rank identically.

Pre-download the model (~1.5 GB: the full multimodal checkpoint; only the text weights are
loaded) with:  uv run python -m research_agent.agent.embeddings
"""

import asyncio
import os
import re
import threading
from collections.abc import Sequence
from enum import StrEnum
from functools import lru_cache

import numpy as np

from research_agent.config import get_settings
from research_agent.db.models import EMBEDDING_DIM

# Hugging Face reads HF_HOME when its libraries are first imported, so set it before any of
# them load (they're imported lazily below). Keeps downloads inside the project.
os.environ["HF_HOME"] = str(get_settings().hf_home)

MAX_TOKENS = 8192  # model context; longer inputs are truncated


class QueryTask(StrEnum):
    """Which query prefix to use. Values are the model's built-in prompt names."""

    SEARCH = "SearchQuery"  # Analyze: find passages for a sub-question
    QUESTION_ANSWERING = "QuestionAnswering"
    FACT_CHECKING = "FactChecking"  # Verify: find the passage behind a claim


def format_document(text: str, title: str | None = None) -> str:
    """Document format from the model card: `title: {title} | text: {content}`."""
    clean_title = re.sub(r"\s+", " ", title).strip() if title else ""
    return f"title: {clean_title or 'none'} | text: {text}"


def _pick_device_and_dtype(device: str | None):  # noqa: ANN202 (torch types are lazy-imported)
    import torch

    if device is None:
        if torch.cuda.is_available():
            device = "cuda"
        elif torch.backends.mps.is_available():
            device = "mps"
        else:
            device = "cpu"
    use_bf16 = device.startswith("cuda") and torch.cuda.is_bf16_supported()
    return device, (torch.bfloat16 if use_bf16 else torch.float32)


class Embedder:
    def __init__(self, model_name: str, device: str | None = None, batch_size: int = 32) -> None:
        from sentence_transformers import SentenceTransformer

        device, dtype = _pick_device_and_dtype(device)
        self.model: SentenceTransformer = SentenceTransformer(
            model_name,
            device=device,
            # Explicit too, in case another import loaded huggingface_hub before HF_HOME was set.
            cache_folder=str(get_settings().hf_home / "hub"),
            model_kwargs={"torch_dtype": dtype},
            config_kwargs={"vision_config": None, "audio_config": None},
        )
        self.model.max_seq_length = MAX_TOKENS  # the checkpoint leaves this unset
        self.batch_size = batch_size
        # One encode at a time per process: keeps memory predictable when called from threads.
        self._lock = threading.Lock()

        dim = self.model.get_embedding_dimension()
        if dim != EMBEDDING_DIM:
            raise RuntimeError(
                f"{model_name} outputs {dim}-dim vectors but the schema expects {EMBEDDING_DIM} "
                "(db/models.py EMBEDDING_DIM). Change both together, with a migration."
            )

    def _encode(self, texts: Sequence[str], prompt_name: str | None = None) -> np.ndarray:
        with self._lock:
            return self.model.encode(
                list(texts),
                prompt_name=prompt_name,
                batch_size=self.batch_size,
                normalize_embeddings=True,
                convert_to_numpy=True,
            )

    def embed_documents(self, docs: Sequence[tuple[str, str | None]]) -> np.ndarray:
        """Embed chunks. `docs` holds (chunk_text, source_title) pairs. Returns (n, dim)."""
        if not docs:
            return np.empty((0, EMBEDDING_DIM), dtype=np.float32)
        return self._encode([format_document(text, title) for text, title in docs])

    def embed_queries(
        self, queries: Sequence[str], task: QueryTask = QueryTask.SEARCH
    ) -> np.ndarray:
        """Embed search queries / claims with the task's prefix. Returns (n, dim)."""
        if not queries:
            return np.empty((0, EMBEDDING_DIM), dtype=np.float32)
        return self._encode(queries, prompt_name=task.value)

    # Async wrappers: encoding is CPU/GPU-bound, so run it in a thread to keep the worker's
    # event loop (heartbeats, cancel checks) responsive.
    async def aembed_documents(self, docs: Sequence[tuple[str, str | None]]) -> np.ndarray:
        return await asyncio.to_thread(self.embed_documents, docs)

    async def aembed_queries(
        self, queries: Sequence[str], task: QueryTask = QueryTask.SEARCH
    ) -> np.ndarray:
        return await asyncio.to_thread(self.embed_queries, queries, task)


@lru_cache
def get_embedder() -> Embedder:
    """The process-wide embedder, loaded on first use (takes a few seconds)."""
    s = get_settings()
    return Embedder(s.embedding_model, s.embedding_device, s.embedding_batch_size)


if __name__ == "__main__":
    embedder = get_embedder()
    print(
        f"Loaded {get_settings().embedding_model} on {embedder.model.device}: "
        f"{embedder.model.get_embedding_dimension()} dims"
    )
