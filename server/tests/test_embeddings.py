"""Embedding tests with the real model: downloads ~1.5 GB on first run, then takes a few
seconds. Skip with: uv run pytest -m "not model"."""

import numpy as np
import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from research_agent.agent.embeddings import QueryTask, format_document, get_embedder
from research_agent.db.enums import JobDepth, SourceStatus
from research_agent.db.models import EMBEDDING_DIM, ResearchJob, Source, SourceChunk
from research_agent.db.session import engine

pytestmark = pytest.mark.model

PASSAGES = [
    ("Remote workers in a randomized trial were 13% more productive.", "Remote work study"),
    ("Sourdough bread uses a fermented starter of flour and water.", "Baking basics"),
    ("The northern lights are caused by charged particles from the sun.", None),
]


def test_format_document() -> None:
    assert format_document("body", "  A \n title ") == "title: A title | text: body"
    assert format_document("body", None) == "title: none | text: body"


def test_shapes_normalization_and_ranking() -> None:
    embedder = get_embedder()
    docs = embedder.embed_documents(PASSAGES)
    query = embedder.embed_queries(["Does working from home make people more productive?"])

    assert docs.shape == (3, EMBEDDING_DIM)
    assert np.allclose(np.linalg.norm(docs, axis=1), 1.0, atol=1e-3)
    assert not np.isnan(docs).any()
    assert int(np.argmax(docs @ query[0])) == 0

    claim = embedder.embed_queries(["Auroras come from solar particles."], QueryTask.FACT_CHECKING)
    assert int(np.argmax(docs @ claim[0])) == 2

    assert embedder.embed_documents([]).shape == (0, EMBEDDING_DIM)


async def test_store_and_search_in_postgres() -> None:
    embedder = get_embedder()
    vectors = await embedder.aembed_documents(PASSAGES)
    (query,) = await embedder.aembed_queries(["What causes auroras?"])

    async with engine.connect() as conn:
        trans = await conn.begin()
        session = AsyncSession(bind=conn)
        job = ResearchJob(user_id="u", query="q", depth=JobDepth.QUICK)
        session.add(job)
        await session.flush()
        src = Source(
            job_id=job.id, url="u", canonical_url="u", domain="d", status=SourceStatus.READ
        )
        session.add(src)
        await session.flush()
        for i, ((text, _), vec) in enumerate(zip(PASSAGES, vectors, strict=True)):
            session.add(
                SourceChunk(
                    source_id=src.id,
                    job_id=job.id,
                    chunk_index=i,
                    content=text,
                    token_count=10,
                    char_start=0,
                    char_end=len(text),
                    embedding=vec,
                )
            )
        await session.flush()

        best = await session.scalar(
            select(SourceChunk.chunk_index)
            .where(SourceChunk.job_id == job.id)
            .order_by(SourceChunk.embedding.cosine_distance(query))
            .limit(1)
        )
        assert best == 2
        await trans.rollback()
