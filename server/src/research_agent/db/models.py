"""Application models. Import every model here so Alembic autogenerate can see it.

Schema overview (details: docs/Research_Agent_Architecture.md, section 8):

    research_jobs ─┬─ sub_questions ──── evidence ──┐
                   ├─ search_queries                │
                   ├─ sources ─── source_chunks ────┤
                   ├─ reports ─┬─ report_sources    │
                   │           └─ report_claims ─── claim_citations
                   ├─ job_events
                   └─ run_metrics

Everything hangs off a job and is deleted with it (ON DELETE CASCADE).
Better Auth's tables (`user`, ...) are not modelled here; see db/base.py.
"""

import uuid
from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Identity,
    Index,
    Integer,
    Numeric,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy import Enum as SAEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from uuid_utils.compat import uuid7

from research_agent.db.base import Base
from research_agent.db.enums import (
    ClaimSection,
    ClaimVerdict,
    EventLevel,
    JobDepth,
    JobStatus,
    PipelineStage,
    ReportStatus,
    SourceKind,
    SourceOrigin,
    SourceStatus,
    SubQuestionStatus,
)

# Must match the embedding model's output size: google/embeddinggemma-2 (768).
# Changing it needs a migration that alters source_chunks.embedding (and re-embeds chunks).
# agent/embeddings.py refuses to start if the model's output size differs.
EMBEDDING_DIM = 768


def _enum(enum_cls: type[StrEnum], name: str) -> SAEnum:
    """VARCHAR + CHECK constraint storing the enum's lowercase values."""
    return SAEnum(
        enum_cls,
        name=name,
        native_enum=False,
        create_constraint=True,
        length=20,
        values_callable=lambda e: [m.value for m in e],
        validate_strings=True,
    )


def _uuid_pk() -> Mapped[uuid.UUID]:
    # UUID v7: time-ordered, so inserts stay index-friendly. Generated in Python
    # (Postgres 17 has no uuidv7()).
    return mapped_column(primary_key=True, default=uuid7)


def _job_fk(**kwargs: Any) -> Mapped[uuid.UUID]:
    return mapped_column(ForeignKey("research_jobs.id", ondelete="CASCADE"), **kwargs)


def _created_at() -> Mapped[datetime]:
    return mapped_column(DateTime(timezone=True), server_default=func.now())


class ResearchJob(Base):
    """One research request. This table is also the work queue (claimed with SKIP LOCKED)."""

    __tablename__ = "research_jobs"

    id: Mapped[uuid.UUID] = _uuid_pk()
    # Better Auth's user.id (text). FK added once Better Auth's tables exist.
    user_id: Mapped[str] = mapped_column(Text)
    query: Mapped[str] = mapped_column(Text)
    depth: Mapped[JobDepth] = mapped_column(_enum(JobDepth, "job_depth"))
    status: Mapped[JobStatus] = mapped_column(
        _enum(JobStatus, "job_status"), default=JobStatus.QUEUED, server_default="queued"
    )
    last_completed_stage: Mapped[PipelineStage | None] = mapped_column(
        _enum(PipelineStage, "job_last_completed_stage")
    )
    # Future: source preferences etc. Settings the user chose for this job.
    options: Mapped[dict[str, Any]] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb")
    )
    # Output of the Analyze stage (findings, conflicts, gaps), saved so Write can resume.
    analysis: Mapped[dict[str, Any] | None] = mapped_column(JSONB)

    # Queue / crash recovery
    attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    worker_id: Mapped[str | None] = mapped_column(Text)
    heartbeat_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cancel_requested: Mapped[bool] = mapped_column(default=False, server_default=text("false"))

    # Outcome
    failed_stage: Mapped[PipelineStage | None] = mapped_column(
        _enum(PipelineStage, "job_failed_stage")
    )
    error: Mapped[str | None] = mapped_column(Text)
    partial_reason: Mapped[str | None] = mapped_column(Text)

    created_at: Mapped[datetime] = _created_at()
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        CheckConstraint("attempts >= 0", name="attempts_non_negative"),
        # Workers claim the oldest queued job.
        Index("ix_research_jobs_status_created_at", "status", "created_at"),
        # History pages and rate-limit counts (units in the last 24h, running jobs).
        Index("ix_research_jobs_user_id_created_at", "user_id", "created_at"),
    )


