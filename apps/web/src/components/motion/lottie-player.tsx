"use client";

import { useEffect, useRef } from "react";
import { cn } from "@prashnex/ui";

interface LottiePlayerProps {
  src: string;
  className?: string;
}

interface LottieAnimation {
  destroy: () => void;
  addEventListener: (name: string, callback: () => void) => void;
  goToAndStop: (value: number, isFrame?: boolean) => void;
}

/**
 * Loads the small Lottie light player only when the animation is near the viewport.
 * Animations are local JSON files and stop completely when the component unmounts.
 */
export function LottiePlayer({ src, className }: LottiePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animation: LottieAnimation | null = null;
    let cancelled = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    async function load() {
      const module = await import("lottie-web/build/player/lottie_light");
      const target = containerRef.current;
      if (cancelled || !target) return;
      const lottie = module.default;
      animation = lottie.loadAnimation({
        container: target,
        renderer: "svg",
        loop: !reduceMotion,
        autoplay: !reduceMotion,
        path: src,
        rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
      }) as LottieAnimation;
      if (reduceMotion) {
        animation.addEventListener("DOMLoaded", () => animation?.goToAndStop(0, true));
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: "200px" },
    );
    observer.observe(container);

    return () => {
      cancelled = true;
      observer.disconnect();
      animation?.destroy();
    };
  }, [src]);

  return <div ref={containerRef} className={cn("pointer-events-none", className)} aria-hidden="true" />;
}
