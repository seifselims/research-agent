"""LLM client tests. The `llm` ones call the real API (free tier by default) and are
skipped when GEMINI_API_KEY is not set. Skip them with: uv run pytest -m "not llm"."""

import pytest
from pydantic import BaseModel

from research_agent.agent.llm import LLM_STAGES, complete, model_for
from research_agent.config import get_settings
from research_agent.db.enums import PipelineStage


def test_every_llm_stage_has_a_model() -> None:
    for stage in LLM_STAGES:
        assert "/" in model_for(stage)  # LiteLLM "provider/model"


@pytest.mark.parametrize("stage", [PipelineStage.SEARCH, PipelineStage.READ])
def test_non_llm_stages_have_no_model(stage: PipelineStage) -> None:
    with pytest.raises(ValueError):
        model_for(stage)


def _has_key() -> bool:
    key = get_settings().gemini_api_key
    return bool(key and key.get_secret_value())


live = pytest.mark.skipif(not _has_key(), reason="GEMINI_API_KEY not set")


class Plan(BaseModel):
    sub_questions: list[str]


@pytest.mark.llm
@live
@pytest.mark.parametrize("stage", [PipelineStage.PLAN, PipelineStage.ANALYZE])
async def test_live_structured_output(stage: PipelineStage) -> None:
    result = await complete(
        stage,
        [
            {
                "role": "user",
                "content": "Break this research question into 2 or 3 sub-questions: "
                "Does remote work make people more productive?",
            }
        ],
        schema=Plan,
    )
    assert result.parsed is not None
    assert 2 <= len(result.parsed.sub_questions) <= 3
    assert result.input_tokens > 0 and result.output_tokens > 0
