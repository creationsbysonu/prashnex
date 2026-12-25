"use client";

import { useEffect, useRef } from "react";
import { cn } from "@prashnex/ui";

interface AnimatedNumberProps {
  value: number;
  locale?: string;
  decimals?: number;
  suffix?: string;
  className?: string;
}

/** Small requestAnimationFrame counter. No animation library. */
export function AnimatedNumber({
  value,
  locale = "en",
  decimals = 0,
  suffix = "",
  className,
}: AnimatedNumberProps) {
  const numberRef = useRef<HTMLSpanElement>(null);

  const format = (input: number) =>
    `${new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(input)}${suffix}`;

  useEffect(() => {
    const element = numberRef.current;
    if (!element) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.textContent = format(value);
      return;
    }

    const duration = 900;
    const startedAt = performance.now();
    let frame = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element!.textContent = format(value * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }

    element.textContent = format(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, decimals, locale, suffix]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span ref={numberRef} aria-hidden="true">
        {format(value)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
