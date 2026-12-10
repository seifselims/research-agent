import type { Depth, Job, JobStatus, Stage } from "./types";
import { STAGES } from "./types";

export type Tone = "accent" | "green" | "amber" | "red" | "gray";

export const STATUS_META: Record<JobStatus, { label: string; tone: Tone; live: boolean }> = {
  queued: { label: "Queued", tone: "gray", live: true },
  planning: { label: "Planning", tone: "accent", live: true },
  searching: { label: "Searching", tone: "accent", live: true },
  reading: { label: "Reading", tone: "accent", live: true },
  analyzing: { label: "Analyzing", tone: "accent", live: true },
  writing: { label: "Writing", tone: "accent", live: true },
  verifying: { label: "Verifying", tone: "accent", live: true },
  completed: { label: "Completed", tone: "green", live: false },
  partial: { label: "Partial", tone: "amber", live: false },
  failed: { label: "Failed", tone: "red", live: false },
  cancelled: { label: "Cancelled", tone: "gray", live: false },
};

export const STAGE_LABEL: Record<Stage, string> = {
  planning: "Plan",
  searching: "Search",
  reading: "Read",
  analyzing: "Analyze",
  writing: "Write",
  verifying: "Verify",
};

export const DEPTH_META: Record<
  Depth,
  { label: string; subq: string; sources: string; time: string; units: number }
> = {
  quick: { label: "Quick", subq: "Up to 3 sub-questions", sources: "5–8 sources", time: "~1 min", units: 1 },
  standard: {
    label: "Standard",
    subq: "Up to 5 sub-questions",
    sources: "10–20 sources",
    time: "3–5 min",
    units: 3,
  },
  deep: { label: "Deep", subq: "Up to 8 sub-questions", sources: "25–50 sources", time: "10–20 min", units: 10 },
};

export function isLive(status: JobStatus) {
  return STATUS_META[status].live;
}

/** Index of the stage currently in progress (or -1 when queued / 6 when done). */
export function stageIndex(job: Pick<Job, "status" | "failedAt">): number {
  const s = job.status;
  if (s === "queued") return -1;
  if (s === "completed" || s === "partial") return STAGES.length;
  if (s === "failed" || s === "cancelled") return job.failedAt ? STAGES.indexOf(job.failedAt) : 0;
  return STAGES.indexOf(s);
}

export function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}
