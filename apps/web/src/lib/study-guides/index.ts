import type { ExtraStudyTopic, StudyGuide } from "./types";
import { LOKSEWA_GUIDES } from "./loksewa";
import {
  COMPUTER_ENGINEERING_EXTRA_TOPICS,
  COMPUTER_ENGINEERING_GUIDES,
} from "./computer-engineering";
import { GRE_GUIDES } from "./gre";
import { TOEFL_GUIDES } from "./toefl";
import { NEC_GUIDES_PART1 } from "./nec-part1";
import { NEC_GUIDES_PART2 } from "./nec-part2";

export type { ExtraStudyTopic, StudyGuide } from "./types";

/** Study guides keyed by exam slug, then topic slug. */
const STUDY_GUIDES: Record<string, Record<string, StudyGuide>> = {
  "loksewa": LOKSEWA_GUIDES,
  "computer-engineering": COMPUTER_ENGINEERING_GUIDES,
  "gre": GRE_GUIDES,
  "toefl": TOEFL_GUIDES,
  "nec-license": { ...NEC_GUIDES_PART1, ...NEC_GUIDES_PART2 },
};

const EXTRA_TOPICS: Record<string, ExtraStudyTopic[]> = {
  "computer-engineering": COMPUTER_ENGINEERING_EXTRA_TOPICS,
};

export function studyGuideFor(examSlug: string, topicSlug: string): StudyGuide | undefined {
  return STUDY_GUIDES[examSlug]?.[topicSlug];
}

/** Extra study topics for subjects that have no syllabus topics in the catalog yet. */
export function extraStudyTopicsForExam(examSlug: string): ExtraStudyTopic[] {
  return EXTRA_TOPICS[examSlug] ?? [];
}

/** Build a simple fallback guide so a topic never opens an empty panel. */
export function fallbackStudyGuide(topicName: string, subjectName: string): StudyGuide {
  return {
    summary: `${topicName} is part of ${subjectName}. This study page gives the main points to revise and links to related practice.`,
    keyPoints: [
      `Review the ${topicName.toLowerCase()} definitions first, then the main rules and examples.`,
      "Write short notes in your own words and check them against the syllabus.",
      "Try the topic practice questions after reading to test your understanding.",
    ],
    tip: "Read the key points once, then attempt practice questions without looking at the notes.",
  };
}
