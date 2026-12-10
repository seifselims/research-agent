"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DEPTH_META, STATUS_META, formatDuration, isLive } from "@/lib/meta";
import { STAGES, type Job, type JobEvent, type JobStatus, type PlanItem, type Source } from "@/lib/types";
import { Icon } from "./icon";
import { Favicon, Report } from "./report";
import { Button, Card, DepthTag, StageTracker, StatusBadge, cx } from "./ui";

const LIVE_STEP_MS = 2600;

/** Mock live updates: replays `job.upcoming` as if they arrived over SSE. */
function useLiveJob(job: Job) {
  const upcoming = job.upcoming ?? [];
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(job.elapsedSec);
  const [cancelledAt, setCancelledAt] = useState<string | null>(null);

  const arrived = upcoming.slice(0, step);
  const lastStatus = [...arrived].reverse().find((e) => e.status)?.status;
  const status: JobStatus = cancelledAt ? "cancelled" : (lastStatus ?? job.status);
  const running = isLive(status) && status !== "queued";

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (!running || step >= upcoming.length) return;
    const t = setTimeout(() => setStep((s) => s + 1), LIVE_STEP_MS);
    return () => clearTimeout(t);
  }, [running, step, upcoming.length]);

  const events: JobEvent[] = [...job.events, ...arrived];
  if (cancelledAt) events.push({ time: cancelledAt, stage: "system", tone: "error", message: "Cancelled by you" });

  const readIds = new Set(arrived.map((e) => e.readSource).filter(Boolean));
  const readTotal = [...arrived].reverse().find((e) => e.readTotal)?.readTotal;
  const pastReading = STAGES.indexOf(status as (typeof STAGES)[number]) > STAGES.indexOf("reading");

  const pendingId = running
    ? job.sources.find((s) => (s.status === "reading" || s.status === "queued") && !readIds.has(s.id))?.id
    : undefined;
  const sources: Source[] = job.sources.map((s) => {
    if (s.status !== "reading" && s.status !== "queued") return s;
    if (readIds.has(s.id) || pastReading) return { ...s, status: "read", evidence: s.evidence ?? 2 };
    return { ...s, status: s.id === pendingId ? "reading" : "queued" };
  });

  const metrics = { ...job.metrics, read: readTotal ?? job.metrics.read + readIds.size };

  return {
    status,
    elapsed,
    events,
    sources,
    metrics,
    newestIndex: job.events.length + arrived.length - 1,
    cancel: () => {
      const last = events[events.length - 1]?.time ?? "00:00:00";
      setCancelledAt(last);
    },
  };
}

type Tab = "sources" | "activity" | "plan";

