"""Web search for the pipeline: Tavily, called over plain HTTP with httpx.

- `search(query)`: ranked results (URL, title, snippet, score, date) for the Search stage.
  Select ranks them; Read fetches the chosen pages itself.
- `extract(urls)`: page text from Tavily, only as a fallback when our own fetch of a page
  fails (sites that need JavaScript or block bots).
- `canonical_url(url)`: the dedupe key stored in `sources.canonical_url`.

The pipeline depends on the `SearchProvider` protocol, not on Tavily, so another provider
can be added without touching the stages. Errors after retries raise `SearchError`.

Tavily API: https://docs.tavily.com/documentation/api-reference/endpoint/search
"""

import asyncio
from dataclasses import dataclass
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from typing import Any, Protocol
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import httpx

from research_agent.config import get_settings

TAVILY_URL = "https://api.tavily.com"
EXTRACT_BATCH = 20  # Tavily's maximum URLs per extract request
RETRY_STATUSES = {429, 500, 502, 503, 504}


class SearchError(RuntimeError):
    """The search provider failed after retries, or rejected the request."""

    def __init__(self, message: str, status: int | None = None) -> None:
        super().__init__(message)
        self.status = status


@dataclass(frozen=True, slots=True)
class SearchResult:
    url: str
    canonical_url: str
    domain: str
    title: str | None
    snippet: str | None
    score: float | None  # provider's relevance score, 0-1
    published_at: datetime | None
    raw_content: str | None = None  # only when asked for


@dataclass(frozen=True, slots=True)
class SearchResponse:
    query: str
    provider: str
    results: list[SearchResult]
    credits: int | None  # credits charged, when the provider reports it


@dataclass(frozen=True, slots=True)
class ExtractResponse:
    pages: dict[str, str]  # url -> page text (markdown)
    failed: dict[str, str]  # url -> reason
    credits: int | None


class SearchProvider(Protocol):
    name: str

    async def search(
        self, query: str, *, max_results: int | None = None, include_raw_content: bool = False
    ) -> SearchResponse: ...

    async def extract(self, urls: list[str]) -> ExtractResponse: ...


# --- URLs -------------------------------------------------------------------------------

# Query parameters that only track clicks; dropping them makes the same page one URL.
_TRACKING_PARAMS = {
    "fbclid", "gclid", "dclid", "msclkid", "yclid", "igshid", "mc_cid", "mc_eid",
    "ref", "ref_src", "spm", "_hsenc", "_hsmkt", "_ga", "_gl", "cmpid", "ocid",
}  # fmt: skip


def domain_of(url: str) -> str:
    host = (urlsplit(url).hostname or "").lower()
    return host.removeprefix("www.")


def canonical_url(url: str) -> str:
    """Normalize a URL so the same page found twice gets the same key.

    Lowercases scheme and host, treats http as https, drops `www.`, default ports,
    fragments, tracking parameters (`utm_*` and others) and a trailing slash, and sorts the
    remaining query parameters. Only for dedupe: fetch the original URL.
    """
    parts = urlsplit(url.strip())
    scheme = parts.scheme.lower()
    if scheme not in ("http", "https"):
        return url.strip()
    host = domain_of(url)
    if parts.port and parts.port not in (80, 443):
        host = f"{host}:{parts.port}"
    path = parts.path.rstrip("/") or "/"
    params = sorted(
        (k, v)
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
        if not k.lower().startswith("utm_") and k.lower() not in _TRACKING_PARAMS
    )
    return urlunsplit(("https", host, path, urlencode(params), ""))


def _parse_date(value: Any) -> datetime | None:
    """Tavily dates look like 'Tue, 11 Mar 2025 17:00:00 GMT'; accept ISO too."""
    if not value or not isinstance(value, str):
        return None
    try:
        parsed = parsedate_to_datetime(value)
    except (TypeError, ValueError):
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


# --- Tavily -----------------------------------------------------------------------------


