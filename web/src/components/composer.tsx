"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { DEPTH_META } from "@/lib/meta";
import { EXAMPLES, USAGE } from "@/lib/mock-data";
import type { Depth } from "@/lib/types";
import { Icon } from "./icon";
import { cx } from "./ui";

const DEPTHS: Depth[] = ["quick", "standard", "deep"];
const MIN_CHARS = 12;

export function Composer() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [depth, setDepth] = useState<Depth>("standard");
  const [submitting, setSubmitting] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow the textarea with its content.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [query]);

  const meta = DEPTH_META[depth];
  const unitsLeft = USAGE.unitsLimit - USAGE.unitsUsed;
  const overLimit = meta.units > unitsLeft;
  const tooShort = query.trim().length < MIN_CHARS;
  const canSubmit = !tooShort && !overLimit && !submitting;

  function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    // Mock: pretend the job was created and open the live job page.
    setTimeout(() => router.push("/jobs/remote-work"), 450);
  }

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="rounded-[22px] bg-surface shadow-card transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_var(--accent-soft),0_0_0_1px_var(--accent)]"
      >
        <label htmlFor="query" className="sr-only">
          Research question
        </label>
        <textarea
          id="query"
          ref={ref}
          rows={2}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
          placeholder="Ask a question worth a few minutes of reading…"
          className="block w-full resize-none bg-transparent px-5 pt-5 pb-2 text-[17px] leading-relaxed tracking-[-0.01em] placeholder:text-faint focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-3 px-3 pb-3 pt-1">
          <DepthControl value={depth} onChange={setDepth} />
          <span className="hidden text-xs text-muted sm:inline">
            {meta.subq} · {meta.sources} · {meta.time}
          </span>
          <div className="ml-auto flex items-center gap-3">
            <span className={cx("text-xs tabular-nums", overLimit ? "text-red" : "text-muted")}>
              {meta.units} {meta.units === 1 ? "unit" : "units"}
            </span>
            <button
              type="submit"
              disabled={!canSubmit}
              aria-label="Start research"
              className={cx(
                "press grid size-9 place-items-center rounded-full",
                canSubmit ? "bg-accent text-white hover:opacity-90" : "bg-fill-strong text-faint",
              )}
            >
              {submitting ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <Icon name="arrowUp" className="size-[18px]" strokeWidth={2.25} />
              )}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-3 flex min-h-5 items-center justify-between px-2 text-xs text-muted">
        <span>
          {overLimit
            ? `Not enough units left today for ${meta.label}. Resets in ${USAGE.resetsIn}.`
            : query.length > 0 && tooShort
              ? "Add a little more detail so the agent can plan sub-questions."
              : "Runs in the background. You can close this page at any time."}
        </span>
        <span className="hidden sm:inline">
          <kbd className="font-sans">⌘</kbd> <kbd className="font-sans">↵</kbd> to start
        </span>
      </div>

      <div className="mt-8">
        <div className="eyebrow mb-3 px-1">Try</div>
        <div className="flex flex-col gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setQuery(ex);
                ref.current?.focus();
              }}
              className="press group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-ink-2 hover:bg-surface hover:shadow-card"
            >
              <Icon name="sparkle" className="size-3.5 shrink-0 text-faint group-hover:text-accent" />
              <span className="flex-1">{ex}</span>
              <Icon
                name="arrowRight"
                className="size-3.5 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Segmented control with a sliding selection thumb. */
function DepthControl({ value, onChange }: { value: Depth; onChange: (d: Depth) => void }) {
  const index = DEPTHS.indexOf(value);
  return (
    <div role="radiogroup" aria-label="Depth" className="relative grid grid-cols-3 rounded-full bg-fill-strong p-0.5">
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-surface shadow-[0_1px_3px_rgb(0_0_0/0.12)] transition-transform duration-300 ease-out-soft"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {DEPTHS.map((d) => (
        <button
          key={d}
          type="button"
          role="radio"
          aria-checked={d === value}
          onClick={() => onChange(d)}
          className={cx(
            "relative z-10 h-7 px-3.5 text-[13px] transition-colors",
            d === value ? "font-medium text-ink" : "text-muted hover:text-ink-2",
          )}
        >
          {DEPTH_META[d].label}
        </button>
      ))}
    </div>
  );
}
