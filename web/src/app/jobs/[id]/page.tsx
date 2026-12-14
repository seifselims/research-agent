import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JobView } from "@/components/job-view";
import { JOBS, getJob } from "@/lib/mock-data";

export function generateStaticParams() {
  return JOBS.map((j) => ({ id: j.id }));
}

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getJob(id)?.query ?? "Not found" };
}

// `params` is URL data: read it inside <Suspense> so every link to this route
// shares one prefetched shell and navigation shows the skeleton instantly.
export default function JobPage({ params }: PageProps<"/jobs/[id]">) {
  return (
    <Suspense fallback={<JobSkeleton />}>
      <Job params={params} />
    </Suspense>
  );
}

async function Job({ params }: { params: PageProps<"/jobs/[id]">["params"] }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job) notFound();
  return <JobView job={job} />;
}

function JobSkeleton() {
  const bar = "rounded-full bg-fill-strong animate-pulse";
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 sm:px-8" aria-busy="true" aria-label="Loading">
      <div className={`${bar} h-4 w-16`} />
      <div className="mt-5 flex gap-2">
        <div className={`${bar} h-6 w-24`} />
        <div className={`${bar} h-6 w-20`} />
      </div>
      <div className={`${bar} mt-5 h-10 w-full max-w-2xl rounded-xl`} />
      <div className="mt-8 grid grid-cols-6 gap-1.5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`${bar} h-1.5`} />
        ))}
      </div>
      <div className="mt-12 h-20 rounded-2xl bg-surface shadow-card" />
      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-3">
          {[100, 92, 96, 70].map((w, i) => (
            <div key={i} className={`${bar} h-4`} style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-surface shadow-card" />
      </div>
    </div>
  );
}
