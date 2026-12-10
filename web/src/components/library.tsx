"use client";

import { useState } from "react";
import { isLive } from "@/lib/meta";
import { JOBS } from "@/lib/mock-data";
import type { Job } from "@/lib/types";
import { Icon } from "./icon";
import { JobRow } from "./job-row";
import { Card, cx } from "./ui";

const FILTERS: { key: string; label: string; match: (j: Job) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "running", label: "In progress", match: (j) => isLive(j.status) },
  { key: "done", label: "Reports", match: (j) => j.status === "completed" || j.status === "partial" },
  { key: "ended", label: "Failed & cancelled", match: (j) => j.status === "failed" || j.status === "cancelled" },
];

export function Library() {
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const f = FILTERS.find((x) => x.key === filter)!;
  const jobs = JOBS.filter(f.match).filter((j) => j.query.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1">
          {FILTERS.map((x) => {
            const count = JOBS.filter(x.match).length;
            return (
              <button
                key={x.key}
                onClick={() => setFilter(x.key)}
                aria-pressed={filter === x.key}
                className={cx(
                  "press h-8 rounded-full px-3 text-[13px]",
                  filter === x.key ? "bg-ink font-medium text-bg" : "text-ink-2 hover:bg-fill-strong",
                )}
              >
                {x.label}
                <span className={cx("ml-1.5 tabular-nums", filter === x.key ? "opacity-60" : "text-faint")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <label className="relative ml-auto w-full sm:w-60">
          <span className="sr-only">Search research</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            className="h-8 w-full rounded-full bg-fill-strong pl-8 pr-3 text-[13px] placeholder:text-faint focus:bg-surface focus:shadow-[0_0_0_1px_var(--accent),0_0_0_4px_var(--accent-soft)] focus:outline-none"
          />
        </label>
      </div>

      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[1fr_7.5rem_6rem_4.5rem_1rem] gap-x-6 border-b border-hair px-5 py-2.5 text-xs text-muted sm:grid">
          <span>Question</span>
          <span>Status</span>
          <span>Depth</span>
          <span className="text-right">Time</span>
          <span />
        </div>
        {jobs.length ? (
          <div className="divide-y divide-hair">
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </div>
        ) : (
          <div className="px-5 py-16 text-center text-sm text-muted">No research matches “{q}”.</div>
        )}
      </Card>
    </>
  );
}
