# Motion and illustration

Prashnex uses motion to support focus and comprehension, not to decorate every surface. The
illustration and animation layer is part of the product design system, not an optional skin.

## Principles

1. **Study first.** Animation must never delay a question, hide an answer state or compete with the
   timer. Exam runner motion is limited to a short question transition.
2. **Reduced motion is a first-class mode.** Every GSAP timeline checks
   `prefers-reduced-motion`; Lottie renders a static first or final frame. Content remains visible
   without JavaScript.
3. **Progressive enhancement.** The SVG artwork and page content render on the server. GSAP and
   lottie-web are client-only, and the Lottie renderer is dynamically imported when a player mounts.
4. **No stock-icon language.** Exam emblems and the Lottie files are bespoke vectors drawn on the
   Prashnex palette.

## Graphics

| Component | Purpose |
|---|---|
| `apps/web/src/components/graphics/exam-glyph.tsx` | Distinct line emblems for Loksewa, Computer Engineering, GRE and TOEFL, with an orbit fallback for new exams. |
| `apps/web/src/components/graphics/hero-flourish.tsx` | Hand-drawn double underline under the landing headline; ink is revealed by scroll position. |
| `apps/web/src/components/graphics/footstep-trail.tsx` | A winding road with edge stitching and distance ticks, alternating bare footprints stamped in walking order, and a waypoint flag that walks the road with the scroll position. |
| `apps/web/src/components/motion/animations/*.json` | Hand-authored Lottie files for focus, success and loading states. |

## GSAP

- `components/motion/motion-runtime.tsx` registers `ScrollTrigger` and animates `[data-hero]`
  entrance items, `[data-reveal]` sections and `[data-reveal-group]` card groups.
- SVG strokes tagged `[data-draw]` are inked in with `stroke-dashoffset`, scrubbed against their
  nearest `[data-draw-scope]`. The dash state is applied on the client only, so the strokes render
  complete without JavaScript and stay complete under `prefers-reduced-motion`.
- `[data-trail-marker]` inside a route is the walker's waypoint; it travels from the top to the bottom of
the route on the same scrubbed span as the stamps.
- `[data-scroll-x]` is a horizontal scroller: the landing page's exam band drifts sideways by the
  value in `data-scroll-x` as its section crosses the viewport. Content is duplicated for a seamless
  loop, and both edges are masked with gradients.
- A `[data-draw-track]` is the longer journey route on the landing page. One scrubbed timeline
  stamps its `[data-footprint]` elements in walking order; `[data-draw-static]` marks a route that
  is only a trigger and is never inked. A `[data-draw-node]` lights up when the stamped trail has
  passed it, so the four steps unlock in step with the footprints rather than ahead of them. Nodes
  ship marked drawn for the no-JS and reduced-motion cases.
- `components/motion/animated-number.tsx` counts up scores and readiness values. The animated value
  is `aria-hidden`; a screen-reader copy carries the final value.
- `ResultView` staggers result cards and the score. `TestRunner` performs a short, non-blocking
  question transition.
- All timelines are scoped and reverted on route change. Hover transform effects remain CSS-only.

## Lottie

`components/motion/lottie-player.tsx` is a thin wrapper around `lottie-web`:

- lazy `import("lottie-web")` so the player is not part of the initial page bundle;
- IntersectionObserver playback so off-screen animations do not consume CPU;
- reduced-motion freeze at frame 0 (looping files) or the final frame (one-shot files);
- full teardown of animation, observer and dynamically loaded module state on unmount.

`animations/trail-beacon.json` is the landing page waypoint: two offset rings ripple out, a clay dot
orbits the forest core, and the whole file loops in 2 seconds. It sits beside the journey heading and
freezes on its first frame under reduced motion.

The files were verified in Chrome's SVG renderer, not only parsed as JSON. When adding a Lottie file,
keep the JSON hand-authored and small, validate it in a browser SVG renderer, and confirm it renders
at both light and dark surface colours.

## Performance guardrails

- Animate only `transform`, `opacity` and, where needed, SVG transforms. Do not animate layout.
- Avoid scroll-jacking. No ScrollSmoother, no pinning the runner and no autoplay video.
- Keep the hero canvas under 620 viewBox units and use one Lottie player per view.
- New sections should be tagged for the shared runtime rather than creating independent scroll
  listeners.
