"""Search client tests. The offline ones use a fake HTTP transport. The `search` one calls
the real Tavily API (1 credit) and is skipped when TAVILY_API_KEY is not set."""

import json
from datetime import UTC, datetime

import httpx
import pytest

from research_agent.agent.search import (
    SearchError,
    TavilySearch,
    canonical_url,
    domain_of,
    get_search_provider,
)
from research_agent.config import get_settings

SEARCH_BODY = {
    "query": "q",
    "results": [
        {
            "title": "Remote work study",
            "url": "https://www.Example.com/study/?utm_source=x&b=2&a=1#top",
            "content": "Workers were 13% more productive.",
            "score": 0.81,
            "raw_content": None,
            "published_date": "Tue, 11 Mar 2025 17:00:00 GMT",
        },
        {"title": "No URL, skipped", "content": "..."},
        {"title": "", "url": "https://other.org/page", "content": "", "published_date": "junk"},
    ],
    "usage": {"credits": 1},
}


def make_client(handler, **kwargs) -> TavilySearch:
    return TavilySearch("test-key", backoff_s=0, transport=httpx.MockTransport(handler), **kwargs)


# --- canonical_url ----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        ("https://www.Example.com/a/?utm_source=x&b=2&a=1#frag", "https://example.com/a?a=1&b=2"),
        ("http://example.com/a", "https://example.com/a"),
        ("https://example.com", "https://example.com/"),
        ("https://example.com:443/a/", "https://example.com/a"),
        ("https://example.com:8080/a", "https://example.com:8080/a"),
        ("https://example.com/a?fbclid=1&gclid=2", "https://example.com/a"),
        ("https://example.com/Case/Sensitive", "https://example.com/Case/Sensitive"),
        ("mailto:someone@example.com", "mailto:someone@example.com"),
    ],
)
def test_canonical_url(url: str, expected: str) -> None:
    assert canonical_url(url) == expected


def test_domain_of() -> None:
    assert domain_of("https://WWW.News.Example.co.uk/x") == "news.example.co.uk"


# --- search -----------------------------------------------------------------------------


async def test_search_parses_results_and_sends_request() -> None:
    seen: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["auth"] = request.headers["authorization"]
        seen["body"] = json.loads(request.content)
        return httpx.Response(200, json=SEARCH_BODY)

    response = await make_client(handler, max_results=5).search("remote work")

    assert seen["url"] == "https://api.tavily.com/search"
    assert seen["auth"] == "Bearer test-key"
    assert seen["body"]["query"] == "remote work"
    assert seen["body"]["max_results"] == 5
    assert seen["body"]["search_depth"] == "basic"
    assert seen["body"]["include_answer"] is False

    assert response.provider == "tavily"
    assert response.credits == 1
    assert len(response.results) == 2  # the result without a URL is dropped
    first, second = response.results
    assert first.canonical_url == "https://example.com/study?a=1&b=2"
    assert first.domain == "example.com"
    assert first.score == 0.81
    assert first.published_at == datetime(2025, 3, 11, 17, 0, tzinfo=UTC)
    assert first.raw_content is None
    assert second.title is None and second.snippet is None and second.published_at is None


async def test_search_retries_on_rate_limit_then_succeeds() -> None:
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        if calls == 1:
            return httpx.Response(429, json={"detail": {"error": "slow down"}})
        return httpx.Response(200, json=SEARCH_BODY)

    response = await make_client(handler).search("q")
    assert calls == 2
    assert len(response.results) == 2


async def test_search_retries_network_errors_then_gives_up() -> None:
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        raise httpx.ConnectTimeout("timed out")

    with pytest.raises(SearchError):
        await make_client(handler, max_retries=2).search("q")
    assert calls == 3  # first try + 2 retries


@pytest.mark.parametrize("status", [401, 432])
async def test_search_does_not_retry_client_errors(status: int) -> None:
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(status, json={"detail": {"error": "nope"}})

    with pytest.raises(SearchError) as info:
        await make_client(handler).search("q")
    assert calls == 1
    assert info.value.status == status
    assert "nope" in str(info.value)


# --- extract ----------------------------------------------------------------------------


async def test_extract_batches_and_reports_failures() -> None:
    batches: list[list[str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        urls = json.loads(request.content)["urls"]
        batches.append(urls)
        return httpx.Response(
            200,
            json={
                "results": [{"url": u, "raw_content": f"text of {u}"} for u in urls[:-1]],
                "failed_results": [{"url": urls[-1], "error": "blocked"}],
                "usage": {"credits": 1},
            },
        )

    urls = [f"https://site{i}.com/" for i in range(25)]
    response = await make_client(handler).extract(urls)

    assert [len(b) for b in batches] == [20, 5]
    assert len(response.pages) == 23
    assert response.failed == {urls[19]: "blocked", urls[24]: "blocked"}
    assert response.credits == 2


# --- live -------------------------------------------------------------------------------


def _has_key() -> bool:
    key = get_settings().tavily_api_key
    return bool(key and key.get_secret_value())


@pytest.mark.search
@pytest.mark.skipif(not _has_key(), reason="TAVILY_API_KEY not set")
async def test_live_search() -> None:
    response = await get_search_provider().search("northern lights cause", max_results=3)
    assert 1 <= len(response.results) <= 3
    assert all(r.url.startswith("http") and r.canonical_url for r in response.results)