class SubQuestion(Base):
    """The research plan: one row per sub-question, in order."""

    __tablename__ = "sub_questions"

    id: Mapped[uuid.UUID] = _uuid_pk()
    job_id: Mapped[uuid.UUID] = _job_fk()
    position: Mapped[int] = mapped_column(Integer)
    question: Mapped[str] = mapped_column(Text)
    status: Mapped[SubQuestionStatus] = mapped_column(
        _enum(SubQuestionStatus, "sub_question_status"),
        default=SubQuestionStatus.PENDING,
        server_default="pending",
    )
    created_at: Mapped[datetime] = _created_at()

    __table_args__ = (UniqueConstraint("job_id", "position"),)


class SearchQuery(Base):
    """A query sent to the search provider, and how many results it returned."""

    __tablename__ = "search_queries"

    id: Mapped[uuid.UUID] = _uuid_pk()
    job_id: Mapped[uuid.UUID] = _job_fk(index=True)
    sub_question_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("sub_questions.id", ondelete="SET NULL")
    )
    query_text: Mapped[str] = mapped_column(Text)
    provider: Mapped[str] = mapped_column(Text)
    result_count: Mapped[int | None] = mapped_column(Integer)
    created_at: Mapped[datetime] = _created_at()


class Source(Base):
    """A page found by search. Only sources with status `read` may be cited."""

    __tablename__ = "sources"

    id: Mapped[uuid.UUID] = _uuid_pk()
    job_id: Mapped[uuid.UUID] = _job_fk()
    origin: Mapped[SourceOrigin] = mapped_column(
        _enum(SourceOrigin, "source_origin"), default=SourceOrigin.WEB, server_default="web"
    )
    url: Mapped[str] = mapped_column(Text)
    # Normalized URL (no tracking params, fragments, etc.): dedupe key within a job.
    canonical_url: Mapped[str] = mapped_column(Text)
    domain: Mapped[str] = mapped_column(Text)
    title: Mapped[str | None] = mapped_column(Text)
    publisher: Mapped[str | None] = mapped_column(Text)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    kind: Mapped[SourceKind | None] = mapped_column(_enum(SourceKind, "source_kind"))
    # Search-result snippet, used by Select before the page is read.
    snippet: Mapped[str | None] = mapped_column(Text)
    found_by_query_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("search_queries.id", ondelete="SET NULL")
    )

    status: Mapped[SourceStatus] = mapped_column(
        _enum(SourceStatus, "source_status"),
        default=SourceStatus.CANDIDATE,
        server_default="candidate",
    )
    rank_score: Mapped[float | None] = mapped_column(Float)  # from Select
    skip_reason: Mapped[str | None] = mapped_column(Text)  # e.g. paywalled, failed to load
    # Hash of the cleaned text: catches the same article republished on another site.
    content_hash: Mapped[str | None] = mapped_column(Text)
    fetched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = _created_at()

    __table_args__ = (
        UniqueConstraint("job_id", "canonical_url"),
        Index("ix_sources_job_id_status", "job_id", "status"),
    )


class SourceChunk(Base):
    """A passage of a read source's cleaned text, with its embedding."""

    __tablename__ = "source_chunks"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    source_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("sources.id", ondelete="CASCADE"))
    # Denormalized from the source so vector search can filter by job directly.
    job_id: Mapped[uuid.UUID] = _job_fk(index=True)
    chunk_index: Mapped[int] = mapped_column(Integer)
    content: Mapped[str] = mapped_column(Text)
    token_count: Mapped[int] = mapped_column(Integer)
    # Position in the source's cleaned text, to show the passage in context.
    char_start: Mapped[int] = mapped_column(Integer)
    char_end: Mapped[int] = mapped_column(Integer)
    # No HNSW index on purpose: searches are always within one job (at most ~1-2k chunks),
    # where an exact scan after the job_id filter is fast and has perfect recall.
    embedding: Mapped[list[float]] = mapped_column(Vector(EMBEDDING_DIM))

    __table_args__ = (
        UniqueConstraint("source_id", "chunk_index"),
        CheckConstraint("char_end >= char_start", name="char_range_valid"),
    )


