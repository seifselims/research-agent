"""LLM calls for the pipeline stages, through LiteLLM.

Each stage that uses an LLM has its own model setting (`PLAN_MODEL`, `SELECT_MODEL`,
`ANALYZE_MODEL`, `WRITE_MODEL`, `VERIFY_MODEL`), so a stage can move to another provider or
model by changing `.env` only. The default is the Gemini API free tier.

Callers get back the text (or a validated Pydantic object when they pass `schema`) plus the
token counts and estimated cost to add to `run_metrics`. Retries with backoff (rate limits,
server errors, timeouts) are done by LiteLLM (`LLM_MAX_RETRIES`); if the stage's model
still fails, the call goes to `LLM_FALLBACK_MODEL`. `LLMResult.model` names the model that
actually answered.
"""

from dataclasses import dataclass
from decimal import Decimal
from typing import Any

import litellm
from pydantic import BaseModel

from research_agent.config import get_settings
from research_agent.db.enums import PipelineStage

litellm.suppress_debug_info = True

# Stages that call an LLM. Search and Read only call the search API / fetch pages.
LLM_STAGES = (
    PipelineStage.PLAN,
    PipelineStage.SELECT,
    PipelineStage.ANALYZE,
    PipelineStage.WRITE,
    PipelineStage.VERIFY,
)


class LLMError(RuntimeError):
    """The LLM call failed after retries, or returned output we can't use."""


@dataclass(frozen=True, slots=True)
class LLMResult[T: BaseModel]:
    text: str
    parsed: T | None  # set when `schema` was given
    model: str  # the model that answered (the fallback, if the stage's model failed)
    input_tokens: int
    output_tokens: int
    # What the call would cost at the provider's paid rates (LiteLLM price table). On a
    # free tier nothing is billed; the number still shows how heavy a job is.
    estimated_cost_usd: Decimal


def model_for(stage: PipelineStage) -> str:
    settings = get_settings()
    models = {
        PipelineStage.PLAN: settings.plan_model,
        PipelineStage.SELECT: settings.select_model,
        PipelineStage.ANALYZE: settings.analyze_model,
        PipelineStage.WRITE: settings.write_model,
        PipelineStage.VERIFY: settings.verify_model,
    }
    if stage not in models:
        raise ValueError(f"stage {stage!r} does not use an LLM")
    return models[stage]


def _api_key(model: str) -> str | None:
    """Our key for the model's provider. None lets LiteLLM read the provider's env var."""
    key = get_settings().gemini_api_key
    if model.startswith("gemini/") and key and key.get_secret_value():
        return key.get_secret_value()
    return None


def _fallbacks(model: str) -> list[dict[str, Any]] | None:
    fallback = get_settings().llm_fallback_model
    if not fallback or fallback == model:
        return None
    # Each fallback entry carries its own key, since it may be a different provider.
    return [{"model": fallback, "api_key": _api_key(fallback)}]


async def complete[T: BaseModel](
    stage: PipelineStage,
    messages: list[dict[str, Any]],
    *,
    schema: type[T] | None = None,
    **kwargs: Any,
) -> LLMResult[T]:
    """Run one chat completion with the stage's model.

    `messages` uses the OpenAI chat format ({"role": ..., "content": ...}). With `schema`,
    the model is asked for JSON matching that Pydantic model and the reply is validated.
    Extra keyword arguments go to `litellm.acompletion` (e.g. `max_tokens`).
    """
    settings = get_settings()
    model = model_for(stage)
    if schema is not None:
        kwargs["response_format"] = schema

    try:
        response = await litellm.acompletion(
            model=model,
            messages=messages,
            api_key=_api_key(model),
            num_retries=settings.llm_max_retries,
            timeout=settings.llm_timeout_s,
            fallbacks=_fallbacks(model),
            **kwargs,
        )
    except Exception as exc:  # LiteLLM maps provider errors to its own exception classes
        raise LLMError(f"{stage} call to {model} failed: {exc}") from exc

    choice = response.choices[0]
    text = choice.message.content or ""
    if choice.finish_reason not in (None, "stop"):
        # "length" = cut off at max_tokens; "content_filter" = provider safety block.
        raise LLMError(f"{stage} call to {model} ended early: finish_reason={choice.finish_reason}")

    parsed = None
    if schema is not None:
        try:
            parsed = schema.model_validate_json(text)
        except ValueError as exc:
            raise LLMError(f"{stage} reply from {model} did not match {schema.__name__}") from exc

    usage = getattr(response, "usage", None)
    try:
        cost = litellm.completion_cost(completion_response=response)
    except Exception:  # model missing from LiteLLM's price table
        cost = 0.0

    return LLMResult(
        text=text,
        parsed=parsed,
        model=_answered_by(response, model),
        input_tokens=getattr(usage, "prompt_tokens", 0) or 0,
        output_tokens=getattr(usage, "completion_tokens", 0) or 0,
        estimated_cost_usd=Decimal(str(round(cost, 6))),
    )


def _answered_by(response: Any, requested: str) -> str:
    """LiteLLM reports the bare model name ("gemini-3.5-flash-lite"); add the provider back."""
    served = getattr(response, "model", None) or requested
    if "/" in served:
        return served
    return f"{requested.split('/', 1)[0]}/{served}" if "/" in requested else served
