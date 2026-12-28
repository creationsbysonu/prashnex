import { cn } from "@prashnex/ui";

/**
 * Exam marks for the five exam tracks. Four tracks show their official logo on a white plate,
 * trimmed and converted to WebP so it stays readable in both palettes. Any track without an
 * image (Computer Engineering and unknown slugs) uses a matching SVG glyph on the same plate.
 */
const EXAM_LOGOS: Record<string, { src: string; width: number; height: number }> = {
  loksewa: { src: "/exams/loksewa.webp", width: 142, height: 144 },
  "nec-license": { src: "/exams/nec-license.webp", width: 725, height: 96 },
  toefl: { src: "/exams/toefl.webp", width: 417, height: 128 },
  gre: { src: "/exams/gre.webp", width: 268, height: 128 },
};

function ExamGlyph({ slug }: { slug: string }) {
  const accentDot = (cx: number, cy: number, r = 4) => (
    <circle cx={cx} cy={cy} r={r} className="fill-accent-500" stroke="none" />
  );

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-[78%] w-auto text-brand-700 dark:text-brand-600"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {slug === "computer-engineering" ? (
        <>
          <rect x="18" y="18" width="28" height="28" rx="6" fill="currentColor" fillOpacity="0.1" />
          <rect
            x="27"
            y="27"
            width="10"
            height="10"
            rx="2.5"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <path d="M25 18v-7M39 18v-7M25 53v-7M39 53v-7M18 25h-7M18 39h-7M53 25h-7M53 39h-7" />
          {accentDot(25, 11, 3.4)}
          {accentDot(53, 39, 3.4)}
        </>
      ) : (
        <>
          <circle cx="32" cy="32" r="19" opacity="0.4" />
          <circle cx="32" cy="32" r="9.5" />
          <path d="M32 9v7M32 48v7M9 32h7M48 32h7" opacity="0.6" />
          {accentDot(48, 16, 3.6)}
        </>
      )}
    </svg>
  );
}

export function ExamLogo({ slug, className }: { slug: string; className?: string }) {
  const logo = EXAM_LOGOS[slug];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg border border-line bg-white px-2 shadow-[0_1px_2px_rgba(15,23,42,0.06)]",
        className,
      )}
    >
      {logo ? (
        <img
          src={logo.src}
          alt=""
          width={logo.width}
          height={logo.height}
          decoding="async"
          className="h-full w-auto max-w-full object-contain"
        />
      ) : (
        <ExamGlyph slug={slug} />
      )}
    </span>
  );
}
