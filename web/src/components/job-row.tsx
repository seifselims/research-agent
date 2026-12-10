import Link from "next/link";
import { formatDuration, isLive } from "@/lib/meta";
import type { Job } from "@/lib/types";
import { Icon } from "./icon";
import { DepthTag, StageTracker, StatusBadge } from "./ui";

/** One row in a job list (home page, library). */
export function JobRow({ job }: { job: Job }) {
  const live = isLive(job.status);
  return (
    <Link
      href={`/jobs/${job.id}`}
      className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-fill sm:grid-cols-[1fr_7.5rem_6rem_4.5rem_1rem]"
    >
      <div className="min-w-0">
        <div className="truncate text-[15px] font-medium tracking-[-0.01em] text-ink">{job.query}</div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          <span>{job.created}</span>
          {!live && job.metrics.read > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>{job.metrics.read} sources read</span>
            </>
          )}
        </div>
        {live && job.status !== "queued" && (
          <div className="mt-3 max-w-xs">
            <StageTracker job={job} compact />
          </div>
        )}
      </div>
      <div className="justify-self-end sm:justify-self-start">
        <StatusBadge status={job.status} />
      </div>
      <div className="hidden sm:block">
        <DepthTag depth={job.depth} />
      </div>
      <div className="hidden text-right text-xs tabular-nums text-muted sm:block">
        {job.status === "queued" ? "—" : formatDuration(job.elapsedSec)}
      </div>
      <Icon
        name="arrowRight"
        className="hidden size-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink-2 sm:block"
      />
    </Link>
  );
}
