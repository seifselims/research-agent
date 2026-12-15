"""Type some text, get its embedding (a list of 768 numbers).

Run from server/:
    uv run python scripts/try_embeddings.py            # asks for text, again and again
    uv run python scripts/try_embeddings.py "hello"    # embeds this text once

Press Enter on an empty line (or Ctrl+C) to quit.
"""

import sys

import numpy as np

from research_agent.agent.embeddings import get_embedder


def show(embedder, text: str) -> None:
    (vector,) = embedder.embed_documents([(text, None)])
    np.set_printoptions(precision=4, suppress=True, threshold=sys.maxsize, linewidth=100)
    print(f"\n{len(vector)} numbers:\n{vector}\n")


def main() -> None:
    print("Loading model...")
    embedder = get_embedder()

    if len(sys.argv) > 1:
        show(embedder, " ".join(sys.argv[1:]))
        return

    while True:
        try:
            text = input("Text> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not text:
            break
        show(embedder, text)


if __name__ == "__main__":
    main()
