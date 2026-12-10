from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from research_agent.api.routes import health
from research_agent.db.session import engine


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await engine.dispose()


app = FastAPI(title="Research Agent API", version="0.1.0", lifespan=lifespan)
app.include_router(health.router)
