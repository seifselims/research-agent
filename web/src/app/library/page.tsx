import type { Metadata } from "next";
import { Library } from "@/components/library";

export const metadata: Metadata = { title: "Library" };

export default function LibraryPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-24 pt-12 sm:px-8">
      <header className="enter mb-8">
        <h1 className="title">Library</h1>
        <p className="mt-1 text-sm text-muted">Every research job you have run, with its report and full trail.</p>
      </header>
      <div className="enter" style={{ "--d": "60ms" } as React.CSSProperties}>
        <Library />
      </div>
    </div>
  );
}
