import { cookies, headers } from "next/headers";
import { cache } from "react";
import type { MeDto } from "./types";

/**
 * Server-side API reads need an absolute origin.
 *
 * - Local development and the container image set `API_INTERNAL_URL` to the API process.
 * - In production there is no internal URL: `/api/v1` is a sibling Vercel service on the same
 *   origin, so we resolve the current request's origin (or the public app URL during static
 *   generation) and fetch the API through it.
 */
function configuredBase(): string | undefined {
  const internal = process.env.API_INTERNAL_URL?.replace(/\/+$/, "");
  if (internal) return internal;
  const publicBase = process.env.NEXT_PUBLIC_LEARNER_URL?.replace(/\/+$/, "");
  if (publicBase) return publicBase;
  return undefined;
}

async function requestBase(): Promise<string> {
  const configured = configuredBase();
  if (configured) return configured;

  try {
    const requestHeaders = await headers();
    const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") ?? "http";
    if (host) return `${proto}://${host}`;
  } catch {
    // Static rendering has no request scope; fall through to the local API.
  }
  return "http://localhost:4000";
}

/** Server-side API read. Returns null instead of throwing so pages can render graceful fallbacks. */
export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const cookieHeader = (await cookies()).toString();
    const response = await fetch(`${await requestBase()}/api/v1${path}`, {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/** The signed-in learner for this request, or null. Cached so a layout and page can share it. */
export const getSessionUser = cache(() => apiGet<MeDto>("/users/me"));

export const demoExams = [
  {
    id: "demo-loksewa",
    slug: "loksewa",
    name: "Loksewa (Public Service)",
    nameNe: "लोकसेवा",
    tagline: "General and technical public service examinations",
    description:
      "Prepare for Nepal's Public Service Commission examinations with syllabus-aligned practice and full-length mocks.",
    version: "2082-BS",
    questionCount: 14,
    topicCount: 5,
    languages: ["en", "ne"],
  },
  {
    id: "demo-computer",
    slug: "computer-engineering",
    name: "Computer Engineering",
    nameNe: "कम्प्युटर इन्जिनियरिङ",
    tagline: "License and competitive examinations for computer engineers",
    description:
      "Core computer engineering practice: data structures, networks, databases, and operating systems.",
    version: "2026",
    questionCount: 9,
    topicCount: 4,
    languages: ["en"],
  },
  {
    id: "demo-gre",
    slug: "gre",
    name: "GRE",
    nameNe: "जीआरई",
    tagline: "Graduate Record Examinations",
    description:
      "Quantitative and verbal reasoning practice with timed sections and detailed explanations.",
    version: "2026",
    questionCount: 3,
    topicCount: 2,
    languages: ["en"],
  },
  {
    id: "demo-toefl",
    slug: "toefl",
    name: "TOEFL",
    nameNe: "टोफेल",
    tagline: "Test of English as a Foreign Language",
    description:
      "Ten fixed practice sets aligned to the ETS TOEFL iBT® 2026 blueprint, covering reading, listening and sentence-building task types with evidence-based explanations.",
    version: "2026",
    questionCount: 100,
    topicCount: 12,
    languages: ["en"],
  },
  {
    id: "demo-nec-license",
    slug: "nec-license",
    name: "NEC License Preparation",
    nameNe: "एनईसी लाइसेन्स तयारी",
    tagline: "Nepal Engineering Council Registration Examination",
    description:
      "Ten full NEC Licence Examination mocks for Computer Engineering (ACtE): 100 multiple-choice questions of 1 mark each, 2 hours, pass mark 50/100, no negative marking. Covers all 10 syllabus chapters and their 60 sub-sections.",
    version: "2026",
    questionCount: 120,
    topicCount: 60,
    languages: ["en", "ne"],
  },
] as const;
