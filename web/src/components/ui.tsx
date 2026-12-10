import type { ReactNode } from "react";
import { DEPTH_META, STAGE_LABEL, STATUS_META, stageIndex, type Tone } from "@/lib/meta";
import { STAGES, type Depth, type Job, type JobStatus } from "@/lib/types";
import { Icon } from "./icon";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const TONE_TEXT: Record<Tone, string> = {
  accent: "text-accent",
  green: "text-green",
  amber: "text-amber",
  red: "text-red",
  gray: "text-muted",
};
const TONE_BG: Record<Tone, string> = {
  accent: "bg-accent-soft",
  green: "bg-green-soft",
  amber: "bg-amber-soft",
  red: "bg-red-soft",
  gray: "bg-fill-strong",
};
const TONE_DOT: Record<Tone, string> = {
  accent: "bg-accent",
  green: "bg-green",
  amber: "bg-amber",
  red: "bg-red",
  gray: "bg-faint",
};

export function StatusDot({ status, className }: { status: JobStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span
      className={cx("inline-block size-1.5 shrink-0 rounded-full", TONE_DOT[m.tone], m.live && "live-dot", className)}
      aria-hidden
    />
  );
}

export function StatusBadge({ status }: { status: JobStatus }) {
  const m = STATUS_META[status];
  return (
    <span
      className={cx(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium",
        TONE_BG[m.tone],
        TONE_TEXT[m.tone],
      )}
    >
      <StatusDot status={status} />
      {m.label}
    </span>
  );
}

export function DepthTag({ depth }: { depth: Depth }) {
  const bars = depth === "quick" ? 1 : depth === "standard" ? 2 : 3;
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-fill px-2.5 text-xs font-medium text-ink-2">
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cx("w-[3px] rounded-full", i < bars ? "bg-ink-2" : "bg-hair-strong")}
            style={{ height: 5 + i * 2.5 }}
          />
        ))}
      </span>
      {DEPTH_META[depth].label}
    </span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-2xl bg-surface shadow-card", className)}>{children}</div>;
}

export function Button({
  children,
  variant = "secondary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return (
    <button
      {...props}
      className={cx(
        "press inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium disabled:opacity-40",
        variant === "primary" && "bg-ink text-bg hover:opacity-90",
        variant === "secondary" && "bg-fill-strong text-ink hover:bg-hair-strong",
        variant === "ghost" && "text-ink-2 hover:bg-fill",
        variant === "danger" && "bg-red-soft text-red hover:opacity-80",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Six-segment pipeline indicator: Plan → Verify. */
export function StageTracker({
  job,
  compact = false,
}: {
  job: Pick<Job, "status" | "failedAt">;
  compact?: boolean;
}) {
  const current = stageIndex(job);
  const ended = job.status === "failed" || job.status === "cancelled";
  return (
    <ol className={cx("grid grid-cols-6", compact ? "gap-1" : "gap-1.5")} aria-label="Pipeline progress">
      {STAGES.map((stage, i) => {
        const done = i < current;
        const active = i === current && !ended;
        const stopped = i === current && ended;
        return (
          <li key={stage} className="min-w-0">
            <div
              className={cx(
                "relative overflow-hidden rounded-full",
                compact ? "h-1" : "h-1.5",
                done && (job.status === "partial" && i === STAGES.length - 1 ? "bg-amber" : "bg-accent"),
                active && "sweep bg-accent/60",
                stopped && (job.status === "failed" ? "bg-red" : "bg-faint"),
                !done && !active && !stopped && "bg-fill-strong",
              )}
            />
            {!compact && (
              <div
                className={cx(
                  "mt-2 flex items-center gap-1 truncate text-xs",
                  done && "text-ink-2",
                  active && "font-medium text-accent",
                  stopped && (job.status === "failed" ? "font-medium text-red" : "font-medium text-muted"),
                  !done && !active && !stopped && "text-faint",
                )}
                aria-current={active ? "step" : undefined}
              >
                {done && <Icon name="check" className="size-3" strokeWidth={2.25} />}
                {STAGE_LABEL[stage]}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function Meter({ value, max, className }: { value: number; max: number; className?: string }) {
  return (
    <div className={cx("h-1 overflow-hidden rounded-full bg-fill-strong", className)}>
      <div className="h-full rounded-full bg-ink-2" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}
