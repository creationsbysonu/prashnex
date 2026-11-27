"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { cn } from "@prashnex/ui";

interface AnimatedNumberProps {
  value: number;
  locale?: string;
  decimals?: number;
  suffix?: string;
  className?: string;
}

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

  useGSAP(
    () => {
      const element = numberRef.current;
      if (!element) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        element.textContent = format(value);
        return;
      }

      const counter = { amount: 0 };
      element.textContent = format(0);
      gsap.to(counter, {
        amount: value,
        duration: 1.35,
        ease: "power3.out",
        onUpdate: () => {
          element.textContent = format(counter.amount);
        },
      });
    },
    { dependencies: [value, decimals, locale, suffix] },
  );

  return (
    <span className={cn("tabular-nums", className)}>
      <span ref={numberRef} aria-hidden="true">
        {format(value)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
