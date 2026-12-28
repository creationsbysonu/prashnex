const COLUMNS = 22;
const ROWS = 14;
const WAVE_MS = 520;
const GUARD_MS = 8000;
const LEAVE_MS = 200;

let overlay: HTMLDivElement | null = null;
let guardTimer: number | undefined;
let leaveTimer: number | undefined;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function buildOverlay(origin?: { x: number; y: number }): HTMLDivElement {
  const vw = window.innerWidth || 1;
  const vh = window.innerHeight || 1;
  const ox = Math.min(Math.max(origin?.x ?? vw / 2, 0), vw);
  const oy = Math.min(Math.max(origin?.y ?? vh / 2, 0), vh);
  const maxDistance = Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy)) || 1;

  const root = document.createElement("div");
  root.className = "route-ripple";
  root.setAttribute("aria-hidden", "true");

  const grid = document.createElement("div");
  grid.className = "route-ripple-grid";

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLUMNS; col += 1) {
      const cx = ((col + 0.5) / COLUMNS) * vw;
      const cy = ((row + 0.5) / ROWS) * vh;
      const distance = Math.hypot(cx - ox, cy - oy);
      const dot = document.createElement("i");
      dot.style.setProperty("--px-route-delay", `${Math.round((distance / maxDistance) * WAVE_MS)}ms`);
      grid.appendChild(dot);
    }
  }

  root.appendChild(grid);
  return root;
}

/** Cover the screen with a grid of dots rippling out from the click point. */
export function showRouteRipple(origin?: { x: number; y: number }) {
  if (typeof document === "undefined" || prefersReducedMotion()) return;
  window.clearTimeout(guardTimer);
  window.clearTimeout(leaveTimer);
  if (overlay) {
    overlay.remove();
    overlay = null;
  }
  overlay = buildOverlay(origin);
  document.body.appendChild(overlay);
  guardTimer = window.setTimeout(() => hideRouteRipple(), GUARD_MS);
}

/** Fade the overlay away when the next screen is ready. */
export function hideRouteRipple(immediate = false) {
  if (typeof document === "undefined") return;
  window.clearTimeout(guardTimer);
  if (!overlay) return;
  if (immediate || prefersReducedMotion()) {
    overlay.remove();
    overlay = null;
    return;
  }
  const current = overlay;
  overlay = null;
  current.classList.add("route-ripple--leaving");
  leaveTimer = window.setTimeout(() => current.remove(), LEAVE_MS);
}
