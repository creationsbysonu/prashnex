import Link from "next/link";
import { Button } from "@prashnex/ui";

export default function NotFound() {
  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 text-5xl tracking-[-0.05em] text-ink">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">
        The page you were looking for does not exist or has moved.
      </p>
      <div className="mt-6">
        <Link href="/en">
          <Button>Go to Prashnex</Button>
        </Link>
      </div>
    </div>
  );
}
