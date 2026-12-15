from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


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


@lru_cache
def get_settings() -> Settings:
    return Settings()
