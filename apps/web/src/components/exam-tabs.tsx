"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@prashnex/ui";

export type ExamTabIcon =
  | "mock"
  | "study"
  | "notes"
  | "practice"
  | "syllabus"
  | "updates"
  | "doubts";

export interface ExamTabItem {
  id: string;
  label: string;
  icon?: ExamTabIcon;
  badge?: string;
  panel: ReactNode;
}

function TabIcon({ name }: { name: ExamTabIcon }) {
  const common = {
    viewBox: "0 0 20 20",
    className: "size-3.5 shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "mock") {
    return (
      <svg {...common}>
        <circle cx="10" cy="10" r="7" />
        <path d="M10 6v4l2.5 1.8" />
      </svg>
    );
  }
  if (name === "study") {
    return (
      <svg {...common}>
        <path d="M4 5.5c2-.8 4.2-.8 6 .5 1.8-1.3 4-1.3 6-.5v8.5c-2-.8-4.2-.8-6 .5-1.8-1.3-4-1.3-6-.5V5.5Z" />
        <path d="M10 6v9" />
      </svg>
    );
  }
  if (name === "notes") {
    return (
      <svg {...common}>
        <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5.5A1.5 1.5 0 0 1 4 14.5v-10Z" />
        <path d="M4 14.5A1.5 1.5 0 0 1 5.5 13H16" />
        <path d="M7.5 7h5M7.5 9.8h3.5" />
      </svg>
    );
  }
  if (name === "practice") {
    return (
      <svg {...common}>
        <path d="M4.5 13.5 9 9l2.5 2.5-4.5 4.5H4.5v-2.5Z" />
        <path d="m11.5 6.5 2-2 2 2-2 2" />
        <path d="M13 11.5 15 9.5" />
      </svg>
    );
  }
  if (name === "syllabus") {
    return (
      <svg {...common}>
        <path d="M4 5.5h12M4 10h12M4 14.5h8" />
        <circle cx="15.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (name === "updates") {
    return (
      <svg {...common}>
        <path d="M10 3.5a4.5 4.5 0 0 0-4.5 4.5v3L4 13.5h12L14.5 11V8A4.5 4.5 0 0 0 10 3.5Z" />
        <path d="M8.2 16a2 2 0 0 0 3.6 0" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6a1.5 1.5 0 0 1-1.5 1.5H9l-3.5 3v-3H5.5A1.5 1.5 0 0 1 4 11.5v-6Z" />
      <path d="M7.5 8h5" />
    </svg>
  );
}

/**
 * Sticky section switcher for an exam page. Tabs behave like buttons on top of the
 * page and switch the panel below in place. The active tab is mirrored in the URL hash
 * so links like #notes open the right panel, and arrow keys move between tabs.
 */
export function ExamTabs({
  tabs,
  label,
  after,
}: {
  tabs: ExamTabItem[];
  label: string;
  /** Content below the panels that keeps the sticky tab bar pinned for the rest of the page. */
  after?: ReactNode;
}) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const sectionRef = useRef<HTMLDivElement>(null);

  const tabIds = tabs.map((tab) => tab.id).join(",");

  useEffect(() => {
    const valid = new Set(tabIds.split(",").filter(Boolean));

    function scrollToSection(behavior: ScrollBehavior) {
      const section = sectionRef.current;
      if (!section) return;
      section.scrollIntoView({ behavior, block: "start" });
    }

    function readHash(initial: boolean) {
      const id = window.location.hash.replace(/^#/, "");
      if (!valid.has(id)) return;
      setActive(id);
      window.requestAnimationFrame(() => {
        window.setTimeout(() => scrollToSection(initial ? "auto" : "smooth"), 30);
      });
    }

    readHash(true);
    function onHashChange() {
      readHash(false);
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [tabIds]);

  function select(id: string) {
    if (id === active) {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setActive(id);
    const url = new URL(window.location.href);
    url.hash = id;
    window.history.replaceState(null, "", url);
    window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const next = tabs[nextIndex];
    select(next.id);
    window.requestAnimationFrame(() => {
      document.getElementById(`tab-${next.id}`)?.focus();
    });
  }

  return (
    <div
      ref={sectionRef}
      className="scroll-mt-[calc(var(--site-header-offset,4.1rem)+0.75rem)]"
    >
      <div className="sticky top-[var(--site-header-offset,4.1rem)] z-30 rounded-xl border border-line bg-page/95 p-1.5 shadow-[var(--shadow-card)] backdrop-blur before:absolute before:-inset-1 before:-z-10 before:rounded-lg before:bg-page before:content-[''] supports-[backdrop-filter]:bg-page/85">
        <div
          role="tablist"
          aria-label={label}
          className="no-scrollbar flex items-center gap-1 overflow-x-auto"
        >
          {tabs.map((tab, index) => {
            const isActive = tab.id === active;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => select(tab.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1 focus-visible:ring-offset-page",
                  isActive
                    ? "border-brand-800 bg-brand-800 text-white shadow-sm"
                    : "border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink",
                )}
              >
                {tab.icon ? <TabIcon name={tab.icon} /> : null}
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
                      isActive ? "bg-white/15 text-white" : "bg-surface-muted text-ink-muted",
                    )}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          hidden={tab.id !== active}
          tabIndex={0}
          className="exam-panel mt-5 focus-visible:outline-none"
        >
          {tab.panel}
        </div>
      ))}

      {after}
    </div>
  );
}
