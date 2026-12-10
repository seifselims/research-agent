"""Requires the database: `docker compose up -d db` from the repo root."""

import httpx

from research_agent.api.main import app


async def test_health_reports_database_ok() -> None:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
