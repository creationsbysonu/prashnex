import { cn } from "@prashnex/ui";

/** Lightweight CSS-only loading ring. No animation library or extra network weight. */
export function StudyLoader({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block size-9 rounded-full border-2 border-line border-t-brand-700 motion-safe:animate-spin",
        className,
      )}
      role="status"
      aria-label="Loading"
    />
  );
}
