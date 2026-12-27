export type WavePalette = "cream" | "blue" | "opal" | "red";

interface WaveColors {
  pageLight: string;
  pageDark: string;
  accentLight: string;
  accentDark: string;
}

const WAVE_COLORS: Record<WavePalette, WaveColors> = {
  cream: {
    pageLight: "#f4f1e8",
    pageDark: "#111713",
    accentLight: "#416453",
    accentDark: "#9eb8a8",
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

const SVG_NS = "http://www.w3.org/2000/svg";
const APPLY_AT_MS = 470;
const CLEANUP_AT_MS = 920;

interface ActiveWave {
  cleanup: () => void;
  applyOnce: () => void;
  readonly applied: boolean;
}

let activeWave: ActiveWave | null = null;

export function readActivePalette(): WavePalette {
  if (typeof document === "undefined") return "cream";
  const current = document.documentElement.dataset.palette;
  return current === "blue" || current === "opal" || current === "red" ? current : "cream";
}

function buildLayer(layerName: "back" | "front", pathData: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 1440 900");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("class", `theme-wave-layer theme-wave-${layerName}`);
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", pathData);
  path.setAttribute("class", `theme-wave-fill theme-wave-fill-${layerName}`);
  svg.appendChild(path);
  return svg;
}

/**
 * Covers the page with a short wave in the target theme colour, applies the change while the
 * page is covered, then moves the wave away. The change waits for the effect; reduced-motion
 * visitors get the change immediately with no animation.
 */
export function runThemeWave({
  palette,
  dark,
  apply,
}: {
  palette: WavePalette;
  dark: boolean;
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
    if (activeWave) {
      const previous = activeWave;
      activeWave = null;
      previous.applyOnce();
      previous.cleanup();
    }
    apply();
    return;
  }

  if (activeWave) {
    const previous = activeWave;
    activeWave = null;
    previous.applyOnce();
    previous.cleanup();
  }

  const colors = WAVE_COLORS[palette] ?? WAVE_COLORS.cream;
  const overlay = document.createElement("div");
  overlay.className = "theme-wave";
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.setProperty("--px-wave-front", dark ? colors.pageDark : colors.pageLight);
  overlay.style.setProperty("--px-wave-back", dark ? colors.accentDark : colors.accentLight);
  overlay.append(
    buildLayer(
      "back",
      "M0,190 C230,80 430,255 730,155 C1030,55 1250,235 1440,130 L1440,900 L0,900 Z",
    ),
    buildLayer(
      "front",
      "M0,150 C240,65 440,235 730,140 C1010,50 1230,215 1440,115 L1440,900 L0,900 Z",
    ),
  );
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
    if (activeWave === wave) activeWave = null;
  };

  const wave: ActiveWave = {
    cleanup,
    applyOnce,
    get applied() {
      return applied;
    },
  };
  activeWave = wave;

  applyTimer = window.setTimeout(applyOnce, APPLY_AT_MS);
  cleanupTimer = window.setTimeout(cleanup, CLEANUP_AT_MS);
}
