"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isLive } from "@/lib/meta";
import { JOBS, USAGE } from "@/lib/mock-data";
import { Icon, Mark, type IconName } from "./icon";
import { Meter, StatusDot, cx } from "./ui";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "New research", icon: "compose" },
  { href: "/library", label: "Library", icon: "library" },
];

export function Sidebar() {
  const pathname = usePathname();
  const inProgress = JOBS.filter((j) => isLive(j.status));
  const recent = JOBS.filter((j) => !isLive(j.status)).slice(0, 5);

  return (
    <aside className="glass sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-hair md:flex">
      <div className="flex h-14 items-center gap-2.5 px-5">
        <Mark className="size-6" />
        <span className="text-[15px] font-semibold tracking-[-0.01em]">Research</span>
        <span className="ml-auto rounded-full bg-fill-strong px-2 py-0.5 text-[10px] font-medium text-muted">
          Concept
        </span>
      </div>

      <nav className="px-3 pt-1">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx(
                "press flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px]",
                active ? "bg-fill-strong font-medium text-ink" : "text-ink-2 hover:bg-fill",
              )}
            >
              <Icon name={item.icon} className="size-4 text-muted" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto px-3">
        <SidebarSection title="In progress">
          {inProgress.map((j) => (
            <SidebarJob key={j.id} id={j.id} query={j.query} active={pathname === `/jobs/${j.id}`}>
              <StatusDot status={j.status} className="mt-[7px]" />
            </SidebarJob>
          ))}
        </SidebarSection>
        <SidebarSection title="Recent">
          {recent.map((j) => (
            <SidebarJob key={j.id} id={j.id} query={j.query} active={pathname === `/jobs/${j.id}`}>
              <StatusDot status={j.status} className="mt-[7px]" />
            </SidebarJob>
          ))}
        </SidebarSection>
      </div>

      <div className="border-t border-hair p-4">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium text-ink-2">Today</span>
          <span className="tabular-nums text-muted">
            {USAGE.unitsUsed} / {USAGE.unitsLimit} units
          </span>
        </div>
        <Meter value={USAGE.unitsUsed} max={USAGE.unitsLimit} className="mt-2" />
        <div className="mt-4 flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
            SW
          </span>
          <div className="min-w-0 text-xs leading-tight">
            <div className="truncate font-medium">Seif Walid</div>
            <div className="text-muted">Free plan</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function SidebarSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <div className="eyebrow px-2.5 pb-1.5">{title}</div>
      <ul className="space-y-px">{children}</ul>
    </div>
  );
}

function SidebarJob({
  id,
  query,
  active,
  children,
}: {
  id: string;
  query: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={`/jobs/${id}`}
        className={cx(
          "press flex gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] leading-snug",
          active ? "bg-fill-strong text-ink" : "text-ink-2 hover:bg-fill",
        )}
      >
        {children}
        <span className="line-clamp-2">{query}</span>
      </Link>
    </li>
  );
}

/** Compact top bar for small screens, where the sidebar is hidden. */
export function MobileBar() {
  return (
    <header className="glass sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-hair px-4 md:hidden">
      <Mark className="size-6" />
      <span className="text-[15px] font-semibold">Research</span>
      <nav className="ml-auto flex gap-1">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            className="press grid size-8 place-items-center rounded-full text-ink-2 hover:bg-fill"
          >
            <Icon name={item.icon} />
          </Link>
        ))}
      </nav>
    </header>
  );
}
