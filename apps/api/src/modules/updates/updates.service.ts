import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { nepalDayKey } from "../../common/day";
import { env } from "../../config/env";
import { PrismaService } from "../../infra/prisma.service";
import { DailyQuestionsService, type DailyQuestion } from "../daily/daily.service";

@Injectable()
export class UpdatesService {
  private readonly logger = new Logger(UpdatesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly daily: DailyQuestionsService,
  ) {}

  async subscribe(input: { email: string; examSlug: string; locale: "en" | "ne" }) {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: input.examSlug, isActive: true },
      select: { slug: true },
    });
    if (!exam) throw new BadRequestException("Choose an available exam.");
    const email = input.email.trim();
    const emailNormalized = email.toLowerCase();
    const existing = await this.prisma.updateSubscriber.findUnique({
      where: { emailNormalized },
      select: { id: true },
    });
    if (existing) {
      await this.prisma.updateSubscriber.update({
        where: { id: existing.id },
        data: { email, examSlug: input.examSlug, locale: input.locale, unsubscribedAt: null },
      });
    } else {
      await this.prisma.updateSubscriber.create({
        data: {
          email,
          emailNormalized,
          examSlug: input.examSlug,
          locale: input.locale,
          unsubscribeToken: randomUUID(),
        },
      });
    }
    return { ok: true, examSlug: input.examSlug };
  }

  async unsubscribe(id: string, token: string): Promise<boolean> {
    const subscriber = await this.prisma.updateSubscriber.findUnique({
      where: { id },
      select: { id: true, unsubscribeToken: true },
    });
    if (!subscriber || subscriber.unsubscribeToken !== token) return false;
    await this.prisma.updateSubscriber.update({
      where: { id: subscriber.id },
      data: { unsubscribedAt: new Date() },
    });
    return true;
  }

  async sendDailyEmails() {
    if (!env.RESEND_API_KEY) {
      throw new ServiceUnavailableException("Email sending is not configured. Set RESEND_API_KEY.");
    }
    const day = nepalDayKey();
    const subscribers = await this.prisma.updateSubscriber.findMany({
      where: {
        unsubscribedAt: null,
        OR: [{ lastSentDay: null }, { lastSentDay: { not: day } }],
      },
      orderBy: { createdAt: "asc" },
      select: { id: true, email: true, examSlug: true, locale: true, unsubscribeToken: true },
    });

    const cache = new Map<
      string,
      { exam: { slug: string; name: string; nameNe: string | null }; questions: DailyQuestion[] } | null
    >();
    const sentIds: string[] = [];
    let failed = 0;
    let skipped = 0;
    const baseUrl = env.APP_URL.replace(/\/+$/, "");

    for (let start = 0; start < subscribers.length; start += 5) {
      const batch = subscribers.slice(start, start + 5);
      await Promise.all(
        batch.map(async (subscriber) => {
          const locale = subscriber.locale === "ne" ? "ne" : "en";
          const key = `${subscriber.examSlug}:${locale}`;
          let digest = cache.get(key);
          if (digest === undefined) {
            digest = await this.daily.getQuestionsForEmail(subscriber.examSlug, day, locale);
            cache.set(key, digest);
          }
          if (!digest || digest.questions.length === 0) {
            skipped += 1;
            return;
          }
          const unsubscribeUrl = `${baseUrl}/api/v1/updates/unsubscribe?id=${encodeURIComponent(
            subscriber.id,
          )}&token=${encodeURIComponent(subscriber.unsubscribeToken)}`;
          const mail = buildDailyEmail({
            locale,
            exam: digest.exam,
            questions: digest.questions,
            day,
            quizUrl: `${baseUrl}/${locale}/daily?exam=${encodeURIComponent(subscriber.examSlug)}`,
            unsubscribeUrl,
          });
          try {
            const ok = await this.sendWithResend({
              to: subscriber.email,
              subject: mail.subject,
              html: mail.html,
              text: mail.text,
              unsubscribeUrl,
            });
            if (ok) sentIds.push(subscriber.id);
            else failed += 1;
          } catch {
            failed += 1;
          }
        }),
      );
    }

    if (sentIds.length > 0) {
      await this.prisma.updateSubscriber.updateMany({
        where: { id: { in: sentIds } },
        data: { lastSentDay: day },
      });
    }
    return {
      day,
      subscribers: subscribers.length,
      sent: sentIds.length,
      failed,
      skipped,
    };
  }

  private async sendWithResend(input: {
    to: string;
    subject: string;
    html: string;
    text: string;
    unsubscribeUrl: string;
  }): Promise<boolean> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(`${env.RESEND_API_URL.replace(/\/+$/, "")}/emails`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
          headers: { "List-Unsubscribe": `<${input.unsubscribeUrl}>` },
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        this.logger.warn(
          JSON.stringify({ event: "daily_email_failed", status: response.status }),
        );
        return false;
      }
      return true;
    } catch (error) {
      this.logger.warn(
        JSON.stringify({
          event: "daily_email_error",
          reason: error instanceof Error ? error.name : "unknown",
        }),
      );
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }
}

