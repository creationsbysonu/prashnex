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
    "bg-brand-700 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_12px_30px_-16px_rgb(32_55_45/0.8)] hover:bg-brand-800 active:bg-brand-900 disabled:bg-brand-300 disabled:text-white/80",
  secondary:
    "border border-line/80 bg-white/45 text-ink backdrop-blur-md hover:border-brand-300/70 hover:bg-white/70 active:bg-brand-50/60 disabled:text-ink-muted dark:bg-white/5 dark:hover:bg-white/10",
  ghost:
    "text-brand-800 hover:bg-brand-700/10 active:bg-brand-700/15 disabled:text-ink-muted dark:text-brand-200",
  danger: "bg-danger-700 text-white hover:bg-danger-500 disabled:bg-danger-500/50",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-xs gap-1.5",
  md: "h-10 px-5 text-sm gap-2",
  lg: "h-12 px-7 text-sm gap-2.5",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    fullWidth = false,
    className,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold tracking-[-0.01em] transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-page",
        "disabled:cursor-not-allowed",
        buttonVariants[variant],
        buttonSizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
});

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass-panel relative rounded-3xl", className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("border-b border-line/60 px-6 py-4", className)} {...props} />;
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-6 py-6", className)} {...props} />;
}

type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger" | "accent";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "border-line/70 bg-white/40 text-ink-muted dark:bg-white/5",
  brand:
    "border-brand-700/12 bg-brand-700/10 text-brand-800 dark:border-brand-200/15 dark:bg-brand-200/10 dark:text-brand-100",
  success:
    "border-success-700/15 bg-success-50/80 text-success-700 dark:bg-success-700/15 dark:text-success-50",
  warning:
    "border-warning-700/15 bg-warning-50/80 text-warning-700 dark:bg-warning-700/15 dark:text-warning-50",
  danger:
    "border-danger-700/15 bg-danger-50/80 text-danger-700 dark:bg-danger-700/15 dark:text-danger-50",
  accent:
    "border-accent-700/15 bg-accent-50/80 text-accent-700 dark:bg-accent-700/15 dark:text-accent-100",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide",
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
        "h-1.5 w-full overflow-hidden rounded-full bg-brand-950/10 dark:bg-white/10",
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", bar)}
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
    info: "border-brand-700/15 bg-brand-50/65 text-brand-900 dark:bg-brand-700/15 dark:text-brand-100",
    success:
      "border-success-700/20 bg-success-50/70 text-success-700 dark:bg-success-700/15 dark:text-success-50",
    warning:
      "border-warning-700/20 bg-warning-50/70 text-warning-700 dark:bg-warning-700/15 dark:text-warning-50",
    danger:
      "border-danger-700/20 bg-danger-50/70 text-danger-700 dark:bg-danger-700/15 dark:text-danger-50",
  } as const;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("rounded-2xl border p-4 backdrop-blur-md", tones[tone], className)}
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
        "h-11 w-full rounded-xl border border-line/80 bg-white/55 px-4 text-sm text-ink backdrop-blur-sm",
        "placeholder:text-ink-muted/60 focus-visible:border-brand-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30",
        "disabled:cursor-not-allowed disabled:bg-surface-muted dark:bg-white/5",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-2 block text-xs font-semibold tracking-wide text-ink-muted", className)}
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
    <div className="rounded-3xl border border-dashed border-line/80 bg-white/25 px-6 py-10 text-center dark:bg-white/5">
      <p className="font-display text-xl text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-brand-700/10 dark:bg-white/10", className)}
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
      <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 font-display text-2xl tabular-nums text-ink">{value}</dd>
      {hint ? <p className="mt-0.5 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}
