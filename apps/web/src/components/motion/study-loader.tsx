import { cn } from "@prashnex/ui";

/**
 * Newton's cradle loader for full-page waits (starting a test, loading a session).
 * Pure CSS: five arms on a frame, the end balls swing and trade momentum.
 */
export function StudyLoader({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span className={cn("px-cradle", className)} role="status" aria-label={label}>
      <span className="px-cradle-frame" aria-hidden="true">
        <span className="px-cradle-arm px-cradle-arm-1" />
        <span className="px-cradle-arm px-cradle-arm-2" />
        <span className="px-cradle-arm px-cradle-arm-3" />
        <span className="px-cradle-arm px-cradle-arm-4" />
        <span className="px-cradle-arm px-cradle-arm-5" />
      </span>
    </span>
  );
}

/** Three elastic dots for short inline waits. Inherits the current text colour. */
export function ElasticDots({ className, label }: { className?: string; label?: string }) {
  return (
    <span
      className={cn("px-elastic-dots", className)}
      role={label ? "status" : undefined}
      aria-label={label}
    >
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
    </span>
  );
}
