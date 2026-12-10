# Research Agent: server

FastAPI API and agent workers (one Python codebase, separate processes). Managed with [uv](https://docs.astral.sh/uv/).

```bash
docker compose up -d db                 # from repo root: Postgres + pgvector
cp .env.example .env                    # first time only
uv sync                                 # install deps into .venv
uv run alembic upgrade head             # apply migrations
uv run uvicorn research_agent.api.main:app --reload   # http://localhost:8000/health, docs at /docs
uv run pytest                           # tests (need the db running)
uv run ruff check . && uv run ruff format .
```

What each file does: [`docs/Server_Setup.md`](../docs/Server_Setup.md).
