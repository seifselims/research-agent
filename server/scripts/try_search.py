"""Type a search query, see the results Tavily returns. Each search uses 1 credit (basic).

Run from server/ (needs TAVILY_API_KEY in .env):
    uv run python scripts/try_search.py                         # asks for queries, again and again
    uv run python scripts/try_search.py "remote work productivity"  # searches once
    uv run python scripts/try_search.py --extract https://example.com  # page text (fallback path)

Press Enter on an empty line (or Ctrl+C) to quit.
"""

import argparse
import asyncio
import textwrap

from research_agent.agent.search import SearchError, SearchProvider, get_search_provider


async def show_search(provider: SearchProvider, query: str) -> None:
    try:
        response = await provider.search(query)
    except SearchError as exc:
        print(f"\nError: {exc}\n")
        return
    print()
    for i, r in enumerate(response.results, 1):
        date = r.published_at.date().isoformat() if r.published_at else "no date"
        score = f"{r.score:.2f}" if r.score is not None else "-"
        print(f"{i}. {r.title or '(no title)'}")
        print(f"   {r.url}")
        print(f"   score {score} | {r.domain} | {date}")
        if r.snippet:
            print(textwrap.indent(textwrap.shorten(r.snippet, 300), "   "))
        print()
    print(f"[{len(response.results)} results | {response.credits} credit(s) used]\n")


async def show_extract(provider: SearchProvider, url: str) -> None:
    try:
        response = await provider.extract([url])
    except SearchError as exc:
        print(f"\nError: {exc}\n")
        return
    for page_url, text in response.pages.items():
        print(f"\n{page_url} ({len(text):,} characters):\n\n{text[:2000]}\n...")
    for page_url, reason in response.failed.items():
        print(f"\nFailed: {page_url}: {reason}")
    print(f"\n[{response.credits} credit(s) used]\n")


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("query", nargs="*", help="query to search once (omit to type queries)")
    parser.add_argument("--extract", metavar="URL", help="get a page's text instead")
    args = parser.parse_args()

    try:
        provider = get_search_provider()
    except SearchError as exc:
        print(f"Error: {exc}")
        return

    if args.extract:
        await show_extract(provider, args.extract)
        return
    if args.query:
        await show_search(provider, " ".join(args.query))
        return

    while True:
        try:
            query = (await asyncio.to_thread(input, "Search> ")).strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not query:
            break
        await show_search(provider, query)


if __name__ == "__main__":
    asyncio.run(main())