class Evidence(Base):
    """A chunk judged relevant to a sub-question (input to the Analyze stage)."""

    __tablename__ = "evidence"

    sub_question_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("sub_questions.id", ondelete="CASCADE"), primary_key=True
    )
    chunk_id: Mapped[int] = mapped_column(
        ForeignKey("source_chunks.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    relevance: Mapped[float] = mapped_column(Float)
    note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = _created_at()


class Report(Base):
    """The report for a job. Saved as a draft after Write, marked verified after Verify."""

    __tablename__ = "reports"

    id: Mapped[uuid.UUID] = _uuid_pk()
    job_id: Mapped[uuid.UUID] = _job_fk(unique=True)
    status: Mapped[ReportStatus] = mapped_column(
        _enum(ReportStatus, "report_status"), default=ReportStatus.DRAFT, server_default="draft"
    )
    title: Mapped[str] = mapped_column(Text)
    summary: Mapped[str] = mapped_column(Text)
    # Full report as Markdown, with citation markers like [1][3].
    content_md: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = _created_at()
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ReportSource(Base):
    """Citation numbering: one number per cited source within a report ([1], [2], ...)."""

    __tablename__ = "report_sources"

    report_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("reports.id", ondelete="CASCADE"), primary_key=True
    )
    source_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("sources.id", ondelete="CASCADE"), primary_key=True
    )
    number: Mapped[int] = mapped_column(Integer)

    __table_args__ = (
        UniqueConstraint("report_id", "number"),
        CheckConstraint("number >= 1", name="number_positive"),
    )


class ReportClaim(Base):
    """One factual statement in a report and its verification verdict."""

    __tablename__ = "report_claims"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    report_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("reports.id", ondelete="CASCADE"))
    section: Mapped[ClaimSection] = mapped_column(_enum(ClaimSection, "claim_section"))
    # Which sub-question a finding belongs to (null for summary-level claims).
    sub_question_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("sub_questions.id", ondelete="SET NULL")
    )
    position: Mapped[int] = mapped_column(Integer)  # order within the report
    text: Mapped[str] = mapped_column(Text)
    original_text: Mapped[str | None] = mapped_column(Text)  # before a rewrite
    verdict: Mapped[ClaimVerdict] = mapped_column(
        _enum(ClaimVerdict, "claim_verdict"),
        default=ClaimVerdict.PENDING,
        server_default="pending",
    )

    __table_args__ = (UniqueConstraint("report_id", "position"),)


class ClaimCitation(Base):
    """Links a claim to a chunk that supports it. The chunk's source must have status `read`
    (enforced by the Write/Verify stages)."""

    __tablename__ = "claim_citations"

    claim_id: Mapped[int] = mapped_column(
        ForeignKey("report_claims.id", ondelete="CASCADE"), primary_key=True
    )
    chunk_id: Mapped[int] = mapped_column(
        ForeignKey("source_chunks.id", ondelete="CASCADE"), primary_key=True, index=True
    )


class JobEvent(Base):
    """Progress trail. `id` doubles as the SSE event id (Last-Event-ID resumes after it)."""

    __tablename__ = "job_events"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    job_id: Mapped[uuid.UUID] = _job_fk()
    type: Mapped[str] = mapped_column(Text)  # e.g. stage_started, source_read, source_skipped
    stage: Mapped[PipelineStage | None] = mapped_column(_enum(PipelineStage, "job_event_stage"))
    level: Mapped[EventLevel] = mapped_column(
        _enum(EventLevel, "job_event_level"), default=EventLevel.INFO, server_default="info"
    )
    message: Mapped[str] = mapped_column(Text)
    data: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    created_at: Mapped[datetime] = _created_at()

    __table_args__ = (Index("ix_job_events_job_id_id", "job_id", "id"),)


class RunMetrics(Base):
    """Running cost/effort totals for a job. Created when a worker claims the job and
    updated after every stage, so budget checks read it mid-run."""

    __tablename__ = "run_metrics"

    job_id: Mapped[uuid.UUID] = _job_fk(primary_key=True)
    model: Mapped[str | None] = mapped_column(Text)
    llm_calls: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    input_tokens: Mapped[int] = mapped_column(BigInteger, default=0, server_default="0")
    output_tokens: Mapped[int] = mapped_column(BigInteger, default=0, server_default="0")
    search_calls: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    sources_found: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    sources_read: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    estimated_cost_usd: Mapped[Decimal] = mapped_column(
        Numeric(10, 4), default=Decimal(0), server_default="0"
    )
    duration_ms: Mapped[int | None] = mapped_column(Integer)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


__all__ = [
    "EMBEDDING_DIM",
    "Base",
    "ClaimCitation",
    "Evidence",
    "JobEvent",
    "Report",
    "ReportClaim",
    "ReportSource",
    "ResearchJob",
    "RunMetrics",
    "SearchQuery",
    "Source",
    "SourceChunk",
    "SubQuestion",
]
