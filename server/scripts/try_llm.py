"""Type a prompt, get the reply from the model a pipeline stage uses.

Run from server/ (needs GEMINI_API_KEY in .env for the default Gemini models):
    uv run python scripts/try_llm.py                      # asks for prompts, again and again
    uv run python scripts/try_llm.py "Why is the sky blue?"   # sends this prompt once
    uv run python scripts/try_llm.py --stage write        # use the Write stage's model

Each prompt is sent on its own (no chat history). Press Enter on an empty line (or Ctrl+C)
to quit.
"""

import argparse
import asyncio

from research_agent.agent.llm import LLM_STAGES, LLMError, complete, model_for
from research_agent.db.enums import PipelineStage


async def show(stage: PipelineStage, prompt: str) -> None:
    try:
        result = await complete(stage, [{"role": "user", "content": prompt}])
    except LLMError as exc:
        print(f"\nError: {exc}\n")
        return
    print(f"\n{result.text}\n")
    print(
        f"[{result.model} | {result.input_tokens} tokens in, {result.output_tokens} out | "
        f"${result.estimated_cost_usd} at paid rates, free on the free tier]\n"
    )


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("prompt", nargs="*", help="prompt to send once (omit to type prompts)")
    parser.add_argument("--stage", default="plan", choices=[s.value for s in LLM_STAGES])
    args = parser.parse_args()
    stage = PipelineStage(args.stage)

    if args.prompt:
        await show(stage, " ".join(args.prompt))
        return

    print(f"Stage: {stage} -> {model_for(stage)}")
    while True:
        try:
            prompt = (await asyncio.to_thread(input, "Prompt> ")).strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not prompt:
            break
        await show(stage, prompt)


if __name__ == "__main__":
    asyncio.run(main())