class TavilySearch:
    name = "tavily"

    def __init__(
        self,
        api_key: str,
        *,
        depth: str = "basic",
        max_results: int = 8,
        timeout_s: float = 20.0,
        max_retries: int = 2,
        backoff_s: float = 1.0,
        transport: httpx.AsyncBaseTransport | None = None,  # tests pass a mock transport
    ) -> None:
        self._api_key = api_key
        self.depth = depth
        self.max_results = max_results
        self.timeout_s = timeout_s
        self.max_retries = max_retries
        self.backoff_s = backoff_s
        self._transport = transport

    async def search(
        self, query: str, *, max_results: int | None = None, include_raw_content: bool = False
    ) -> SearchResponse:
        data = await self._post(
            "/search",
            {
                "query": query,
                "search_depth": self.depth,
                "max_results": max_results or self.max_results,
                "topic": "general",
                "include_answer": False,  # we write our own answer from pages we read
                "include_raw_content": "markdown" if include_raw_content else False,
                "include_published_date": True,
                "include_usage": True,
            },
        )
        results = []
        for item in data.get("results") or []:
            url = item.get("url")
            if not url:
                continue
            results.append(
                SearchResult(
                    url=url,
                    canonical_url=canonical_url(url),
                    domain=domain_of(url),
                    title=item.get("title") or None,
                    snippet=item.get("content") or None,
                    score=item.get("score"),
                    published_at=_parse_date(item.get("published_date")),
                    raw_content=item.get("raw_content") or None,
                )
            )
        return SearchResponse(
            query=query, provider=self.name, results=results, credits=_credits(data)
        )

    async def extract(self, urls: list[str]) -> ExtractResponse:
        pages: dict[str, str] = {}
        failed: dict[str, str] = {}
        credits: int | None = None
        for start in range(0, len(urls), EXTRACT_BATCH):
            batch = urls[start : start + EXTRACT_BATCH]
            data = await self._post(
                "/extract",
                {
                    "urls": batch,
                    "extract_depth": self.depth,
                    "format": "markdown",
                    "include_usage": True,
                },
            )
            for item in data.get("results") or []:
                if item.get("url") and item.get("raw_content"):
                    pages[item["url"]] = item["raw_content"]
            for item in data.get("failed_results") or []:
                if item.get("url"):
                    failed[item["url"]] = item.get("error") or "failed"
            # Tavily lists only the failures it knows; anything missing also failed.
            for url in batch:
                if url not in pages and url not in failed:
                    failed[url] = "no content returned"
            if (batch_credits := _credits(data)) is not None:
                credits = (credits or 0) + batch_credits
        return ExtractResponse(pages=pages, failed=failed, credits=credits)

    async def _post(self, path: str, body: dict[str, Any]) -> dict[str, Any]:
        headers = {"Authorization": f"Bearer {self._api_key}"}
        async with httpx.AsyncClient(
            base_url=TAVILY_URL, timeout=self.timeout_s, transport=self._transport
        ) as client:
            for attempt in range(self.max_retries + 1):
                last_try = attempt == self.max_retries
                try:
                    response = await client.post(path, json=body, headers=headers)
                except httpx.TransportError as exc:  # timeouts, connection errors
                    if last_try:
                        raise SearchError(f"Tavily {path} failed: {exc!r}") from exc
                    await asyncio.sleep(self.backoff_s * 2**attempt)
                    continue

                if response.status_code == 200:
                    return response.json()
                if response.status_code in RETRY_STATUSES and not last_try:
                    await asyncio.sleep(_retry_after(response) or self.backoff_s * 2**attempt)
                    continue
                raise SearchError(
                    f"Tavily {path} returned {response.status_code}: {_error_text(response)}",
                    status=response.status_code,
                )
        raise AssertionError("unreachable")


def _credits(data: dict[str, Any]) -> int | None:
    usage = data.get("usage")
    return usage.get("credits") if isinstance(usage, dict) else None


def _retry_after(response: httpx.Response) -> float | None:
    try:
        return min(float(response.headers["retry-after"]), 30.0)
    except (KeyError, ValueError):
        return None


def _error_text(response: httpx.Response) -> str:
    """Tavily errors look like {"detail": {"error": "..."}}. 401 = bad key; 432/433 = the
    plan's credit limit is used up."""
    try:
        detail = response.json().get("detail")
    except ValueError:
        return response.text[:200]
    if isinstance(detail, dict):
        return str(detail.get("error") or detail)
    return str(detail)[:200]


def get_search_provider() -> SearchProvider:
    settings = get_settings()
    key = settings.tavily_api_key.get_secret_value() if settings.tavily_api_key else ""
    if not key:
        raise SearchError("TAVILY_API_KEY is not set (get a free key at https://app.tavily.com)")
    return TavilySearch(
        key,
        depth=settings.search_depth,
        max_results=settings.search_max_results,
        timeout_s=settings.search_timeout_s,
        max_retries=settings.search_max_retries,
    )
