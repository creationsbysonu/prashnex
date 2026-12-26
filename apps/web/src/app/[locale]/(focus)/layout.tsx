import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Practice session | Prashnex" },
  robots: { index: false, follow: false },
};

export default function FocusLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="min-h-dvh">
      {children}
    </main>
  );
}
