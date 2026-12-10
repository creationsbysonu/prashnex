/**
 * The landing journey's walking trail: a pair of alternating footprints left down the route with a
 * wider print every few steps. Footprints carry `data-footprint` and stay visible in the markup, so
 * the trail reads complete without JavaScript; the motion runtime only stamps them in on scroll.
 *
 * The faint path in the same wrapper is the scroll trigger (`data-draw-track data-draw-static`) and
 * is invisible — the prints, not a rule, carry the trail.
 */
const PRINTS = Array.from({ length: 16 }, (_, index) => {
  const right = index % 2 === 1;
  return {
    id: index,
    top: 5 + index * 5.85,
    // Feet land either side of the route, so the trail reads as a gait rather than a bead chain.
    left: right ? 20 : -12,
    tilt: (right ? 12 : -14) + (index % 4 === 0 ? 3 : -1),
    scale: index % 5 === 0 ? 1.05 : 0.94,
  };
});

export function FootstepTrail() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-6 left-0 h-[calc(100%+3rem)] w-8 lg:left-1/2 lg:-translate-x-1/2"
    >
      <svg
        viewBox="0 0 32 1000"
        preserveAspectRatio="none"
        fill="none"
        className="absolute inset-0 h-full w-full opacity-0"
      >
        <path
          d="M16 6C26 96 6 196 16 296S26 396 16 496 6 696 16 796L16 996"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          data-draw-track
          data-draw-static
        />
      </svg>

      {PRINTS.map((print) => (
        <span
          key={print.id}
          data-footprint
          className="absolute text-brand-800/70 dark:text-brand-200/55"
          style={{
            top: `${print.top}%`,
            left: `${print.left}px`,
            transform: `rotate(${print.tilt}deg) scale(${print.scale})`,
          }}
        >
          <svg width="26" height="37" viewBox="0 0 24 34" fill="currentColor">
            {/* sole outline: broad across the ball of the foot, pinched at the arch, rounded heel */}
            <path
              fillRule="evenodd"
              d="M12 1c5.4 0 9 3 9 7.6 0 3-.9 5.4-2.5 8.2-.9 1.8-1.5 3.3-1.5 5.2V27c0 3.7-2 6-5 6s-5-2.3-5-6v-5c0-1.9-.6-3.4-1.5-5.2C3.9 14 3 11.6 3 8.6 3 4 6.6 1 12 1Zm-3.2 6.4h6.4v2.1H8.8V7.4Zm0 4.8h6.4v2.1H8.8v-2.1Zm.8 4.8h4.8v2.1H9.6v-2.1Z"
            />
          </svg>
        </span>
      ))}
    </div>
  );
}
