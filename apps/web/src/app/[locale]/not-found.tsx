"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@prashnex/ui";

export default function NotFound() {
  const pathname = usePathname();
  const isNe = pathname?.startsWith("/ne") ?? false;
  const home = isNe ? "/ne" : "/en";

  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 text-5xl tracking-[-0.05em] text-ink">
        {isNe ? "पृष्ठ भेटिएन" : "Page not found"}
      </h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">
        {isNe
          ? "तपाईंले खोज्नुभएको पृष्ठ अस्तित्वमा छैन वा सरेको छ।"
          : "The page you were looking for does not exist or has moved."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={home}>
          <Button>{isNe ? "प्रश्नेक्समा जानुहोस्" : "Go to Prashnex"}</Button>
        </Link>
        <Link href={`${home}/exams`}>
          <Button variant="secondary">{isNe ? "परीक्षाहरू हेर्नुहोस्" : "Browse exams"}</Button>
        </Link>
      </div>
    </div>
  );
}
