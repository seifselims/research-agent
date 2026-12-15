"""Enum types shared by the models, the API and the workers.

Stored in Postgres as VARCHAR + CHECK constraint (not native ENUM types), so adding a value
later is a plain constraint swap in a migration. Values are the lowercase strings below.
"""

from enum import StrEnum


class JobDepth(StrEnum):
    QUICK = "quick"
    STANDARD = "standard"
    DEEP = "deep"


# Rate-limit cost of one job, by depth. Every job created counts, whatever its final state.
DEPTH_UNITS: dict[JobDepth, int] = {
    JobDepth.QUICK: 1,
    JobDepth.STANDARD: 3,
    JobDepth.DEEP: 10,
}


class JobStatus(StrEnum):
    """What the user sees. The Select stage runs while the status is still `searching`."""

    QUEUED = "queued"
    PLANNING = "planning"
    SEARCHING = "searching"
    READING = "reading"
    ANALYZING = "analyzing"
    WRITING = "writing"
    VERIFYING = "verifying"
    COMPLETED = "completed"
    PARTIAL = "partial"
    FAILED = "failed"
    CANCELLED = "cancelled"


FINAL_JOB_STATUSES = frozenset(
    {JobStatus.COMPLETED, JobStatus.PARTIAL, JobStatus.FAILED, JobStatus.CANCELLED}
)


class PipelineStage(StrEnum):
    """Pipeline stages, in order. Used for `last_completed_stage` (crash resume)."""

    PLAN = "plan"
    SEARCH = "search"
    SELECT = "select"
    READ = "read"
    ANALYZE = "analyze"
    WRITE = "write"
    VERIFY = "verify"


class SubQuestionStatus(StrEnum):
    PENDING = "pending"
    COVERED = "covered"
    GAP = "gap"


class SourceStatus(StrEnum):
    CANDIDATE = "candidate"  # found in search results only: never citable
    SELECTED = "selected"  # chosen to read
    READ = "read"  # fetched, chunked, embedded: citable
    SKIPPED = "skipped"  # dropped (see skip_reason)


class SourceOrigin(StrEnum):
    WEB = "web"
    UPLOAD = "upload"  # future: user-uploaded documents


class SourceKind(StrEnum):
    PAPER = "paper"
    DOCS = "docs"
    ARTICLE = "article"
    NEWS = "news"
    GOV = "gov"
    BLOG = "blog"
    OTHER = "other"


class ReportStatus(StrEnum):
    DRAFT = "draft"  # written, not yet verified
    VERIFIED = "verified"


class ClaimSection(StrEnum):
    SUMMARY = "summary"
    FINDING = "finding"
    DISAGREEMENT = "disagreement"
    GAP = "gap"


class ClaimVerdict(StrEnum):
    PENDING = "pending"  # not yet checked
    SUPPORTED = "supported"
    REWRITTEN = "rewritten"
    REMOVED = "removed"
    INFERENCE = "inference"  # the agent's own reasoning: labeled, no citation


class EventLevel(StrEnum):
    INFO = "info"
    SUCCESS = "success"
    WARNING = "warning"
    ERROR = "error"
