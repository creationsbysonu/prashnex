import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, homeBreadcrumb, pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: "/security",
    title: locale === "ne" ? "सुरक्षा र खाता जोगाउने उपाय | Prashnex" : "Security at Prashnex | Safe Exam Prep",
    description:
      locale === "ne"
        ? "प्रश्नेक्सले खाता, सत्र र अध्ययन डाटा कसरी जोगाउँछ। सत्र समयसीमा, कुकी सुरक्षा, CSRF नियन्त्रण र अडिट लगबारे सरल भाषामा पढ्नुहोस्।"
        : "How Prashnex protects accounts, sessions and learner data: expiring sessions, secure cookies, CSRF protection, PKCE Google sign-in and audit logs.",
  });
}

const copy = {
  en: {
    eyebrow: "Security",
    title: "Security, in plain words.",
    intro:
      "Prashnex handles study accounts and personal notes. These are the protections we run today, and what they mean for you.",
    sections: [
      {
        title: "Sessions expire on their own",
        body: "You stay signed in while you study. A session ends after 12 hours without activity and always ends after 30 days. Expired or revoked sessions stop working at once.",
      },
      {
        title: "Session tokens stay out of reach",
        body: "Your browser gets a random session token in a cookie that page scripts cannot read. The server stores only a hash of the token. A database copy cannot be used to sign in.",
      },
      {
        title: "Cross-site requests are blocked",
        body: "State-changing requests need a per-session security token plus an allowed origin. Another site cannot make your browser change data or sign out silently.",
      },
      {
        title: "Google sign-in with PKCE",
        body: "Sign-in uses Google OpenID Connect with PKCE, state and nonce checks. A one-time sign-in transaction expires after 10 minutes.",
      },
      {
        title: "Limits and audit trails",
        body: "Sensitive actions have rate limits. Sign-in, sign-out and session revocations are recorded in an audit log. We store hashed IP addresses, not raw IP addresses.",
      },
      {
        title: "Browser and app hardening",
        body: "We send strict security headers, keep admin permissions separate from learner permissions, and never cache signed-in pages for offline use on shared devices.",
      },
    ],
    reportTitle: "Found a problem?",
    reportBody:
      "Tell us by email with the page and steps. Please do not test against other learners' data or run denial-of-service traffic.",
    linkLabel: "Report a security issue",
    updated: "Last reviewed: December 2026",
  },
  ne: {
    eyebrow: "सुरक्षा",
    title: "सुरक्षा, सरल शब्दमा।",
    intro:
      "प्रश्नेक्सले अध्ययन खाता र व्यक्तिगत नोटहरू राख्छ। आज हामीले लागू गरेका सुरक्षा कदम र तिनको अर्थ यहाँ छ।",
    sections: [
      {
        title: "सत्र आफैँ समाप्त हुन्छ",
        body: "अध्ययन गर्दा तपाईं साइन इन रहनुहुन्छ। १२ घण्टा कुनै गतिविधि नभएपछि र बढीमा ३० दिनपछि सत्र स्वतः समाप्त हुन्छ। समाप्त वा रद्द गरिएको सत्र तुरुन्तै काम गर्दैन।",
      },
      {
        title: "सत्र टोकन सुरक्षित रहन्छ",
        body: "ब्राउजरले पेज स्क्रिप्टले पढ्न नसक्ने कुकीमा अनियमित सत्र टोकन पाउँछ। सर्भरले टोकनको ह्यास मात्र राख्छ। डाटाबेसको प्रतिलिपिले साइन इन गर्न सक्दैन।",
      },
      {
        title: "अन्य साइटका अनुरोध रोकिन्छन्",
        body: "डाटा परिवर्तन गर्ने अनुरोधमा प्रति-सत्र सुरक्षा टोकन र अनुमति प्राप्त स्रोत चाहिन्छ। अन्य साइटले तपाईंको ब्राउजरबाट डाटा बदल्न वा चुपचाप साइन आउट गर्न सक्दैन।",
      },
      {
        title: "PKCE सहित गुगल साइन इन",
        body: "साइन इनमा गुगल ओपनआईडी कनेक्ट, PKCE, स्टेट र नोन्स जाँच प्रयोग हुन्छ। एक पटकको साइन इन प्रक्रिया १० मिनेटमा समाप्त हुन्छ।",
      },
      {
        title: "सीमा र अडिट लग",
        body: "संवेदनशील कार्यमा दर सीमा छ। साइन इन, साइन आउट र सत्र रद्द अडिट लगमा लेखिन्छ। हामी IP ठेगानाको ह्यास मात्र राख्छौं, सिधा IP राख्दैनौं।",
      },
      {
        title: "ब्राउजर र एप सुरक्षा",
        body: "कडा सुरक्षा हेडर पठाइन्छ, एडमिन र विद्यार्थी अनुमति छुट्टै रहन्छ, र साझा यन्त्रमा साइन इन भएका पेज अफलाइन सेभ गरिँदैन।",
      },
    ],
    reportTitle: "समस्या भेट्नुभयो?",
    reportBody:
      "पेज र चरणहरू लेखेर इमेल गर्नुहोस्। अन्य विद्यार्थीको डाटामा परीक्षण नगर्नुहोस् र धेरै अनुरोध नपठाउनुहोस्।",
    linkLabel: "सुरक्षा समस्या रिपोर्ट गर्नुहोस्",
    updated: "अन्तिम समीक्षा: डिसेम्बर २०२६",
  },
} as const;

export default async function SecurityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const text = copy[locale];

  return (
    <div className="page-container py-14 sm:py-20">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: text.eyebrow, path: "/security" },
        ])}
      />
      <p className="eyebrow">{text.eyebrow}</p>
      <h1 className="mt-3 max-w-2xl text-4xl leading-[1.05] tracking-[-0.03em] text-ink sm:text-5xl">
        {text.title}
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-ink-muted">{text.intro}</p>

      <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2">
        {text.sections.map((section) => (
          <section key={section.title} className="bg-surface p-6 sm:p-7">
            <h2 className="font-display text-xl tracking-[-0.015em] text-ink">{section.title}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{section.body}</p>
          </section>
        ))}
      </div>

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">{text.reportTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">{text.reportBody}</p>
        <a
          href={`mailto:${dict.support.email}?subject=Security%20report`}
          className="mt-4 inline-flex text-sm font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
        >
          {text.linkLabel} · {dict.support.email}
        </a>
        <p className="mt-8 text-xs text-ink-muted">{text.updated}</p>
      </section>
    </div>
  );
}
