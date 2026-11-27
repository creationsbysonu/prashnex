"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { cn } from "@prashnex/ui";
import { LottiePlayer } from "@/components/motion/lottie-player";
import focusOrbit from "@/components/motion/animations/focus-orbit.json";

/**
 * Editorial "study atlas": a hand-built SVG constellation of answer chips,
 * progress instruments and orbit guides, layered over a Lottie focus pulse.
 * The artwork is decorative; it is hidden from assistive technology.
 */
export function StudyAtlas({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to("[data-atlas-ring]", {
          rotate: 360,
          duration: 100,
          repeat: -1,
          ease: "none",
          svgOrigin: "310 310",
        });

        gsap.to("[data-atlas-ring-reverse]", {
          rotate: -360,
          duration: 72,
          repeat: -1,
          ease: "none",
          svgOrigin: "310 310",
        });

        gsap.from("[data-atlas-chip]", {
          autoAlpha: 0,
          duration: 0.9,
          stagger: 0.12,
          delay: 0.12,
          ease: "power3.out",
          clearProps: "opacity,visibility",
        });

        gsap.to("[data-atlas-float='one']", {
          y: -10,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        gsap.to("[data-atlas-float='two']", {
          y: 9,
          duration: 4.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 0.4,
        });
        gsap.to("[data-atlas-float='three']", {
          y: -7,
          duration: 3.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 0.8,
        });

        if (window.matchMedia("(pointer: fine)").matches) {
          const parallax = rootRef.current?.querySelector<SVGGElement>("[data-atlas-parallax]");
          if (!parallax) return;

          const moveX = gsap.quickTo(parallax, "x", { duration: 0.9, ease: "power2.out" });
          const moveY = gsap.quickTo(parallax, "y", { duration: 0.9, ease: "power2.out" });

          const onMove = (event: PointerEvent) => {
            const bounds = rootRef.current?.getBoundingClientRect();
            if (!bounds) return;
            moveX(((event.clientX - bounds.left) / bounds.width - 0.5) * 16);
            moveY(((event.clientY - bounds.top) / bounds.height - 0.5) * 14);
          };
          const onLeave = () => {
            moveX(0);
            moveY(0);
          };

          rootRef.current?.addEventListener("pointermove", onMove);
          rootRef.current?.addEventListener("pointerleave", onLeave);
          return () => {
            rootRef.current?.removeEventListener("pointermove", onMove);
            rootRef.current?.removeEventListener("pointerleave", onLeave);
          };
        }
      });

      return () => media.revert();
    },
    { scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      className={cn("relative aspect-square w-full", className)}
      aria-hidden="true"
    >
      <div className="absolute inset-[13%] opacity-75 dark:brightness-150 dark:opacity-90">
        <LottiePlayer animationData={focusOrbit} className="size-full" loop speed={0.8} />
      </div>

      <svg viewBox="0 0 620 620" className="relative size-full overflow-visible">
        <defs>
          <clipPath id="atlas-clip">
            <circle cx="310" cy="310" r="252" />
          </clipPath>
          <radialGradient id="atlas-halo" cx="50%" cy="46%" r="54%">
            <stop
              offset="0%"
              style={{ stopColor: "var(--color-brand-200)" }}
              stopOpacity="0.46"
            />
            <stop
              offset="58%"
              style={{ stopColor: "var(--color-brand-100)" }}
              stopOpacity="0.14"
            />
            <stop
              offset="100%"
              style={{ stopColor: "var(--color-page)" }}
              stopOpacity="0"
            />
          </radialGradient>
          <linearGradient id="atlas-clay" x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              style={{ stopColor: "var(--color-accent-400)" }}
              stopOpacity="0.7"
            />
            <stop
              offset="100%"
              style={{ stopColor: "var(--color-accent-400)" }}
              stopOpacity="0"
            />
          </linearGradient>
          <filter id="atlas-shadow" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow
              dx="0"
              dy="12"
              stdDeviation="12"
              floodColor="#1b241f"
              floodOpacity="0.14"
            />
          </filter>
          <pattern id="atlas-grid-pattern" width="42" height="42" patternUnits="userSpaceOnUse">
            <path d="M42 0H0V42" className="atlas-grid" fill="none" />
          </pattern>
        </defs>

        <g data-atlas-parallax>
          <circle cx="310" cy="310" r="268" fill="url(#atlas-halo)" />

          <g clipPath="url(#atlas-clip)" opacity="0.85">
            <rect
              x="40"
              y="40"
              width="540"
              height="540"
              className="atlas-grid"
              fill="url(#atlas-grid-pattern)"
            />
          </g>

          <g className="atlas-guides" fill="none">
            <g data-atlas-ring>
              <circle cx="310" cy="310" r="250" strokeDasharray="1 9" />
            </g>
            <g data-atlas-ring-reverse>
              <circle cx="310" cy="310" r="214" strokeDasharray="2 13" />
            </g>
            <circle cx="310" cy="310" r="164" opacity="0.5" />
            <path d="M65 345c42 106 146 177 268 177 91 0 172-40 222-105" stroke="url(#atlas-clay)" strokeWidth="1.4" />
            <path d="M544 255c-36-92-128-155-234-155" strokeDasharray="2 8" opacity="0.7" />
            <path d="M104 232 151 187M483 459l46-43M170 492l44-32" opacity="0.6" />
          </g>

          <g className="atlas-ticks">
            <path d="M310 46v12M310 562v12M46 310h12M562 310h12" />
            <circle cx="310" cy="60" r="3" />
            <circle cx="310" cy="560" r="3" />
            <circle cx="60" cy="310" r="3" />
            <circle cx="560" cy="310" r="3" />
          </g>

          <path
            d="M454 156c22 10 40 27 50 49M122 391c-10 25-8 52 5 75"
            className="atlas-connectors"
            fill="none"
          />

          <g data-atlas-chip transform="translate(25 92) rotate(-6 88 34)">
            <g data-atlas-float="one">
              <rect className="atlas-chip" width="178" height="68" rx="20" filter="url(#atlas-shadow)" />
              <circle cx="35" cy="34" r="17" className="atlas-brand-fill" />
              <text x="35" y="39" textAnchor="middle" className="atlas-chip-letter">
                A
              </text>
              <rect x="64" y="22" width="76" height="5" rx="2.5" className="atlas-bar-strong" />
              <rect x="64" y="35" width="54" height="4" rx="2" className="atlas-bar-muted" />
              <circle cx="151" cy="34" r="5" className="atlas-accent-fill" />
            </g>
          </g>

          <g data-atlas-chip transform="translate(414 58) rotate(4 83 37)">
            <g data-atlas-float="two">
              <rect className="atlas-chip" width="166" height="74" rx="21" filter="url(#atlas-shadow)" />
              <circle cx="35" cy="37" r="18" className="atlas-ring-stroke" fill="none" />
              <circle
                cx="35"
                cy="37"
                r="18"
                className="atlas-progress-stroke"
                fill="none"
                strokeDasharray="80 113"
                strokeLinecap="round"
                transform="rotate(-90 35 37)"
              />
              <text x="35" y="41" textAnchor="middle" className="atlas-chip-number">
                72
              </text>
              <rect x="66" y="25" width="58" height="4" rx="2" className="atlas-bar-strong" />
              <rect x="66" y="37" width="42" height="4" rx="2" className="atlas-bar-muted" />
              <rect x="66" y="49" width="31" height="4" rx="2" className="atlas-bar-muted" />
            </g>
          </g>

          <g data-atlas-chip transform="translate(8 426) rotate(-3 80 36)">
            <g data-atlas-float="three">
              <rect className="atlas-chip" width="160" height="72" rx="21" filter="url(#atlas-shadow)" />
              <text x="22" y="44" className="atlas-chip-number-large">
                12/20
              </text>
              <rect x="22" y="54" width="116" height="3" rx="1.5" className="atlas-bar-muted" />
              <rect x="22" y="54" width="72" height="3" rx="1.5" className="atlas-brand-fill" />
            </g>
          </g>

          <g data-atlas-chip transform="translate(426 420) rotate(5 84 46)">
            <g data-atlas-float="one">
              <rect className="atlas-chip" width="168" height="94" rx="22" filter="url(#atlas-shadow)" />
              <rect x="20" y="22" width="34" height="4" rx="2" className="atlas-bar-strong" />
              <rect x="59" y="22" width="18" height="4" rx="2" className="atlas-bar-muted" />
              <g transform="translate(24 52)">
                <circle cx="0" cy="0" r="12" className="atlas-option-ring" fill="none" />
                <circle cx="32" cy="0" r="12" className="atlas-option-ring" fill="none" />
                <circle cx="64" cy="0" r="12" className="atlas-brand-fill" />
                <circle cx="96" cy="0" r="12" className="atlas-option-ring" fill="none" />
                <text x="64" y="4" textAnchor="middle" className="atlas-chip-letter-small">
                  C
                </text>
              </g>
              <path d="M122 55l6 6 12-13" className="atlas-check" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>

          <g className="atlas-sparkles" fill="none">
            <path d="M556 178v12M550 184h12" />
            <path d="M78 260v9M73.5 264.5h9" />
            <path d="M282 552v10M277 557h10" />
            <circle cx="512" cy="360" r="2.5" />
            <circle cx="188" cy="84" r="2" />
          </g>
        </g>
      </svg>
    </div>
  );
}
