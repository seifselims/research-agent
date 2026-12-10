"""Application models. Import every model here so Alembic autogenerate can see it.

The tables from the architecture doc (research_jobs, job_events, sources, source_chunks,
reports, run_metrics, rate_limits) will be defined here.
"""

from research_agent.db.base import Base

__all__ = ["Base"]
