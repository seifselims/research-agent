from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

# server/ (this file is server/src/research_agent/config.py)
SERVER_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """App settings, read from environment variables and `server/.env`."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    environment: str = "development"
    database_url: str = "postgresql+asyncpg://research:research@localhost:5432/research_agent"
    db_echo: bool = False

    # Per-user limits. Usage is counted from research_jobs (no counter table); every job
    # created counts, whatever its final state. Units per depth: db/enums.py DEPTH_UNITS.
    daily_unit_limit: int = 30  # rolling 24-hour window
    max_concurrent_jobs: int = 2  # jobs not yet in a final state

    # Embeddings (worker only). Output size must equal db.models.EMBEDDING_DIM.
    embedding_model: str = "google/embeddinggemma-2"
    embedding_device: str | None = None  # None = auto: cuda > mps > cpu
    embedding_batch_size: int = 32
    # Where Hugging Face stores downloaded models. Inside the project (git-ignored), so
    # deleting the project removes them. Override with HF_HOME (e.g. a Docker volume).
    hf_home: Path = SERVER_DIR / ".cache" / "huggingface"

    # LLMs (worker only), called through LiteLLM: "provider/model". Default is the Gemini
    # API free tier (key from https://aistudio.google.com/apikey; free-tier prompts may be
    # used by Google to improve its products). One model per pipeline stage, so a stage can
    # be moved to a different or paid model by changing .env only. All stages use 3.5
    # Flash-Lite: on the free tier 3.8 Flash and 4 Hydrogen were mostly overloaded (503s,
    # hangs) while Flash-Lite answered in ~1 s.
    gemini_api_key: SecretStr | None = None
    plan_model: str = "gemini/gemini-3.5-flash-lite"
    select_model: str = "gemini/gemini-3.5-flash-lite"
    analyze_model: str = "gemini/gemini-3.5-flash-lite"
    write_model: str = "gemini/gemini-3.5-flash-lite"
    verify_model: str = "gemini/gemini-3.5-flash-lite"
    # Used when a stage's model still fails after retries (free-tier models often return
    # 503 "high demand" or hang). Empty = no fallback.
    llm_fallback_model: str = "gemini/gemini-3.1-flash-lite"
    llm_max_retries: int = 2  # LiteLLM retries with backoff (429s, 5xx, timeouts)
    llm_timeout_s: float = 60.0  # per attempt; keep short so an overloaded model fails fast

    # Web search (worker only): Tavily. Free plan: 1,000 credits a month, no card
    # (https://app.tavily.com). A basic search costs 1 credit, advanced 2; Extract costs
    # 1 credit per 5 URLs (2 for advanced) and is only a fallback when our own fetch fails.
    tavily_api_key: SecretStr | None = None
    search_depth: Literal["basic", "advanced"] = "basic"
    search_max_results: int = 8  # per query; Select picks from these
    search_timeout_s: float = 20.0
    search_max_retries: int = 2  # retries on 429, 5xx and network errors, with backoff


@lru_cache
def get_settings() -> Settings:
    return Settings()
