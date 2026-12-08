import type { Difficulty, Locale } from "@prisma/client";

/** A seedable question. Open tasks (speaking/writing) omit options and correctIndex. */
export interface ContentQuestion {
  publicId: string;
  topicKey: string;
  difficulty: Difficulty;
  stem: string;
  explanation: string;
  options?: string[];
  correctIndex?: number;
  kind?: "MCQ" | "SPEAKING" | "WRITING";
  /** Speaking: silent preparation time. */
  prepSeconds?: number;
  /** Recommended response time in seconds for open tasks. */
  responseSeconds?: number;
  /** Writing: suggested maximum word count. */
  wordLimit?: number;
  translation?: { locale: Locale; stem: string; explanation: string };
  source?: { title: string; url?: string; publisher?: string; year?: number };
  tags?: string[];
  estimatedSeconds?: number;
}
