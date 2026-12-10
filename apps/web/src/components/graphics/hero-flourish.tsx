/**
 * Hand-drawn double underline for the landing headline. The strokes carry `data-draw` so the shared
 * motion runtime can ink them in with scroll position; without JS (or with reduced motion) the paths
 * simply render complete, because the dash state is only applied on the client.
 */
export function HeroFlourish() {
  return (
    <svg
      viewBox="0 0 420 26"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="mx-auto mt-5 h-auto w-full max-w-md text-brand-700/45 dark:text-brand-300/40"
    >
      <path
        d="M4 12.5C63 4.5 128 17.5 194 10.5S331 3.5 416 10"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        data-draw
      />
      <path
        d="M62 21.5C148 17 254 20.5 358 17.5"
        stroke="currentColor"
        strokeOpacity="0.6"
        strokeWidth="1.3"
        strokeLinecap="round"
        data-draw
      />
    </svg>
  );
}
