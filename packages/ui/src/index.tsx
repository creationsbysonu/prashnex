import { forwardRef } from "react";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
} from "react";

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "border border-brand-800 bg-brand-800 text-white hover:border-brand-700 hover:bg-brand-700 active:bg-brand-900 disabled:border-brand-300 disabled:bg-brand-300 disabled:text-white/80",
  secondary:
    "border border-line bg-transparent text-ink hover:border-brand-600/50 hover:bg-surface-muted disabled:text-ink-muted dark:hover:bg-white/5",
  ghost:
    "border border-transparent text-brand-800 hover:bg-brand-700/10 active:bg-brand-700/15 disabled:text-ink-muted dark:text-brand-200",
  danger: "border border-danger-700 bg-danger-700 text-white hover:border-danger-500 hover:bg-danger-500 disabled:border-danger-500/50 disabled:bg-danger-500/50",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-[13px] gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Shows a compact pill with elastic dots while the action is in flight. */
  loading?: boolean;
  /** Screen-reader text announced while loading. */
  loadingLabel?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    fullWidth = false,
    loading = false,
    loadingLabel,
    className,
    type = "button",
    disabled,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading ? "true" : undefined}
      data-variant={variant}
      className={cn(
        "px-btn inline-flex items-center justify-center rounded-md font-semibold tracking-[-0.005em] transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-page",
        "disabled:cursor-not-allowed",
        buttonVariants[variant],
        buttonSizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      <span className="px-btn-content">{children}</span>
      <span className="px-btn-loader">
        {loading && loadingLabel ? <span className="sr-only">{loadingLabel}</span> : null}
        <span className="px-btn-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </span>
    </button>
  );
});

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("relative rounded-lg border border-line bg-surface", className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("border-b border-line/70 px-5 py-4", className)} {...props} />;
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 py-5", className)} {...props} />;
}

type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger" | "accent";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "border-line bg-transparent text-ink-muted",
  brand: "border-brand-700/25 bg-brand-700/5 text-brand-800 dark:border-brand-200/20 dark:text-brand-100",
  success:
    "border-success-700/25 bg-success-50 text-success-700 dark:bg-success-700/15 dark:text-success-50",
  warning:
    "border-warning-700/25 bg-warning-50 text-warning-700 dark:bg-warning-700/15 dark:text-warning-50",
  danger:
    "border-danger-700/25 bg-danger-50 text-danger-700 dark:bg-danger-700/15 dark:text-danger-50",
  accent:
    "border-accent-700/25 bg-accent-50 text-accent-700 dark:border-accent-300/20 dark:bg-accent-700/15 dark:text-accent-100",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em]",
        badgeTones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Progress({
  value,
  label,
  className,
  tone = "brand",
}: {
  value: number;
  label: string;
  className?: string;
  tone?: "brand" | "accent" | "success";
}) {
  const safe = Math.max(0, Math.min(100, value));
  const bar =
    tone === "accent" ? "bg-accent-500" : tone === "success" ? "bg-success-500" : "bg-brand-600";
  return (
    <div
      className={cn(
        "h-1 w-full overflow-hidden rounded-sm bg-brand-950/10 dark:bg-white/10",
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label}
    >
      <div
        className={cn("h-full transition-[width] duration-500", bar)}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-brand-700/20 bg-brand-50 text-brand-900 dark:bg-brand-700/15 dark:text-brand-100",
    success:
      "border-success-700/20 bg-success-50 text-success-700 dark:bg-success-700/15 dark:text-success-50",
    warning:
      "border-warning-700/20 bg-warning-50 text-warning-700 dark:bg-warning-700/15 dark:text-warning-50",
    danger:
      "border-danger-700/20 bg-danger-50 text-danger-700 dark:bg-danger-700/15 dark:text-danger-50",
  } as const;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("rounded-md border p-4", tones[tone], className)}
    >
      <p className="text-sm font-semibold">{title}</p>
      {children ? <div className="mt-1 text-sm">{children}</div> : null}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink",
        "placeholder:text-ink-muted/60 focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-600",
        "disabled:cursor-not-allowed disabled:bg-surface-muted",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-xs font-semibold tracking-wide text-ink-muted", className)}
      {...props}
    />
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mt-1.5 text-sm text-danger-700" role="alert">
      {children}
    </p>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-line px-6 py-10 text-center">
      <p className="font-display text-xl text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-brand-700/10 dark:bg-white/10", className)}
      aria-hidden="true"
    />
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 font-display text-2xl tabular-nums text-ink">{value}</dd>
      {hint ? <p className="mt-0.5 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}
