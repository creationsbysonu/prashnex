import { cookies } from "next/headers";

const API_BASE = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

/** Server-side API read. Returns null instead of throwing so pages can render graceful fallbacks. */
export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const cookieHeader = (await cookies()).toString();
    const response = await fetch(`${API_BASE}/api/v1${path}`, {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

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
      "Reading and vocabulary practice modelled on TOEFL item types, with evidence-based explanations.",
    version: "2026",
    questionCount: 2,
    topicCount: 1,
    languages: ["en"],
  },
] as const;
