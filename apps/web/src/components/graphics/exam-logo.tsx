import { cn } from "@prashnex/ui";

/**
 * Custom exam marks for the five exam cards. Each mark is a small SVG logo on a shared tile,
 * so it stays crisp, follows the active palette, and adds no image requests or page weight.
 */
export function ExamLogo({ slug, className }: { slug: string; className?: string }) {
  const accentDot = (cx: number, cy: number, r = 2.6) => (
    <circle cx={cx} cy={cy} r={r} className="fill-accent-500" stroke="none" />
  );

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("size-12 shrink-0 text-brand-700 dark:text-brand-200", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="16"
        className="fill-brand-50 stroke-brand-200 dark:fill-brand-950 dark:stroke-brand-800"
        strokeWidth="1"
      />

      {slug === "loksewa" ? (
        <>
          <path d="M14 48h36" opacity="0.35" />
          <rect
            x="15"
            y="36"
            width="9"
            height="12"
            rx="2"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <rect
            x="27.5"
            y="27"
            width="9"
            height="21"
            rx="2"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <rect
            x="40"
            y="18"
            width="9"
            height="30"
            rx="2"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="m18 20 5-5 5 5M23 15v9" opacity="0.65" />
          {accentDot(49, 15)}
        </>
      ) : null}

      {slug === "computer-engineering" ? (
        <>
          <rect x="20" y="20" width="24" height="24" rx="5" fill="currentColor" fillOpacity="0.08" />
          <rect
            x="28"
            y="28"
            width="8"
            height="8"
            rx="2"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="M26 20v-6M38 20v-6M26 50v-6M38 50v-6M20 26h-6M20 38h-6M50 26h-6M50 38h-6" />
          {accentDot(26, 14, 2.3)}
          {accentDot(50, 38, 2.3)}
        </>
      ) : null}

      {slug === "nec-license" ? (
        <>
          <path
            d="M32 10.5 47.5 16.5v11.2c0 10.2-6.4 17.7-15.5 22.3-9.1-4.6-15.5-12.1-15.5-22.3V16.5L32 10.5Z"
            fill="currentColor"
            fillOpacity="0.08"
          />
          <circle cx="32" cy="30" r="8" />
          <path d="m28.2 30.2 2.8 2.8 5.1-6.2" />
          {accentDot(48, 14.5)}
        </>
      ) : null}

      {slug === "toefl" ? (
        <>
          <path
            d="M15 16h23a6 6 0 0 1 6 6v9a6 6 0 0 1-6 6H28l-7 6v-6h-6a6 6 0 0 1-6-6v-9a6 6 0 0 1 6-6Z"
            fill="currentColor"
            fillOpacity="0.08"
          />
          <path d="M18 24h16M18 30h10" />
          <path d="M47 25c4 3 4 9 0 12M52 21c7 5 7 15 0 20" className="stroke-accent-500" />
        </>
      ) : null}

      {slug === "gre" ? (
        <>
          <circle cx="30" cy="35" r="15.5" />
          <circle cx="30" cy="35" r="6.5" fill="currentColor" fillOpacity="0.12" />
          <path d="M30 13v3.5M30 53.5V57M8 35h3.5M48.5 35H52" opacity="0.5" />
          <path
            d="M37.5 27.5 50 15M43.5 15H50v6.5"
            className="stroke-accent-500"
            strokeWidth="2"
          />
        </>
      ) : null}

      {!["loksewa", "computer-engineering", "nec-license", "toefl", "gre"].includes(slug) ? (
        <>
          <circle cx="32" cy="32" r="17" opacity="0.35" />
          <circle cx="32" cy="32" r="8.5" />
          <path d="M32 11v6M32 47v6M11 32h6M47 32h6" opacity="0.55" />
          {accentDot(48, 16)}
        </>
      ) : null}
    </svg>
  );
}
