import type { CSSProperties } from "react";
import { cn } from "@prashnex/ui";

const COLUMNS = 13;
const ROWS = 7;

/**
 * Grid-ripple page loader shown while a route renders. Dots wake in a ring that spreads
 * from the centre, so it reads as a ripple without a spinner, text or an animation library.
 */
export function PageLoader({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn("flex min-h-[55vh] w-full items-center justify-center px-6 py-16", className)}
      role="status"
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="px-grid-loader">
        {Array.from({ length: COLUMNS * ROWS }).map((_, index) => {
          const col = index % COLUMNS;
          const row = Math.floor(index / COLUMNS);
          const dx = (col - (COLUMNS - 1) / 2) / 1.6;
          const dy = row - (ROWS - 1) / 2;
          const distance = Math.hypot(dx, dy);
          return (
            <i
              key={index}
              style={{ "--px-dist": distance.toFixed(2) } as CSSProperties}
            />
          );
        })}
      </span>
    </div>
  );
}
