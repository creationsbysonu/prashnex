/**
 * The landing journey's walking route: a winding road drawn down the section with alternating
 * footprints stamped along it and a marker that walks the road as you scroll.
 *
 * Everything is visible in the markup, so the route reads complete without JavaScript. The motion
 * runtime only stamps the prints in walking order and moves the marker with the scroll position.
 * The SVG path is the scroll trigger (`data-draw-track data-draw-static`) and is never dash-drawn:
 * the road surface and its markings are static, the footprints carry the progress.
 */
const PRINTS = Array.from({ length: 18 }, (_, index) => {
  const right = index % 2 === 1;
  return {
    id: index,
    top: 3 + index * 5.4,
    // Feet land either side of the centre line, so the route reads as a gait, not a bead chain.
    left: right ? "54%" : "18%",
    tilt: (right ? 8 : -10) + (index % 4 === 0 ? 2 : -1),
    scale: index % 6 === 0 ? 1.08 : 0.96,
    tone: index % 6 === 0 ? "text-brand-900/70 dark:text-brand-100/70" : "text-brand-800/60 dark:text-brand-200/50",
  };
});

// Road markers: short ticks across the surface, like distance markings on a trail.
const MARKERS = Array.from({ length: 9 }, (_, index) => 4 + index * 11.5);

const ROAD = "M32 6C42 96 22 196 32 296S42 396 32 496 22 696 32 796L32 996";

export function FootstepTrail() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-8 -left-2 h-[calc(100%+4rem)] w-14 sm:left-0 sm:w-16 lg:left-1/2 lg:w-20 lg:-translate-x-1/2"
    >
      <svg
        viewBox="0 0 64 1000"
        preserveAspectRatio="none"
        fill="none"
        className="absolute inset-0 h-full w-full"
      >
        {/* Soft shoulder, then the road surface: a wide stroke keeps its width at any height. */}
        <path
          d={ROAD}
          stroke="var(--color-accent-700)"
          strokeOpacity="0.1"
          strokeWidth="52"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={ROAD}
          stroke="var(--color-page)"
          strokeOpacity="0.75"
          strokeWidth="40"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={ROAD}
          stroke="var(--color-accent-700)"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          strokeDasharray="1 9"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          data-draw-track
          data-draw-static
        />
        {/* Edge stitching, drawn as two dashed rails either side of the centre line. */}
        <path
          d={ROAD}
          stroke="var(--color-line)"
          strokeOpacity="0.5"
          strokeWidth="1"
          strokeDasharray="4 7"
          vectorEffect="non-scaling-stroke"
          transform="translate(-13 0)"
        />
        <path
          d={ROAD}
          stroke="var(--color-line)"
          strokeOpacity="0.5"
          strokeWidth="1"
          strokeDasharray="4 7"
          vectorEffect="non-scaling-stroke"
          transform="translate(13 0)"
        />
        {MARKERS.map((top) => (
          <line
            key={top}
            x1="26"
            x2="38"
            y1={top * 10}
            y2={top * 10}
            stroke="var(--color-accent-700)"
            strokeOpacity="0.16"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>

      {PRINTS.map((print) => (
        <span
          key={print.id}
          data-footprint
          className={`absolute ${print.tone}`}
          style={{
            top: `${print.top}%`,
            left: print.left,
            transform: `rotate(${print.tilt}deg) scale(${print.scale})`,
          }}
        >
          {/* bare footprint: five toes over a broad forefoot and a rounded heel */}
          <svg width="24" height="35" viewBox="0 0 24 35" fill="currentColor">
            <circle cx="5.1" cy="7.4" r="2.2" />
            <circle cx="9.2" cy="4.9" r="2" />
            <circle cx="13.4" cy="4.4" r="1.9" />
            <circle cx="17.2" cy="5.6" r="1.7" />
            <circle cx="20.1" cy="8.2" r="1.45" />
            <ellipse cx="12" cy="15.4" rx="7.3" ry="7.9" />
            <ellipse cx="12" cy="28.4" rx="5.2" ry="5.9" />
          </svg>
        </span>
      ))}

      {/* The walker's marker travels the road with the scroll position. */}
      <span
        data-trail-marker
        className="absolute left-[76%] top-0 w-fit -translate-x-1/2 text-brand-700 dark:text-brand-200"
      >
        <svg width="24" height="32" viewBox="0 0 30 38" fill="none" aria-hidden="true">
          <path d="M15 1v20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M15 2h11l-3.2 4.6L26 11H15V2Z" fill="currentColor" fillOpacity="0.85" />
          <circle cx="15" cy="27" r="6.5" fill="var(--color-page)" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="15" cy="27" r="2.4" fill="currentColor" />
          <circle cx="15" cy="27" r="10" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
        </svg>
      </span>
    </div>
  );
}
