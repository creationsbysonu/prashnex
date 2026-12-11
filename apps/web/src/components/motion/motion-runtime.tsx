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
        // A `[data-draw-track]` is a longer journey line: it draws across a full section and lights up
        // each `[data-draw-node]` as the ink reaches that node's position, so scrolling is what unlocks
        // the steps. Nodes ship marked drawn, so the journey reads complete without JS or motion.
        const drawPaths = gsap.utils.toArray<SVGPathElement>("main [data-draw]:not([data-draw-track])");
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

        const drawTracks = gsap.utils.toArray<SVGPathElement>("main [data-draw-track]");
        for (const track of drawTracks) {
          const scope = track.closest("[data-draw-scope]") ?? track;
          const nodes = gsap.utils.toArray<HTMLElement>("[data-draw-node]", scope);
          const prints = gsap.utils.toArray<HTMLElement>("[data-footprint]", scope);
          const marker = gsap.utils.toArray<HTMLElement>("[data-trail-marker]", scope)[0];

          // Each node sits at a fraction of the trigger range, and lights only once the stamped
          // trail has travelled that far, so a step is never "achieved" ahead of its footprints.
          let thresholds: number[] = [];
          const centerOf = (element: HTMLElement) => {
            const rect = element.getBoundingClientRect();
            return rect.top + window.scrollY + rect.height / 2;
          };
          const measure = (trigger: ScrollTrigger) => {
            const printCenters = prints.map(centerOf);
            const span = trigger.end - trigger.start || 1;
            thresholds = nodes.map((node) => {
              const center = centerOf(node);
              // With footprints present, a step unlocks on the print that has just passed it, so ink
              // and node stay in lockstep. Without prints, fall back to position in the trigger span.
              if (printCenters.length > 1) {
                const walked = printCenters.filter((printCenter) => printCenter < center).length;
                return gsap.utils.clamp(0, 1, walked / (printCenters.length - 1));
              }
              return gsap.utils.clamp(0, 1, (center - trigger.start) / span);
            });
          };
          const paintNodes = (progress: number) => {
            nodes.forEach((node, index) => {
              node.dataset.drawn = String(progress >= (thresholds[index] ?? 1));
            });
          };

          const journey = gsap.timeline({
            scrollTrigger: {
              trigger: scope,
              start: "top 80%",
              end: "bottom 55%",
              scrub: 0.5,
              onRefresh: (self) => {
                measure(self);
                paintNodes(self.progress);
              },
              onUpdate: (self) => paintNodes(self.progress),
            },
          });

          if (journey.scrollTrigger) {
            measure(journey.scrollTrigger);
            paintNodes(journey.scrollTrigger.progress);
          }

          // Footprints are stamped one after another down the trail, in walking order.
          if (prints.length > 0) {
            journey.from(
              prints,
              {
                autoAlpha: 0,
                y: -7,
                scale: 0.86,
                transformOrigin: "50% 60%",
                ease: "back.out(1.6)",
                duration: 1,
                stagger: 1,
              },
              0,
            );
          }

          // The walker's flag travels the full road over the same scrubbed span as the prints.
          if (marker?.parentElement) {
            const rail = marker.parentElement;
            journey.fromTo(
              marker,
              { y: 0 },
              {
                y: () => Math.max(0, rail.clientHeight - marker.offsetHeight - 4),
                ease: "none",
                duration: Math.max(prints.length, 1),
                invalidateOnRefresh: true,
              },
              0,
            );
          }

          // A static route (the trail's invisible trigger path) is never inked; plain strokes are.
          if (!track.hasAttribute("data-draw-static")) {
            const length = track.getTotalLength();
            if (Number.isFinite(length) && length > 0) {
              journey.fromTo(
                track,
                { strokeDasharray: length, strokeDashoffset: length },
                { strokeDashoffset: 0, ease: "none", duration: Math.max(prints.length, 1) },
                0,
              );
            }
          }
        }

        // Horizontal scrollers: a strip of content drifts sideways as its section passes, so long
        // bands of chips read as one continuous route instead of a wrapped grid.
        const scrollBands = gsap.utils.toArray<HTMLElement>("main [data-scroll-x]");
        for (const band of scrollBands) {
          const distance = Number(band.dataset.scrollX ?? "120");
          if (!Number.isFinite(distance) || distance === 0) continue;
          gsap.fromTo(
            band,
            { x: 0 },
            {
              x: -distance,
              ease: "none",
              scrollTrigger: {
                trigger: band.closest("section") ?? band,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.8,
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
