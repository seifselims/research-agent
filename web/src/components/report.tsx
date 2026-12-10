"use client";

import { Fragment, type ReactNode } from "react";
import type { Job, Paragraph, Source } from "@/lib/types";
import { Icon } from "./icon";
import { cx } from "./ui";

type CiteProps = { sources: Map<number, Source>; active?: string; onCite: (sourceId: string) => void };

/** Turns "text [1][3] more" into text with citation pills. */
function withCitations(text: string, props: CiteProps): ReactNode[] {
  return text.split(/((?:\[\d+\])+)/g).map((part, i) => {
    const nums = part.match(/\d+/g);
    if (!nums || !/^\[/.test(part)) return <Fragment key={i}>{part}</Fragment>;
    return (
      <span key={i} className="whitespace-nowrap">
        {nums.map((n) => (
          <Cite key={n} n={Number(n)} {...props} />
        ))}
      </span>
    );
  });
}

function Cite({ n, sources, active, onCite }: { n: number } & CiteProps) {
  const s = sources.get(n);
  if (!s) return null;
  const isActive = active === s.id;
  return (
    <button
      type="button"
      onClick={() => onCite(s.id)}
      aria-label={`Source ${n}: ${s.title}`}
      className={cx(
        "cite relative mx-[1px] inline-grid h-[18px] min-w-[18px] -translate-y-[2px] place-items-center rounded-[5px] px-1 align-middle font-sans text-[11px] font-semibold tabular-nums transition-colors",
        isActive ? "bg-accent text-white" : "bg-accent-soft text-accent hover:bg-accent hover:text-white",
      )}
    >
      {n}
      <span
        role="tooltip"
        className="cite-pop pointer-events-none absolute bottom-full left-1/2 z-30 mb-2.5 block w-80 rounded-xl bg-surface p-3.5 text-left font-sans text-ink shadow-pop"
      >
        <span className="flex items-center gap-2 text-[11px] font-medium text-muted">
          <Favicon domain={s.domain} />
          {s.domain} · {s.year}
        </span>
        <span className="mt-1.5 block text-[13px] font-semibold leading-snug tracking-[-0.01em]">{s.title}</span>
        {s.passage && (
          <span className="mt-2.5 block border-l-2 border-accent pl-2.5 font-serif text-[13px] font-normal leading-relaxed text-ink-2">
            {s.passage}
          </span>
        )}
        <span className="mt-2.5 flex items-center gap-1 text-[11px] font-medium text-green">
          <Icon name="check" className="size-3" strokeWidth={2.5} />
          Claim verified against this passage
        </span>
      </span>
    </button>
  );
}

export function Favicon({ domain }: { domain: string }) {
  // Placeholder monogram; real favicons would come from the source URL.
  return (
    <span className="grid size-4 shrink-0 place-items-center rounded-[4px] bg-fill-strong text-[9px] font-bold uppercase text-ink-2">
      {domain[0]}
    </span>
  );
}

function Para({ p, cite }: { p: Paragraph; cite: CiteProps }) {
  if (typeof p === "string") return <p>{withCitations(p, cite)}</p>;
  return (
    <p className="rounded-xl bg-fill px-4 py-3 italic">
      <span className="mb-1 block font-sans text-[11px] font-semibold not-italic tracking-[0.04em] text-muted uppercase">
        Agent’s reasoning · not from a source
      </span>
      {p.inference}
    </p>
  );
}

export function Report({
  job,
  activeSource,
  onCite,
}: {
  job: Job;
  activeSource?: string;
  onCite: (sourceId: string) => void;
}) {
  const report = job.report!;
  const cited = job.sources.filter((s) => s.n).sort((a, b) => a.n! - b.n!);
  const cite: CiteProps = { sources: new Map(cited.map((s) => [s.n!, s])), active: activeSource, onCite };
  const v = report.verification;

  return (
    <article>
      {job.status === "partial" && job.partialNote && (
        <div className="mb-8 flex gap-3 rounded-2xl bg-amber-soft px-4 py-3.5 text-sm text-ink-2">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-amber" />
          <div>
            <div className="font-medium text-ink">Partial report</div>
            <div className="mt-0.5 text-muted">{job.partialNote}</div>
          </div>
        </div>
      )}

      <header>
        <div className="eyebrow">Report</div>
        <h2 className="mt-2 font-serif text-[2rem] leading-tight tracking-[-0.015em] text-ink">{report.title}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1 font-medium text-green">
            <Icon name="check" className="size-3.5" strokeWidth={2.25} />
            {v.claims} claims verified
          </span>
          {v.rewritten > 0 && <span>{v.rewritten} rewritten to match sources</span>}
          {v.removed > 0 && <span>{v.removed} removed</span>}
          <span>{cited.length} sources cited</span>
        </div>
      </header>

      <section className="prose-report mt-8 border-l-2 border-ink pl-5 text-[1.1875rem] leading-[1.65] text-ink">
        <p>{withCitations(report.summary, cite)}</p>
      </section>

      <ReportSection title="Key findings">
        <div className="space-y-9">
          {report.findings.map((f, i) => (
            <div key={f.heading}>
              <h4 className="flex items-baseline gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-ink">
                <span className="font-mono text-xs font-normal text-faint">{String(i + 1).padStart(2, "0")}</span>
                {f.heading}
              </h4>
              <div className="prose-report mt-2.5 space-y-4">
                {f.paragraphs.map((p, j) => (
                  <Para key={j} p={p} cite={cite} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </ReportSection>

      {report.disagreements.length > 0 && (
        <ReportSection title="Where sources disagree">
          {report.disagreements.map((d) => (
            <div key={d.topic}>
              <h4 className="text-[15px] font-semibold tracking-[-0.01em]">{d.topic}</h4>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {d.sides.map((side, i) => (
                  <div key={side.position} className="rounded-2xl bg-surface p-4 shadow-card">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink-2">
                      <span className={cx("size-2 rounded-full", i === 0 ? "bg-accent" : "bg-amber")} />
                      {side.position}
                    </div>
                    <p className="prose-report mt-2 text-[15px] leading-relaxed">{withCitations(side.text, cite)}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </ReportSection>
      )}

      <ReportSection title="Gaps and limitations">
        <ul className="space-y-2.5">
          {report.gaps.map((g) => (
            <li key={g} className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
              <span className="mt-[9px] size-1 shrink-0 rounded-full bg-faint" />
              {g}
            </li>
          ))}
        </ul>
      </ReportSection>

      <ReportSection title="Sources">
        <ol className="space-y-3">
          {cited.map((s) => (
            <li key={s.id} className="flex gap-3 text-sm">
              <span className="w-5 shrink-0 text-right font-mono text-xs leading-5 text-faint">{s.n}.</span>
              <button
                type="button"
                onClick={() => onCite(s.id)}
                className="text-left leading-5 text-ink-2 hover:text-accent"
              >
                {s.title}
                <span className="text-muted">
                  {" "}
                  · {s.publisher}, {s.year}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </ReportSection>
    </article>
  );
}

function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h3 className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
        {title}
        <span className="h-px flex-1 bg-hair" />
      </h3>
      {children}
    </section>
  );
}
