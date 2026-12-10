"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function MotionRuntime() {
  const pathname = usePathname();

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const heroItems = gsap.utils.toArray<HTMLElement>("main [data-hero]");
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 26,
            autoAlpha: 0,
            duration: 0.85,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "opacity,visibility,transform",
          });
        }

        const revealItems = gsap.utils.toArray<HTMLElement>("main [data-reveal]");
        for (const item of revealItems) {
          gsap.from(item, {
            y: 30,
            autoAlpha: 0,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: item,
              start: "top 88%",
              once: true,
            },
            clearProps: "opacity,visibility,transform",
          });
        }

        // Gentle scroll parallax for decorative layers. The value is the travel distance in px.
        const parallaxItems = gsap.utils.toArray<HTMLElement>("main [data-parallax]");
        for (const item of parallaxItems) {
          const distance = Number(item.dataset.parallax ?? "40");
          if (!Number.isFinite(distance) || distance === 0) continue;
          gsap.fromTo(
            item,
            { y: -distance },
            {
              y: distance,
              ease: "none",
              scrollTrigger: {
                trigger: item.closest("section") ?? item,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.7,
              },
            },
          );
        }

        // Scroll-driven ink: hand-drawn SVG strokes draw in as their scope moves through the viewport.
        const drawPaths = gsap.utils.toArray<SVGPathElement>("main [data-draw]");
        for (const path of drawPaths) {
          const length = path.getTotalLength();
          if (!Number.isFinite(length) || length === 0) continue;
          gsap.fromTo(
            path,
            { strokeDasharray: length, strokeDashoffset: length },
            {
              strokeDashoffset: 0,
              ease: "none",
              scrollTrigger: {
                trigger: path.closest("[data-draw-scope]") ?? path,
                start: "top 85%",
                end: "bottom 50%",
                scrub: 0.6,
              },
            },
          );
        }

        const groups = gsap.utils.toArray<HTMLElement>("main [data-reveal-group]");
        for (const group of groups) {
          const items = gsap.utils.toArray<HTMLElement>("[data-reveal-item]", group);
          if (items.length === 0) continue;
          gsap.from(items, {
            y: 24,
            autoAlpha: 0,
            duration: 0.78,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: group,
              start: "top 86%",
              once: true,
            },
            clearProps: "opacity,visibility,transform",
          });
        }

        void document.fonts.ready.then(() => ScrollTrigger.refresh());
      });

      return () => media.revert();
    },
    { dependencies: [pathname] },
  );

  return null;
}
