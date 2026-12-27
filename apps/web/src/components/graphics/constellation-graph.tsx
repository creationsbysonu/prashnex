"use client";

import { useEffect, useMemo, useRef } from "react";
import { cn } from "@prashnex/ui";

const WIDTH = 480;
const HEIGHT = 220;
const NODE_COUNT = 13;
const PADDING = 26;
const MAX_LINK = 118;

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  accent: boolean;
}

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function createNodes(): NodePoint[] {
  return Array.from({ length: NODE_COUNT }, (_, index) => {
    const random = seededRandom(9173 + index * 7919);
    random();
    return {
      x: PADDING + random() * (WIDTH - PADDING * 2),
      y: PADDING + random() * (HEIGHT - PADDING * 2),
      vx: (random() - 0.5) * 0.42,
      vy: (random() - 0.5) * 0.42,
      radius: 2.1 + random() * 2.2,
      accent: index % 5 === 2,
    };
  });
}

const INITIAL_NODES = createNodes();
const PAIRS: Array<[number, number]> = [];
for (let first = 0; first < NODE_COUNT; first += 1) {
  for (let second = first + 1; second < NODE_COUNT; second += 1) {
    PAIRS.push([first, second]);
  }
}

function linkOpacity(first: NodePoint, second: NodePoint): number {
  const distance = Math.hypot(first.x - second.x, first.y - second.y);
  if (distance >= MAX_LINK) return 0;
  return Number(((1 - distance / MAX_LINK) * 0.42).toFixed(2));
}

/** Lightweight moving constellation graph. The nodes drift and connected lines follow them. */
export function ConstellationGraph({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const lineRefs = useRef<Array<SVGLineElement | null>>([]);
  const circleRefs = useRef<Array<SVGCircleElement | null>>([]);
  const initialLinks = useMemo(
    () => PAIRS.map(([first, second]) => linkOpacity(INITIAL_NODES[first], INITIAL_NODES[second])),
    [],
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const nodes = INITIAL_NODES.map((node) => ({ ...node }));
    let frame = 0;
    let running = false;
    let lastDraw = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function draw() {
      for (let index = 0; index < nodes.length; index += 1) {
        const node = nodes[index];
        const circle = circleRefs.current[index];
        if (circle) {
          circle.setAttribute("cx", node.x.toFixed(1));
          circle.setAttribute("cy", node.y.toFixed(1));
        }
      }
      for (let index = 0; index < PAIRS.length; index += 1) {
        const [firstIndex, secondIndex] = PAIRS[index];
        const first = nodes[firstIndex];
        const second = nodes[secondIndex];
        const line = lineRefs.current[index];
        if (!line) continue;
        const opacity = linkOpacity(first, second);
        line.setAttribute("x1", first.x.toFixed(1));
        line.setAttribute("y1", first.y.toFixed(1));
        line.setAttribute("x2", second.x.toFixed(1));
        line.setAttribute("y2", second.y.toFixed(1));
        line.setAttribute("stroke-opacity", String(opacity));
      }
    }

    function step(now: number) {
      if (!running) return;
      frame = window.requestAnimationFrame(step);
      if (now - lastDraw < 33) return;
      const delta = Math.min(48, now - lastDraw) / 16.67;
      lastDraw = now;
      for (const node of nodes) {
        node.x += node.vx * delta;
        node.y += node.vy * delta;
        if (node.x <= PADDING || node.x >= WIDTH - PADDING) {
          node.x = Math.min(WIDTH - PADDING, Math.max(PADDING, node.x));
          node.vx *= -1;
        }
        if (node.y <= PADDING || node.y >= HEIGHT - PADDING) {
          node.y = Math.min(HEIGHT - PADDING, Math.max(PADDING, node.y));
          node.vy *= -1;
        }
      }
      draw();
    }

    function start() {
      if (running) return;
      running = true;
      lastDraw = performance.now();
      frame = window.requestAnimationFrame(step);
    }

    function stop() {
      running = false;
      window.cancelAnimationFrame(frame);
    }

    draw();
    if (reduceMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) start();
        else stop();
      },
      { rootMargin: "80px" },
    );
    observer.observe(svg);

    function onVisibilityChange() {
      const currentSvg = svgRef.current;
      if (document.hidden) stop();
      else if (currentSvg && currentSvg.getBoundingClientRect().bottom > 0) start();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={cn("h-full w-full", className)}
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <g className="stroke-brand-700 dark:stroke-brand-300" strokeWidth="1">
        {PAIRS.map((pair, index) => {
          const [firstIndex, secondIndex] = pair;
          const first = INITIAL_NODES[firstIndex];
          const second = INITIAL_NODES[secondIndex];
          return (
            <line
              key={`${firstIndex}-${secondIndex}`}
              ref={(element) => {
                lineRefs.current[index] = element;
              }}
              x1={first.x}
              y1={first.y}
              x2={second.x}
              y2={second.y}
              strokeOpacity={initialLinks[index]}
            />
          );
        })}
      </g>
      <g>
        {INITIAL_NODES.map((node, index) => (
          <circle
            key={index}
            ref={(element) => {
              circleRefs.current[index] = element;
            }}
            cx={node.x}
            cy={node.y}
            r={node.radius}
            className={node.accent ? "fill-accent-500" : "fill-brand-700 dark:fill-brand-300"}
          />
        ))}
      </g>
    </svg>
  );
}
