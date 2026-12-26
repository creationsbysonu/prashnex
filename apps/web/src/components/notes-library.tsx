"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@prashnex/ui";
import { t } from "@/i18n";
import type { ClientStudyNote, StudyNoteCategory } from "@/lib/study-notes";

export interface NotesLibrarySection {
  slug: string;
  name: string;
  notes: ClientStudyNote[];
}

export interface NotesLibrarySubject {
  slug: string;
  name: string;
  notes?: ClientStudyNote[];
  sections: NotesLibrarySection[];
}

export interface NotesLibraryLabels {
  eyebrow: string;
  title: string;
  hint: string;
  notesCount: string;
  readNote: string;
  downloadPdf: string;
  officialSource: string;
  moreOptions: string;
  openInNewTab: string;
  copyLink: string;
  linkCopied: string;
  closeViewer: string;
  close: string;
  fullscreen: string;
  exitFullscreen: string;
  comingSoon: string;
  comingSoonNotes: string;
  moreMaterials: string;
  viewerHint: string;
  loading: string;
  categories: Record<StudyNoteCategory, string>;
}

const CATEGORY_ORDER: StudyNoteCategory[] = [
  "notes",
  "revision",
  "syllabus",
  "question-bank",
  "past-papers",
  "guide",
];

function DownloadIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 2.5v7.5M4.8 7l3.2 3.2L11.2 7M3 13h10" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.5 2.5H13.5V6.5M13.2 2.8 7 9M6.5 3.5H4a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 4 13.5h7a1.5 1.5 0 0 0 1.5-1.5V9.5" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.6 9.4a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 1 0-3.7-3.7l-1 1M9.4 6.6a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 1 0 3.7 3.7l1-1" />
    </svg>
  );
}

function ExpandIcon({ exit = false }: { exit?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {exit ? (
        <path d="M6 2.5V6H2.5M10 2.5V6h3.5M6 13.5V10H2.5M10 13.5V10h3.5" />
      ) : (
        <path d="M6 2.5H2.5V6M10 2.5h3.5V6M6 13.5H2.5V10M10 13.5h3.5V10" />
      )}
    </svg>
  );
}

