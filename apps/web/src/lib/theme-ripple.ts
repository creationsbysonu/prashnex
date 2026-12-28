export type RipplePalette = "cream" | "beige" | "blue" | "opal" | "red";

interface RippleColors {
  pageLight: string;
  pageDark: string;
  accentLight: string;
  accentDark: string;
}

const RIPPLE_COLORS: Record<RipplePalette, RippleColors> = {
  cream: {
    pageLight: "#f4f1e8",
    pageDark: "#111713",
    accentLight: "#416453",
    accentDark: "#9eb8a8",
  },
  beige: {
    pageLight: "#eee4cf",
    pageDark: "#13100b",
    accentLight: "#815c39",
    accentDark: "#ceb085",
  },
  blue: {
    pageLight: "#edf2f7",
    pageDark: "#0f1720",
    accentLight: "#2f608f",
    accentDark: "#94b7dc",
  },
  opal: {
    pageLight: "#eff5f3",
    pageDark: "#0f1817",
    accentLight: "#2c746e",
    accentDark: "#86c8be",
  },
  red: {
    pageLight: "#f8f2ee",
    pageDark: "#181110",
    accentLight: "#9a3f36",
    accentDark: "#e09f95",
  },
};

const APPLY_AT_MS = 480;
const CLEANUP_AT_MS = 1120;

interface ActiveRipple {
  cleanup: () => void;
  applyOnce: () => void;
  readonly applied: boolean;
}

let activeRipple: ActiveRipple | null = null;

export function readActivePalette(): RipplePalette {
  if (typeof document === "undefined") return "cream";
  const current = document.documentElement.dataset.palette;
  return current === "beige" || current === "blue" || current === "opal" || current === "red"
    ? current
    : "cream";
}

export function originFromElement(element: Element | null): { x: number; y: number } {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  if (!element) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const rect = element.getBoundingClientRect();
  return {
    x: Math.round(rect.left + rect.width / 2),
    y: Math.round(rect.top + rect.height / 2),
  };
}

/**
 * Theme change with a pebble-in-pond ripple. Concentric rings spread from the clicked control
 * while a circle in the target page colour covers the screen. The theme applies under the cover,
 * then the cover fades away to reveal it. Reduced-motion visitors get the change immediately.
 */
export function runThemeRipple({
  palette,
  dark,
  origin,
  apply,
}: {
  palette: RipplePalette;
  dark: boolean;
  origin?: { x: number; y: number };
  apply: () => void;
}) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    apply();
    return;
  }

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    if (activeRipple) {
      const previous = activeRipple;
      activeRipple = null;
      previous.applyOnce();
      previous.cleanup();
    }
    apply();
    return;
  }

  if (activeRipple) {
    const previous = activeRipple;
    activeRipple = null;
    previous.applyOnce();
    previous.cleanup();
  }

  const colors = RIPPLE_COLORS[palette] ?? RIPPLE_COLORS.cream;
  const x = Math.round(origin?.x ?? window.innerWidth / 2);
  const y = Math.round(origin?.y ?? window.innerHeight / 2);

  const overlay = document.createElement("div");
  overlay.className = "theme-ripple";
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.setProperty("--px-ripple-x", `${x}px`);
  overlay.style.setProperty("--px-ripple-y", `${y}px`);
  overlay.style.setProperty("--px-ripple-page", dark ? colors.pageDark : colors.pageLight);
  overlay.style.setProperty("--px-ripple-accent", dark ? colors.accentDark : colors.accentLight);

  const fill = document.createElement("div");
  fill.className = "theme-ripple-fill";
  overlay.appendChild(fill);
  for (let index = 1; index <= 3; index += 1) {
    const ring = document.createElement("span");
    ring.className = `theme-ripple-ring theme-ripple-ring-${index}`;
    overlay.appendChild(ring);
  }
  document.body.appendChild(overlay);

  let applied = false;
  let applyTimer = 0;
  let cleanupTimer = 0;

  const applyOnce = () => {
    if (applied) return;
    applied = true;
    apply();
  };

  const cleanup = () => {
    window.clearTimeout(applyTimer);
    window.clearTimeout(cleanupTimer);
    overlay.remove();
    if (activeRipple === ripple) activeRipple = null;
  };

  const ripple: ActiveRipple = {
    cleanup,
    applyOnce,
    get applied() {
      return applied;
    },
  };
  activeRipple = ripple;

  applyTimer = window.setTimeout(applyOnce, APPLY_AT_MS);
  cleanupTimer = window.setTimeout(cleanup, CLEANUP_AT_MS);
}
