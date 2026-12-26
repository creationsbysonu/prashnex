"use client";

import { useEffect } from "react";
import {
  isThemePreference,
  readThemePreference,
  resolveThemeDark,
  THEME_EVENT,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/lib/theme";

export function ThemeSync() {
  useEffect(() => {
    let current = readThemePreference();
    const root = document.documentElement;

    function apply() {
      root.classList.toggle("dark", resolveThemeDark(current));
    }

    apply();

    function onThemeChange(event: Event) {
      const next = (event as CustomEvent<ThemePreference>).detail;
      if (!isThemePreference(next)) return;
      current = next;
      apply();
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== THEME_STORAGE_KEY) return;
      current = readThemePreference();
      apply();
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function onMediaChange() {
      if (current !== "system") return;
      apply();
    }

    window.addEventListener(THEME_EVENT, onThemeChange);
    window.addEventListener("storage", onStorage);
    media.addEventListener("change", onMediaChange);
    return () => {
      window.removeEventListener(THEME_EVENT, onThemeChange);
      window.removeEventListener("storage", onStorage);
      media.removeEventListener("change", onMediaChange);
    };
  }, []);

  return null;
}
