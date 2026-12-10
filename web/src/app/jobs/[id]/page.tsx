import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobView } from "@/components/job-view";
import { JOBS, getJob } from "@/lib/mock-data";

export function generateStaticParams() {
  return JOBS.map((j) => ({ id: j.id }));
}

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getJob(id)?.query ?? "Not found" };
}

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const job = getJob(id);
  if (!job) notFound();
  return <JobView job={job} />;
}