function difficultyLabel(locale: "en" | "ne", difficulty: string): string {
  const labels =
    difficulty === "EASY"
      ? { en: "Easy", ne: "सजिलो" }
      : difficulty === "HARD"
        ? { en: "Hard", ne: "कठिन" }
        : { en: "Medium", ne: "मध्यम" };
  return labels[locale];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildDailyEmail(input: {
  locale: "en" | "ne";
  exam: { slug: string; name: string; nameNe: string | null };
  questions: DailyQuestion[];
  day: string;
  quizUrl: string;
  unsubscribeUrl: string;
}) {
  const { locale, exam, questions, day, quizUrl, unsubscribeUrl } = input;
  const examName = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  const subject =
    locale === "ne"
      ? `${examName} — आजका ${questions.length} दैनिक प्रश्न`
      : `${examName} — your ${questions.length} daily questions for ${day}`;
  const intro =
    locale === "ne"
      ? `${examName} का लागि आजका प्रश्नहरू तल छन्। उत्तर दिन र व्याख्या हेर्न Prashnex खोल्नुहोस्।`
      : `Here are today's questions for ${examName}. Open Prashnex to answer them and see the explanations.`;
  const cta = locale === "ne" ? "आजका प्रश्नहरू हल गर्नुहोस्" : "Answer today's questions";
  const footer =
    locale === "ne"
      ? "यो इमेल तपाईंले Prashnex अपडेट सूचीमा आफ्नो इमेल दिएकाले आएको हो।"
      : "You received this email because you asked for Prashnex updates and daily questions.";
  const unsubscribeLabel = locale === "ne" ? "सदस्यता रद्द गर्नुहोस्" : "Unsubscribe";

  const questionHtml = questions
    .map((question, index) => {
      const options = question.options
        .map(
          (option, optionIndex) =>
            `<li style="margin:4px 0 0 0;"><strong>${String.fromCharCode(65 + optionIndex)}.</strong> ${escapeHtml(option.text)}</li>`,
        )
        .join("");
      return `<div style="margin:22px 0 0 0;padding-top:16px;border-top:1px solid #e5e0d5;">
        <p style="margin:0 0 6px 0;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#6b716c;">${escapeHtml(
          difficultyLabel(locale, question.difficulty),
        )} · ${locale === "ne" ? "प्रश्न" : "Question"} ${index + 1}</p>
        <p style="margin:0 0 8px 0;font-size:15px;line-height:1.6;color:#1b211d;">${escapeHtml(question.stem)}</p>
        <ul style="margin:0;padding:0 0 0 18px;font-size:14px;line-height:1.6;color:#3d453f;">${options}</ul>
      </div>`;
    })
    .join("");

  const html = `<!doctype html><html><body style="margin:0;background:#f4f1e8;font-family:Arial,Helvetica,sans-serif;color:#1b211d;">
    <div style="max-width:620px;margin:0 auto;padding:28px 22px;">
      <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#416453;">Prashnex · ${escapeHtml(
        examName,
      )}</p>
      <h1 style="margin:0 0 10px 0;font-size:25px;line-height:1.3;color:#1b211d;">${locale === "ne" ? "आजका दैनिक प्रश्न" : "Your daily questions"}</h1>
      <p style="margin:0;font-size:14px;line-height:1.65;color:#4b544e;">${escapeHtml(intro)}</p>
      ${questionHtml}
      <p style="margin:26px 0 0 0;"><a href="${escapeHtml(quizUrl)}" style="display:inline-block;background:#2f5d4a;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 18px;border-radius:6px;">${escapeHtml(
        cta,
      )}</a></p>
      <p style="margin:26px 0 0 0;padding-top:14px;border-top:1px solid #e5e0d5;font-size:11px;line-height:1.6;color:#6b716c;">${escapeHtml(
        footer,
      )}<br/><a href="${escapeHtml(unsubscribeUrl)}" style="color:#6b716c;">${escapeHtml(unsubscribeLabel)}</a></p>
    </div>
  </body></html>`;

  const questionText = questions
    .map((question, index) => {
      const options = question.options
        .map((option, optionIndex) => `  ${String.fromCharCode(65 + optionIndex)}. ${option.text}`)
        .join("\n");
      return `${index + 1}. [${difficultyLabel(locale, question.difficulty)}] ${question.stem}\n${options}`;
    })
    .join("\n\n");
  const text = `Prashnex · ${examName}\n${subject}\n\n${intro}\n\n${questionText}\n\n${cta}: ${quizUrl}\n\n${footer}\n${unsubscribeLabel}: ${unsubscribeUrl}`;

  return { subject, html, text };
}
