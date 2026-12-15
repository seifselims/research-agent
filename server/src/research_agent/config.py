from functools import lru_cache
from pathlib import Path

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


@lru_cache
def get_settings() -> Settings:
    return Settings()
