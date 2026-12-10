import Link from "next/link";
import type { CSSProperties } from "react";
import { Composer } from "@/components/composer";
import { JobRow } from "@/components/job-row";
import { Card } from "@/components/ui";
import { isLive } from "@/lib/meta";
import { JOBS, USAGE } from "@/lib/mock-data";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default function NewResearchPage() {
  const inProgress = JOBS.filter((j) => isLive(j.status));
  const recent = JOBS.filter((j) => !isLive(j.status)).slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-[44rem] px-5 pb-24 pt-16 sm:pt-24">
      <header className="enter mb-8">
        <h1 className="display">What should we look into?</h1>
        <p className="mt-3 max-w-[34rem] text-[17px] leading-relaxed text-muted">
          The agent plans, searches and reads the web, then writes a report where every claim is
          cited to a passage it actually read.
        </p>
      </header>

      <section className="enter" style={delay(60)}>
        <Composer />
      </section>

      <section className="enter mt-14" style={delay(120)}>
        <div className="mb-3 flex items-baseline justify-between px-1">
          <h2 className="eyebrow">In progress</h2>
          <span className="text-xs text-muted">
            {USAGE.running} of {USAGE.runningLimit} running
          </span>
        </div>
        <Card className="divide-y divide-hair overflow-hidden">
          {inProgress.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </Card>
      </section>

      <section className="enter mt-10" style={delay(180)}>
        <div className="mb-3 flex items-baseline justify-between px-1">
          <h2 className="eyebrow">Recent</h2>
          <Link href="/library" className="text-xs font-medium text-accent hover:underline">
            View all
          </Link>
        </div>
        <Card className="divide-y divide-hair overflow-hidden">
          {recent.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </Card>
      </section>
    </div>
  );
}
