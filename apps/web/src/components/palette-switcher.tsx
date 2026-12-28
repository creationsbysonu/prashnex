"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@prashnex/ui";
import {
  applyThemePreference,
  isThemePreference,
  readThemePreference,
  resolveThemeDark,
  systemPrefersDark,
  THEME_EVENT,
  type ThemePreference,
} from "@/lib/theme";
import { originFromElement, readActivePalette, runThemeRipple } from "@/lib/theme-ripple";

export const PALETTE_STORAGE_KEY = "px_palette";
const PALETTE_EVENT = "px:palette";

export const PALETTES = [
  { id: "cream", swatch: "#416453", backdrop: "#f4f1e8" },
  { id: "beige", swatch: "#815c39", backdrop: "#eee4cf" },
  { id: "blue", swatch: "#2f608f", backdrop: "#edf2f7" },
  { id: "opal", swatch: "#2c746e", backdrop: "#eff5f3" },
  { id: "red", swatch: "#9a3f36", backdrop: "#f8f2ee" },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];

function isPalette(value: string | null): value is PaletteId {
  return (
    value === "cream" ||
    value === "beige" ||
    value === "blue" ||
    value === "opal" ||
    value === "red"
  );
}

export interface PaletteLabels {
  label: string;
  cream: string;
  beige: string;
  blue: string;
  opal: string;
  red: string;
  creamTone: string;
  beigeTone: string;
  blueTone: string;
  opalTone: string;
  redTone: string;
  darkMode: string;
  light: string;
  dark: string;
  system: string;
  systemActive: string;
  useSystem: string;
}

function readSavedPalette(): PaletteId {
  try {
    const saved = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    return isPalette(saved) ? saved : "cream";
  } catch {
    return "cream";
  }
}

function commitPalette(next: PaletteId) {
  document.documentElement.dataset.palette = next;
  try {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, next);
  } catch {
    // Storage can be blocked in private mode. The theme still applies for this visit.
  }
  window.dispatchEvent(new CustomEvent<PaletteId>(PALETTE_EVENT, { detail: next }));
}

function applyPalette(next: PaletteId, origin?: { x: number; y: number }) {
  if (readActivePalette() === next) return;
  const dark = document.documentElement.classList.contains("dark");
  runThemeRipple({ palette: next, dark, origin, apply: () => commitPalette(next) });
}

function usePalette() {
  const [palette, setPalette] = useState<PaletteId>("cream");

  useEffect(() => {
    const initial = readSavedPalette();
    setPalette(initial);
    document.documentElement.dataset.palette = initial;

    function onPaletteChange(event: Event) {
      const next = (event as CustomEvent<PaletteId>).detail;
      if (isPalette(next)) setPalette(next);
    }
    window.addEventListener(PALETTE_EVENT, onPaletteChange);
    return () => window.removeEventListener(PALETTE_EVENT, onPaletteChange);
  }, []);

  return [palette, applyPalette] as const;
}

