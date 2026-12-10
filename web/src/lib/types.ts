// UI-side shapes for the research agent concept. These loosely mirror the
// planned API (docs/Research_Agent_Architecture.md) but are mock-only for now.

export const STAGES = [
  "planning",
  "searching",
  "reading",
  "analyzing",
  "writing",
  "verifying",
] as const;

export type Stage = (typeof STAGES)[number];

export type FinalStatus = "completed" | "partial" | "failed" | "cancelled";
export type JobStatus = "queued" | Stage | FinalStatus;

export type Depth = "quick" | "standard" | "deep";

export type EventTone = "info" | "success" | "warning" | "error";

export interface JobEvent {
  time: string; // HH:MM:SS
  stage: Stage | "system";
  tone: EventTone;
  message: string;
  detail?: string;
}

export type SourceKind = "paper" | "docs" | "article" | "news" | "gov" | "blog";

export type SourceStatus = "read" | "reading" | "queued" | "skipped";

export interface Source {
  id: string;
  /** Citation number in the report, when cited. */
  n?: number;
  title: string;
  domain: string;
  publisher: string;
  year: string;
  kind: SourceKind;
  status: SourceStatus;
  skipReason?: string;
  chunks?: number;
  evidence?: number;
  /** The passage the citation points to. */
  passage?: string;
}

/** Paragraph text uses inline markers like [1][3] for citations. */
export type Paragraph = string | { inference: string };

export interface Report {
  title: string;
  summary: string;
  findings: { heading: string; paragraphs: Paragraph[] }[];
  disagreements: { topic: string; sides: { position: string; text: string }[] }[];
  gaps: string[];
  verification: { claims: number; rewritten: number; removed: number };
}

export interface PlanItem {
  question: string;
  evidence?: number;
  state: "pending" | "active" | "covered" | "gap";
}

export interface Job {
  id: string;
  query: string;
  depth: Depth;
  status: JobStatus;
  created: string; // display string
  createdShort: string;
  elapsedSec: number;
  plan: PlanItem[];
  metrics: { candidates: number; read: number; skipped: number; llmCalls: number; cost: number };
  events: JobEvent[];
  sources: Source[];
  report?: Report;
  /** For running jobs: events that "arrive" during the live demo. */
  upcoming?: (JobEvent & { status?: JobStatus; readSource?: string; readTotal?: number })[];
  failedAt?: Stage;
  reason?: string;
  partialNote?: string;
  queuePosition?: number;
}
