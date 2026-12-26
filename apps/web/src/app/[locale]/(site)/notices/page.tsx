import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { apiGet } from "@/lib/api";
import type { NoticeDto } from "@/lib/types";
import { NoticeCard } from "@/components/notice-card";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, homeBreadcrumb, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: "/notices",
    title:
      locale === "ne"
        ? "परीक्षा सूचना र वेबसाइट अद्यावधिक | Prashnex"
        : "Exam Updates, New Notes & Notices | Prashnex",
    description:
      locale === "ne"
        ? "प्रश्नेक्सका नयाँ नोट्स, सुविधा, परीक्षा सूचना र वेबसाइट अद्यावधिकहरू एकै ठाउँमा हेर्नुहोस्। लोकसेवा, NEC, GRE र TOEFL तयारीका लागि उपयोगी जानकारी।"
        : "Read Prashnex notices for new study notes, exam updates, new features and announcements for Loksewa, NEC License, GRE and TOEFL preparation in Nepal.",
  });
}

export default async function NoticesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const data = await apiGet<{ notices: NoticeDto[] }>("/notices");
  const notices = data?.notices ?? [];
  const labels = dict.notices;

  return (
    <div className="page-container py-10 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.notices, path: "/notices" },
        ])}
      />
      <header className="max-w-2xl border-t border-line pt-8">
        <p className="eyebrow">{labels.eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.03] tracking-[-0.03em] text-ink sm:text-5xl">
          {labels.title}
        </h1>
        <p className="mt-4 text-sm leading-7 text-ink-muted">{labels.subtitle}</p>
      </header>

      <section className="mt-10 rounded-lg border border-line bg-surface p-5 sm:p-7">
        {notices.length === 0 ? (
          <p className="text-sm text-ink-muted">{labels.empty}</p>
        ) : (
          <div>
            {notices.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} dict={dict} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
