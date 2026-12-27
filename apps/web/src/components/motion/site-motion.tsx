"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Progressive GSAP motion. The library loads only after first paint, only when the page
 * has motion targets, and never runs for visitors who prefer reduced motion.
 */
export function SiteMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    let context: { revert: () => void } | undefined;
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const fallbackTimers: number[] = [];

    async function run() {
      const heroElements = Array.from(document.querySelectorAll<HTMLElement>("[data-hero]"));
      const revealElements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
      const driftElements = Array.from(
        document.querySelectorAll<HTMLElement>('[data-motion="drift"]'),
      );
      if (!heroElements.length && !revealElements.length && !driftElements.length) return;

      const { gsap } = await import("gsap");
      if (cancelled) return;

      context = gsap.context(() => {
        if (heroElements.length) {
          gsap.fromTo(
            heroElements,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              stagger: 0.07,
              ease: "power2.out",
              clearProps: "transform,opacity",
            },
          );
          fallbackTimers.push(
            window.setTimeout(() => {
              if (cancelled) return;
              gsap.killTweensOf(heroElements);
              gsap.set(heroElements, { clearProps: "transform,opacity" });
            }, 1800),
          );
        }

        if (revealElements.length) {
          observer = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const element = entry.target as HTMLElement;
                gsap.fromTo(
                  element,
                  { y: 18, opacity: 0 },
                  {
                    y: 0,
                    opacity: 1,
                    duration: 0.55,
                    ease: "power2.out",
                    clearProps: "transform,opacity",
                  },
                );
                fallbackTimers.push(
                  window.setTimeout(() => {
                    if (cancelled || !element.isConnected) return;
                    gsap.killTweensOf(element);
                    gsap.set(element, { clearProps: "transform,opacity" });
                  }, 1000),
                );
                observer?.unobserve(element);
              }
            },
            { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
          );
          revealElements.forEach((element) => observer?.observe(element));
        }

        driftElements.forEach((element, index) => {
          gsap.to(element, {
            y: index % 2 === 0 ? -5 : 5,
            duration: 3.2 + index * 0.35,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });
        });
      });
    }

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => void run(), { timeout: 1500 });
    } else {
      timeoutId = window.setTimeout(() => void run(), 350);
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      fallbackTimers.forEach((timer) => window.clearTimeout(timer));
      observer?.disconnect();
      context?.revert();
    };
  }, [pathname]);

  return null;
}