function useThemePreference() {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [effectiveDark, setEffectiveDark] = useState(false);

  useEffect(() => {
    function sync() {
      const stored = readThemePreference();
      setThemeState(stored);
      setEffectiveDark(resolveThemeDark(stored));
    }

    sync();

    function onThemeChange(event: Event) {
      const next = (event as CustomEvent<ThemePreference>).detail;
      if (!isThemePreference(next)) return;
      setThemeState(next);
      setEffectiveDark(resolveThemeDark(next));
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function onMediaChange() {
      if (readThemePreference() !== "system") return;
      setEffectiveDark(systemPrefersDark());
    }

    window.addEventListener(THEME_EVENT, onThemeChange);
    media.addEventListener("change", onMediaChange);
    return () => {
      window.removeEventListener(THEME_EVENT, onThemeChange);
      media.removeEventListener("change", onMediaChange);
    };
  }, []);

  function chooseTheme(next: ThemePreference, origin?: { x: number; y: number }) {
    const targetDark = resolveThemeDark(next);
    runThemeRipple({
      palette: readActivePalette(),
      dark: targetDark,
      origin,
      apply: () => {
        applyThemePreference(next);
        setThemeState(next);
        setEffectiveDark(targetDark);
      },
    });
  }

  return [theme, effectiveDark, chooseTheme] as const;
}

export function PaletteSwitcher({ labels }: { labels: PaletteLabels }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [palette, choose] = usePalette();
  const [theme, effectiveDark, chooseTheme] = useThemePreference();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toneKey = `${palette}Tone` as keyof Pick<
    PaletteLabels,
    "creamTone" | "beigeTone" | "blueTone" | "opalTone" | "redTone"
  >;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={labels.label}
        title={labels.label}
        className={cn(
          "flex size-8 items-center justify-center rounded-md border border-line bg-surface text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink",
          open && "bg-surface-muted text-ink",
        )}
      >
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path
            d="M10 2.5a7.5 7.5 0 1 0 0 15 1.6 1.6 0 0 0 0-3.2h-.9a1.45 1.45 0 0 1-1.45-1.45V11a1 1 0 0 1 1-1h3.85a2.9 2.9 0 0 0 2.9-2.9A4.6 4.6 0 0 0 10 2.5Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="6.4" cy="8" r=".9" fill="currentColor" stroke="none" />
          <circle cx="9.3" cy="5.7" r=".9" fill="currentColor" stroke="none" />
          <circle cx="13" cy="6.5" r=".9" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="9.1" r=".9" fill="currentColor" stroke="none" />
        </svg>
        <span className="sr-only">{labels[toneKey]}</span>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={labels.label}
          className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-md border border-line bg-surface p-1.5 shadow-[var(--shadow-lift)]"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {labels.label}
          </p>
          {PALETTES.map((item) => {
            const active = palette === item.id;
            const name = labels[item.id];
            const tone = labels[`${item.id}Tone`];
            return (
              <button
                key={item.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={(event) => {
                  choose(item.id, originFromElement(event.currentTarget));
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left transition-colors hover:bg-surface-muted",
                  active && "bg-surface-muted",
                )}
              >
                <span
                  aria-hidden="true"
                  className="flex size-6 shrink-0 items-center justify-center rounded-full border border-black/10"
                  style={{ backgroundColor: item.backdrop }}
                >
                  <span className="size-3 rounded-full" style={{ backgroundColor: item.swatch }} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-ink">
                    {name}
                    {active ? <span aria-hidden="true"> ✓</span> : null}
                  </span>
                  <span className="block truncate text-[10.5px] text-ink-muted">{tone}</span>
                </span>
              </button>
            );
          })}

          <div className="mt-1.5 border-t border-line/70 px-2.5 pb-1 pt-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold text-ink">{labels.darkMode}</span>
              <button
                type="button"
                role="switch"
                aria-checked={effectiveDark}
                aria-label={labels.darkMode}
                onClick={(event) =>
                  chooseTheme(
                    effectiveDark ? "light" : "dark",
                    originFromElement(event.currentTarget),
                  )
                }
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
                  effectiveDark
                    ? "border-brand-700 bg-brand-700"
                    : "border-line bg-surface-muted",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-block size-3.5 rounded-full bg-white shadow-sm transition-transform",
                    effectiveDark ? "translate-x-[1.125rem]" : "translate-x-0.5",
                  )}
                />
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-[10px] text-ink-muted">
                {theme === "system" ? labels.systemActive : theme === "dark" ? labels.dark : labels.light}
              </span>
              {theme !== "system" ? (
                <button
                  type="button"
                  onClick={(event) =>
                    chooseTheme("system", originFromElement(event.currentTarget))
                  }
                  className="text-[10px] font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-2 hover:decoration-brand-700 dark:text-brand-200"
                >
                  {labels.useSystem}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function PalettePicker({ labels }: { labels: PaletteLabels }) {
  const [palette, choose] = usePalette();

  return (
    <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={labels.label}>
      {PALETTES.map((item) => {
        const active = palette === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={(event) => choose(item.id, originFromElement(event.currentTarget))}
            className={cn(
              "flex items-center gap-2.5 rounded-md border px-3 py-2 text-left transition-colors",
              active
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-line/70 bg-surface text-ink hover:border-brand-500/50 hover:bg-surface-muted",
            )}
          >
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full border border-black/10"
              style={{ backgroundColor: item.backdrop }}
            >
              <span className="size-3 rounded-full" style={{ backgroundColor: item.swatch }} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold">
                {labels[item.id]}
                {active ? <span aria-hidden="true"> ✓</span> : null}
              </span>
              <span className={cn("block truncate text-[10.5px]", active ? "text-white/75" : "text-ink-muted")}>
                {labels[`${item.id}Tone`]}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
