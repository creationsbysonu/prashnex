import { cn } from "@prashnex/ui";

export type LocalPaymentProviderId = "esewa" | "khalti" | "connectips";

export const PAYMENT_PROVIDERS: Record<
  LocalPaymentProviderId,
  { name: string; src: string; width: number; height: number }
> = {
  esewa: { name: "eSewa", src: "/payments/esewa.webp", width: 277, height: 72 },
  khalti: { name: "Khalti", src: "/payments/khalti.webp", width: 179, height: 72 },
  connectips: {
    name: "connectIPS",
    src: "/payments/connectips.webp",
    width: 126,
    height: 84,
  },
};

export const PAYMENT_PROVIDER_ORDER: LocalPaymentProviderId[] = [
  "esewa",
  "khalti",
  "connectips",
];

/** Accepted local payment logos, shown on the support summary card. */
export function PaymentLogos({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {PAYMENT_PROVIDER_ORDER.map((id) => {
        const provider = PAYMENT_PROVIDERS[id];
        return (
          <span
            key={id}
            className="inline-flex h-8 items-center justify-center rounded-md border border-line bg-white px-2"
          >
            <img
              src={provider.src}
              alt={provider.name}
              width={provider.width}
              height={provider.height}
              loading="lazy"
              decoding="async"
              className="h-full w-auto max-w-full object-contain"
            />
          </span>
        );
      })}
    </div>
  );
}