export function JobView({ job }: { job: Job }) {
  const live = useLiveJob(job);
  const view: Job = { ...job, status: live.status, sources: live.sources, metrics: live.metrics };
  const hasReport = !!job.report && (view.status === "completed" || view.status === "partial");
  const running = isLive(view.status) && view.status !== "queued";

  const [tab, setTab] = useState<Tab>(hasReport || running ? "sources" : "activity");
  const [activeSource, setActiveSource] = useState<string>();
  const [confirmCancel, setConfirmCancel] = useState(false);

  function focusSource(id: string) {
    setActiveSource(id);
    setTab("sources");
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 sm:px-8">
      <Link href="/library" className="press inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink">
        <Icon name="chevronLeft" className="size-3.5" />
        Library
      </Link>

      {/* Header */}
      <header className="enter mt-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={view.status} />
          <DepthTag depth={job.depth} />
          <span className="ml-1 text-xs text-muted">{job.created}</span>
        </div>
        <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <h1 className="display max-w-3xl text-balance">{job.query}</h1>
          <div className="flex shrink-0 gap-2">
            {running &&
              (confirmCancel ? (
                <>
                  <Button variant="ghost" onClick={() => setConfirmCancel(false)}>
                    Keep running
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      live.cancel();
                      setConfirmCancel(false);
                    }}
                  >
                    Stop research
                  </Button>
                </>
              ) : (
                <Button onClick={() => setConfirmCancel(true)}>
                  <Icon name="stop" className="size-3" strokeWidth={2.5} />
                  Cancel
                </Button>
              ))}
            {hasReport && (
              <>
                <Button>
                  <Icon name="link" className="size-3.5" />
                  Copy link
                </Button>
                <Button variant="primary">
                  <Icon name="share" className="size-3.5" />
                  Export
                </Button>
              </>
            )}
            {(view.status === "failed" || view.status === "cancelled") && (
              <Link
                href="/"
                className="press inline-flex h-8 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-medium text-bg hover:opacity-90"
              >
                <Icon name="retry" className="size-3.5" />
                Edit and retry
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Pipeline + metrics */}
      <section className="enter mt-8" style={{ "--d": "60ms" } as React.CSSProperties}>
        <StageTracker job={view} />
        <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-hair shadow-card sm:grid-cols-6">
          <Metric label="Elapsed" value={view.status === "queued" ? "—" : formatDuration(live.elapsed)} live={running} />
          <Metric label="Candidates" value={view.metrics.candidates || "—"} />
          <Metric label="Sources read" value={view.metrics.read || "—"} />
          <Metric label="Skipped" value={view.metrics.skipped || "—"} />
          <Metric label="AI calls" value={view.metrics.llmCalls || "—"} />
          <Metric label="Est. cost" value={view.metrics.cost ? `$${view.metrics.cost.toFixed(2)}` : "—"} />
        </dl>
      </section>

      {/* Body */}
      <div
        className="enter mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_21rem]"
        style={{ "--d": "120ms" } as React.CSSProperties}
      >
        <div className="min-w-0">
          {hasReport && <Report job={view} activeSource={activeSource} onCite={focusSource} />}
          {running && <LivePanel job={view} events={live.events} newestIndex={live.newestIndex} />}
          {view.status === "queued" && <QueuedPanel job={job} />}
          {view.status === "failed" && <EndedPanel job={job} tone="red" title="Research couldn’t start" body={job.reason} />}
          {view.status === "cancelled" && (
            <EndedPanel
              job={view}
              tone="gray"
              title="You cancelled this research"
              body="The progress trail is kept, but no report was written. Sources already read stay available if you retry."
            />
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="mb-4 grid grid-cols-3 rounded-full bg-fill-strong p-0.5 text-[13px]">
            {(["sources", "activity", "plan"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className={cx(
                  "h-7 rounded-full capitalize transition-all",
                  tab === t ? "bg-surface font-medium text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]" : "text-muted hover:text-ink-2",
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto pr-1 [scrollbar-width:thin]">
            {tab === "sources" && <SourceList sources={view.sources} active={activeSource} />}
            {tab === "activity" && <Timeline events={live.events} />}
            {tab === "plan" && <Plan items={job.plan} />}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Metric({ label, value, live }: { label: string; value: ReactNode; live?: boolean }) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5 text-lg font-semibold tabular-nums tracking-[-0.02em]">
        {value}
        {live && <span className="live-dot size-1.5 rounded-full bg-accent" />}
      </dd>
    </div>
  );
}

/* ----------------------------------------------------------- Running state */

function LivePanel({ job, events, newestIndex }: { job: Job; events: JobEvent[]; newestIndex: number }) {
  const label = STATUS_META[job.status].label;
  const recent = events.map((e, i) => ({ e, i })).reverse();
  return (
    <div>
      <div className="flex items-start gap-4">
        <span className="relative mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft">
          <span className="size-4 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
        </span>
        <div>
          <h2 className="title">{label}…</h2>
          <p className="mt-1 text-sm text-muted">
            You can close this page. The research keeps going, and the report will be waiting in your
            library.
          </p>
        </div>
      </div>

      <Card className="mt-8 overflow-hidden">
        <div className="flex items-center justify-between border-b border-hair px-5 py-3">
          <span className="text-[13px] font-medium">Live activity</span>
          <span className="flex items-center gap-1.5 text-xs text-accent">
            <span className="live-dot size-1.5 rounded-full bg-accent" />
            Streaming
          </span>
        </div>
        <ol className="divide-y divide-hair">
          {recent.slice(0, 9).map(({ e, i }) => (
            <li key={i} className={cx("flex gap-4 px-5 py-3", i === newestIndex && "event-in")}>
              <time className="w-16 shrink-0 font-mono text-xs leading-5 text-faint">{e.time}</time>
              <EventDot tone={e.tone} />
              <div className="min-w-0 text-[13px] leading-5">
                <span className="text-ink">{e.message}</span>
                {e.detail && <span className="block truncate text-muted">{e.detail}</span>}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <h3 className="eyebrow mb-3 mt-10">Research plan</h3>
      <Plan items={job.plan} />
    </div>
  );
}

function QueuedPanel({ job }: { job: Job }) {
  return (
    <Card className="p-8">
      <div className="flex items-start gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fill-strong text-muted">
          <Icon name="clock" className="size-5" />
        </span>
        <div>
          <h2 className="title">Waiting for a worker</h2>
          <p className="mt-1 text-sm text-muted">
            Position {job.queuePosition} in the queue. {DEPTH_META[job.depth].label} research usually takes{" "}
            {DEPTH_META[job.depth].time} once it starts.
          </p>
        </div>
      </div>
      <ol className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          ["Plan", "Break the question into sub-questions"],
          ["Search & read", `${DEPTH_META[job.depth].sources} from varied publishers`],
          ["Write & verify", "Every claim checked against its passage"],
        ].map(([t, d], i) => (
          <li key={t} className="rounded-xl bg-fill p-4">
            <div className="font-mono text-xs text-faint">0{i + 1}</div>
            <div className="mt-2 text-sm font-medium">{t}</div>
            <div className="mt-0.5 text-xs leading-relaxed text-muted">{d}</div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function EndedPanel({ job, tone, title, body }: { job: Job; tone: "red" | "gray"; title: string; body?: string }) {
  return (
    <div>
      <Card className="p-8">
        <div className="flex items-start gap-4">
          <span
            className={cx(
              "grid size-10 shrink-0 place-items-center rounded-full",
              tone === "red" ? "bg-red-soft text-red" : "bg-fill-strong text-muted",
            )}
          >
            <Icon name={tone === "red" ? "alert" : "stop"} className="size-5" />
          </span>
          <div>
            <h2 className="title">{title}</h2>
            {body && <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-2">{body}</p>}
          </div>
        </div>
      </Card>
      {job.plan.length > 0 && (
        <>
          <h3 className="eyebrow mb-3 mt-10">Research plan</h3>
          <Plan items={job.plan} />
        </>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- Side panels */

function SourceList({ sources, active }: { sources: Source[]; active?: string }) {
  const refs = useRef(new Map<string, HTMLLIElement>());
  useEffect(() => {
    if (active) refs.current.get(active)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [active]);

  const used = sources.filter((s) => s.status !== "skipped");
  const skipped = sources.filter((s) => s.status === "skipped");

  if (!sources.length) return <Empty>Sources appear here as the agent finds and reads them.</Empty>;

  return (
    <div className="space-y-6">
      <ul className="space-y-1.5">
        {used.map((s) => (
          <li
            key={s.id}
            ref={(el) => {
              if (el) refs.current.set(s.id, el);
            }}
            className={cx(
              "rounded-xl p-3 transition-colors duration-300",
              active === s.id ? "bg-accent-soft ring-1 ring-accent/40" : "hover:bg-fill",
            )}
          >
            <div className="flex gap-3">
              {s.n && (
                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-[5px] bg-accent-soft px-1 text-[11px] font-semibold tabular-nums text-accent">
                  {s.n}
                </span>
              )}
              <div className="min-w-0">
                <div className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">{s.title}</div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <Favicon domain={s.domain} />
                  <span className="truncate">
                    {s.domain} · {s.year}
                  </span>
                </div>
                <SourceStatus s={s} />
                {active === s.id && s.passage && (
                  <blockquote className="mt-3 border-l-2 border-accent pl-3 font-serif text-[13px] leading-relaxed text-ink-2">
                    {s.passage}
                  </blockquote>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {skipped.length > 0 && (
        <div>
          <div className="eyebrow mb-2 px-3">Skipped</div>
          <ul className="space-y-1">
            {skipped.map((s) => (
              <li key={s.id} className="flex items-start gap-3 rounded-xl px-3 py-2 text-[13px] text-muted">
                <Icon name="x" className="mt-0.5 size-3.5 shrink-0 text-faint" />
                <div className="min-w-0">
                  <div className="line-clamp-1 line-through decoration-hair-strong">{s.title}</div>
                  <div className="text-xs text-faint">
                    {s.domain} · {s.skipReason}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function SourceStatus({ s }: { s: Source }) {
  if (s.status === "read")
    return (
      <div className="mt-1.5 text-[11px] text-faint">
        {s.chunks ? `${s.chunks} chunks · ` : ""}
        {s.evidence} evidence
      </div>
    );
  if (s.status === "reading")
    return (
      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-accent">
        <span className="size-2.5 animate-spin rounded-full border-[1.5px] border-accent/25 border-t-accent" />
        Reading
      </div>
    );
  return <div className="mt-1.5 text-[11px] text-faint">Queued to read</div>;
}

function Timeline({ events }: { events: JobEvent[] }) {
  return (
    <ol className="relative ml-1.5 border-l border-hair pl-5">
      {events.map((e, i) => (
        <li key={i} className="relative pb-4 last:pb-0">
          <span className="absolute -left-[23.5px] top-[5px]">
            <EventDot tone={e.tone} ring />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] leading-snug text-ink">{e.message}</span>
          </div>
          {e.detail && <div className="mt-0.5 text-xs leading-snug text-muted">{e.detail}</div>}
          <time className="mt-0.5 block font-mono text-[11px] text-faint">{e.time}</time>
        </li>
      ))}
    </ol>
  );
}

function EventDot({ tone, ring }: { tone: JobEvent["tone"]; ring?: boolean }) {
  return (
    <span
      className={cx(
        "mt-[7px] block size-1.5 shrink-0 rounded-full",
        ring && "mt-0 size-2 ring-4 ring-bg",
        tone === "info" && "bg-faint",
        tone === "success" && "bg-green",
        tone === "warning" && "bg-amber",
        tone === "error" && "bg-red",
      )}
    />
  );
}

function Plan({ items }: { items: PlanItem[] }) {
  if (!items.length) return <Empty>The plan appears once the agent has broken the question into sub-questions.</Empty>;
  return (
    <ol className="space-y-1.5">
      {items.map((p, i) => (
        <li key={p.question} className="flex gap-3 rounded-xl bg-surface p-3.5 shadow-card">
          <span className="font-mono text-xs leading-5 text-faint">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] leading-5 text-ink">{p.question}</div>
            <div
              className={cx(
                "mt-1 text-[11px] font-medium",
                p.state === "covered" && "text-green",
                p.state === "gap" && "text-amber",
                p.state === "active" && "text-accent",
                p.state === "pending" && "text-faint",
              )}
            >
              {p.state === "covered" && `Answered · ${p.evidence} evidence`}
              {p.state === "gap" && "Gap · not enough evidence found"}
              {p.state === "active" && `Gathering · ${p.evidence ?? 0} evidence so far`}
              {p.state === "pending" && "Not started"}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-hair-strong px-4 py-8 text-center text-[13px] text-muted">{children}</div>;
}