export function NotesLibrary({
  subjects,
  extras,
  labels,
}: {
  subjects: NotesLibrarySubject[];
  extras: ClientStudyNote[];
  labels: NotesLibraryLabels;
}) {
  const [active, setActive] = useState<ClientStudyNote | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const totalCount = useMemo(() => {
    const slugs = new Set<string>();
    for (const subject of subjects) {
      for (const note of subject.notes ?? []) slugs.add(note.slug);
      for (const section of subject.sections) {
        for (const note of section.notes) slugs.add(note.slug);
      }
    }
    for (const note of extras) slugs.add(note.slug);
    return slugs.size;
  }, [subjects, extras]);

  const extraGroups = useMemo(
    () =>
      CATEGORY_ORDER.map((category) => ({
        category,
        notes: extras.filter((note) => note.category === category),
      })).filter((group) => group.notes.length > 0),
    [extras],
  );

  const openNote = useCallback((note: ClientStudyNote) => {
    setMenuFor(null);
    setFullscreen(false);
    setLoaded(false);
    setActive(note);
  }, []);

  const closeNote = useCallback(() => {
    setActive(null);
    setFullscreen(false);
    setLoaded(false);
  }, []);

  useEffect(() => {
    if (!active) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeNote();
    };
    window.addEventListener("keydown", onKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, closeNote]);

  const copyText = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const input = document.createElement("textarea");
        input.value = text;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const ok = document.execCommand("copy");
        input.remove();
        return ok;
      } catch {
        return false;
      }
    }
  };

  const handleCopy = async (note: ClientStudyNote) => {
    const ok = await copyText(note.href);
    if (ok) {
      setCopiedSlug(note.slug);
      window.setTimeout(() => setCopiedSlug((current) => (current === note.slug ? null : current)), 1800);
    }
  };

  const renderNoteRow = (note: ClientStudyNote) => {
    const menuOpen = menuFor === note.slug;
    return (
      <li
        key={note.slug}
        className="flex flex-col gap-2.5 border-t border-line/45 py-3.5 first:border-t-0 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
      >
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold leading-5 text-ink">
            {note.title}
            {note.category === "syllabus" ? (
              <span className="rounded-sm border border-brand-700/25 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-brand-800 dark:border-brand-200/25 dark:text-brand-200">
                {labels.officialSource}
              </span>
            ) : null}
            {note.category === "revision" ? (
              <span className="rounded-sm border border-line px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                {labels.categories.revision}
              </span>
            ) : null}
          </p>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-ink-muted">{note.description}</p>
        </div>
        <div className="relative flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => openNote(note)}
            className="inline-flex h-8 items-center rounded-md bg-[#1f2937] px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#111827] dark:bg-[#e9e7e0] dark:text-[#171717] dark:hover:bg-white"
          >
            {labels.readNote}
          </button>
          <a
            href={note.downloadHref}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line/70 px-3 text-[11.5px] font-semibold text-ink transition-colors hover:bg-white/60 dark:hover:bg-white/5"
          >
            <DownloadIcon />
            <span>{labels.downloadPdf}</span>
          </a>
          <button
            type="button"
            aria-label={`${labels.moreOptions}: ${note.title}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuFor(menuOpen ? null : note.slug)}
            className="inline-flex size-8 items-center justify-center rounded-md border border-line/70 text-base leading-none text-ink-muted transition-colors hover:bg-white/60 hover:text-ink dark:hover:bg-white/5"
          >
            ⋯
          </button>
          {menuOpen ? (
            <>
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                className="fixed inset-0 z-20 cursor-default"
                onClick={() => setMenuFor(null)}
              />
              <div
                role="menu"
                className="absolute right-0 top-full z-30 mt-1.5 w-52 overflow-hidden rounded-lg border border-line/70 bg-white py-1 text-[12px] text-ink shadow-[0_12px_30px_rgb(0_0_0/0.14)] dark:bg-[#1b1c19]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => openNote(note)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  {labels.readNote}
                </button>
                <a
                  role="menuitem"
                  href={note.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuFor(null)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  <ExternalIcon />
                  {labels.openInNewTab}
                </a>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleCopy(note)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  <LinkIcon />
                  {copiedSlug === note.slug ? labels.linkCopied : labels.copyLink}
                </button>
                <a
                  role="menuitem"
                  href={note.downloadHref}
                  onClick={() => setMenuFor(null)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  <DownloadIcon />
                  {labels.downloadPdf}
                </a>
              </div>
            </>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <div className="font-sans">
      <div className="rounded-lg border border-line bg-surface p-5 sm:p-7">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line/50 pb-5">
          <div className="max-w-2xl">
            <p className="eyebrow">{labels.eyebrow}</p>
            <h2 className="mt-2 font-display text-2xl tracking-[-0.02em] text-ink sm:text-[28px]">
              {labels.title}
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-ink-muted">{labels.hint}</p>
          </div>
          <span className="shrink-0 rounded-full border border-line/70 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
            {t(labels.notesCount, { count: totalCount })}
          </span>
        </header>

        <div className="mt-6 space-y-8">
          {subjects.map((subject) => (
            <div key={subject.slug}>
              <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                {subject.name}
              </h3>
              {subject.notes && subject.notes.length > 0 ? (
                <ul className="mt-3">{subject.notes.map(renderNoteRow)}</ul>
              ) : null}
              <div className="mt-3 space-y-5">
                {subject.sections.map((section) => (
                  <div
                    key={section.slug}
                    className="grid gap-2.5 border-t border-line/35 pt-5 first:border-t-0 first:pt-0 sm:grid-cols-[180px_1fr] sm:gap-6 lg:grid-cols-[220px_1fr]"
                  >
                    <div className="sm:pt-0.5">
                      <p className="text-[13px] font-semibold leading-5 text-ink">{section.name}</p>
                      {section.notes.length === 0 ? (
                        <span className="mt-1.5 inline-flex items-center rounded-full border border-dashed border-accent-600/40 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-accent-700 dark:text-accent-300">
                          {labels.comingSoon}
                        </span>
                      ) : null}
                    </div>
                    {section.notes.length === 0 ? (
                      <p className="text-xs leading-5 text-ink-muted">{labels.comingSoonNotes}</p>
                    ) : (
                      <ul className="min-w-0">{section.notes.map(renderNoteRow)}</ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {extraGroups.length > 0 ? (
          <div className="mt-10 border-t border-line/50 pt-6">
            <h3 className="font-display text-lg tracking-[-0.015em] text-ink">{labels.moreMaterials}</h3>
            <div className="mt-4 space-y-6">
              {extraGroups.map((group) => (
                <div key={group.category} className="grid gap-2.5 sm:grid-cols-[180px_1fr] sm:gap-6 lg:grid-cols-[220px_1fr]">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-muted sm:pt-0.5">
                    {labels.categories[group.category]}
                    {group.category === "syllabus" ? (
                      <span className="ml-2 rounded-sm border border-brand-700/25 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.1em] text-brand-800 dark:border-brand-200/25 dark:text-brand-200">
                        {labels.officialSource}
                      </span>
                    ) : null}
                  </p>
                  <ul className="min-w-0">{group.notes.map(renderNoteRow)}</ul>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {active ? (
        <div
          className="fixed inset-0 z-[100] flex items-stretch justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notes-viewer-title"
        >
          <button
            type="button"
            aria-label={labels.closeViewer}
            className="absolute inset-0 cursor-default bg-black/65"
            onClick={closeNote}
          />
          <div
            className={cn(
              "relative flex h-full w-full flex-col overflow-hidden bg-white text-ink shadow-2xl dark:bg-[#141512] dark:text-[#f1f0ea]",
              fullscreen ? "sm:h-full sm:max-w-none sm:rounded-none" : "sm:h-[92vh] sm:max-w-6xl sm:rounded-lg",
            )}
          >
            <header className="flex items-center gap-3 border-b border-line/60 px-3 py-2.5 sm:px-4 dark:border-white/10">
              <div className="min-w-0 flex-1">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  {labels.categories[active.category]}
                </p>
                <h2 id="notes-viewer-title" className="truncate text-sm font-semibold text-ink">
                  {active.title}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <a
                  href={active.downloadHref}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line/70 px-2.5 text-[11.5px] font-semibold text-ink transition-colors hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  <DownloadIcon />
                  <span className="hidden md:inline">{labels.downloadPdf}</span>
                </a>
                <a
                  href={active.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line/70 px-2.5 text-[11.5px] font-semibold text-ink transition-colors hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  <ExternalIcon />
                  <span className="hidden md:inline">{labels.openInNewTab}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(active)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line/70 px-2.5 text-[11.5px] font-semibold text-ink transition-colors hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  <LinkIcon />
                  <span className="hidden md:inline">
                    {copiedSlug === active.slug ? labels.linkCopied : labels.copyLink}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={fullscreen ? labels.exitFullscreen : labels.fullscreen}
                  title={fullscreen ? labels.exitFullscreen : labels.fullscreen}
                  onClick={() => setFullscreen((value) => !value)}
                  className="inline-flex size-8 items-center justify-center rounded-md border border-line/70 text-ink transition-colors hover:bg-[#f3f2ed] dark:hover:bg-white/5"
                >
                  <ExpandIcon exit={fullscreen} />
                </button>
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label={labels.closeViewer}
                  title={labels.close}
                  onClick={closeNote}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#1f2937] text-lg leading-none text-white transition-colors hover:bg-black dark:bg-[#e9e7e0] dark:text-[#171717]"
                >
                  ×
                </button>
              </div>
            </header>
            <div className="relative flex-1 bg-[#f7f7f4] dark:bg-[#0f100e]">
              {!loaded ? (
                <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#f7f7f4] text-center dark:bg-[#0f100e]">
                  <span className="size-5 animate-spin rounded-full border-2 border-line border-t-brand-700 dark:border-white/15 dark:border-t-brand-300" aria-hidden="true" />
                  <p className="text-xs font-medium text-ink-muted">{labels.loading}</p>
                  <p className="max-w-xs text-[11px] text-ink-muted">{labels.viewerHint}</p>
                </div>
              ) : null}
              <iframe
                key={active.slug}
                title={active.title}
                src={`${active.href}#navpanes=0&view=FitH`}
                onLoad={() => setLoaded(true)}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
