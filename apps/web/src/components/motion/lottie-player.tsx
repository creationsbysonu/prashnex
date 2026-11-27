"use client";

import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import { cn } from "@prashnex/ui";

interface LottiePlayerProps {
  animationData: unknown;
  className?: string;
  loop?: boolean;
  speed?: number;
  playOnView?: boolean;
  label?: string;
}

/**
 * Small lottie-web wrapper with lazy loading, viewport playback and reduced-motion support.
 * The fallback ring keeps the composition intact before the SVG renderer arrives.
 */
export function LottiePlayer({
  animationData,
  className,
  loop = true,
  speed = 1,
  playOnView = true,
  label,
}: LottiePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let animation: AnimationItem | undefined;
    let observer: IntersectionObserver | undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    void import("lottie-web").then(({ default: lottie }) => {
      if (cancelled) return;

      animation = lottie.loadAnimation({
        container,
        renderer: "svg",
        loop,
        autoplay: false,
        animationData,
        rendererSettings: {
          preserveAspectRatio: "xMidYMid meet",
          progressiveLoad: true,
        },
      });
      animation.setSpeed(speed);

      if (reducedMotion) {
        const freeze = () => {
          const frame = loop ? 0 : Math.max(0, Number(animation?.totalFrames ?? 1) - 1);
          animation?.goToAndStop(frame, true);
        };
        animation.addEventListener("DOMLoaded", freeze);
        if (animation.isLoaded) freeze();
        return;
      }

      if (!playOnView) {
        animation.play();
        return;
      }

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) animation?.play();
            else animation?.pause();
          }
        },
        { threshold: 0.15 },
      );
      observer.observe(container);
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      animation?.destroy();
    };
  }, [animationData, loop, playOnView, speed]);

  return (
    <div className={cn("relative", className)}>
      <span
        className="absolute inset-[18%] rounded-full border border-brand-700/10"
        aria-hidden="true"
      />
      <div
        ref={containerRef}
        className="size-full"
        role={label ? "img" : "presentation"}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      />
    </div>
  );
}
