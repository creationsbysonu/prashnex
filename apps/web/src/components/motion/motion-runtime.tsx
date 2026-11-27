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
