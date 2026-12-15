"""Schema smoke tests against the real database (needs `docker compose up -d db` and
`alembic upgrade head`). Each test runs in a transaction that is rolled back."""

from collections.abc import AsyncIterator

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from research_agent.db.enums import JobDepth, JobStatus, SourceStatus
from research_agent.db.models import (
    EMBEDDING_DIM,
    ClaimCitation,
    Evidence,
    JobEvent,
    Report,
    ReportClaim,
    ReportSource,
    ResearchJob,
    RunMetrics,
    Source,
    SourceChunk,
    SubQuestion,
)
from research_agent.db.session import engine


@pytest.fixture
async def session() -> AsyncIterator[AsyncSession]:
    async with engine.connect() as conn:
        trans = await conn.begin()
        async with AsyncSession(bind=conn, expire_on_commit=False) as s:
            yield s
        if trans.is_active:  # a failed statement may already have rolled it back
            await trans.rollback()


def _vec(x: float) -> list[float]:
    return [x] + [0.0] * (EMBEDDING_DIM - 1)


async def _job(session: AsyncSession) -> ResearchJob:
    job = ResearchJob(user_id="user-1", query="Is remote work good?", depth=JobDepth.STANDARD)
    session.add(job)
    await session.flush()
    return job


async def test_full_job_graph_and_cascade(session: AsyncSession) -> None:
    job = await _job(session)
    assert job.status == JobStatus.QUEUED
    assert job.id.version == 7

    sq = SubQuestion(job_id=job.id, position=1, question="What do large studies find?")
    src = Source(
        job_id=job.id,
        url="https://example.org/study?utm=x",
        canonical_url="https://example.org/study",
        domain="example.org",
        status=SourceStatus.READ,
    )
    session.add_all([sq, src, RunMetrics(job_id=job.id)])
    await session.flush()

    chunks = [
        SourceChunk(
            source_id=src.id,
            job_id=job.id,
            chunk_index=i,
            content=f"passage {i}",
            token_count=10,
            char_start=i * 100,
            char_end=i * 100 + 99,
            embedding=_vec(float(i + 1)),
        )
        for i in range(3)
    ]
    session.add_all(chunks)
    await session.flush()

    report = Report(job_id=job.id, title="T", summary="S", content_md="Claim [1].")
    session.add_all([Evidence(sub_question_id=sq.id, chunk_id=chunks[0].id, relevance=0.9), report])
    await session.flush()

    claim = ReportClaim(report_id=report.id, section="finding", position=1, text="Claim.")
    session.add_all([claim, ReportSource(report_id=report.id, source_id=src.id, number=1)])
    await session.flush()
    session.add_all(
        [
            ClaimCitation(claim_id=claim.id, chunk_id=chunks[0].id),
            JobEvent(job_id=job.id, type="stage_started", message="Planning"),
        ]
    )
    await session.flush()

    # Enums are stored as their lowercase values.
    raw = await session.scalar(
        text("SELECT status FROM research_jobs WHERE id = :id"), {"id": job.id}
    )
    assert raw == "queued"

    # Vector search within the job returns the nearest chunk first.
    nearest = await session.scalar(
        select(SourceChunk.chunk_index)
        .where(SourceChunk.job_id == job.id)
        .order_by(SourceChunk.embedding.cosine_distance(_vec(1.0)))
        .limit(1)
    )
    assert nearest == 0

    # Deleting the job removes everything that hangs off it.
    await session.execute(text("DELETE FROM research_jobs WHERE id = :id"), {"id": job.id})
    for model in (SourceChunk, ClaimCitation, Evidence, ReportClaim, JobEvent, RunMetrics):
        assert await session.scalar(select(func.count()).select_from(model)) == 0


async def test_rejects_unknown_enum_value(session: AsyncSession) -> None:
    job = await _job(session)
    with pytest.raises(IntegrityError):
        await session.execute(
            text("UPDATE research_jobs SET status = 'bogus' WHERE id = :id"), {"id": job.id}
        )


async def test_source_urls_are_unique_per_job(session: AsyncSession) -> None:
    job = await _job(session)
    for _ in range(2):
        session.add(Source(job_id=job.id, url="u", canonical_url="https://a.com/x", domain="a.com"))
    with pytest.raises(IntegrityError):
        await session.flush()
