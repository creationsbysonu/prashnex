import type { ContentQuestion } from "./content-types";
import { GRE_VERBAL_QUESTIONS } from "./gre-verbal";
import { GRE_QUANT_QUESTIONS } from "./gre-quant";

export const GRE_SUBJECTS = [
  {
    slug: "analytical-writing",
    name: "Analytical Writing",
    nameNe: "विश्लेषणात्मक लेखन",
    sections: [
      {
        slug: "issue-task",
        name: "Analyze an Issue",
        nameNe: "विषय विश्लेषण",
        topics: [{ slug: "issue-task", name: "Analyze an Issue", nameNe: "विषय विश्लेषण" }],
      },
    ],
  },
  {
    slug: "verbal-reasoning",
    name: "Verbal Reasoning",
    nameNe: "शाब्दिक तर्क",
    sections: [
      {
        slug: "vocabulary",
        name: "Vocabulary",
        nameNe: "शब्दावली",
        topics: [{ slug: "context-clues", name: "Context Clues", nameNe: "सन्दर्भ संकेत" }],
      },
      {
        slug: "text-completion",
        name: "Text Completion",
        nameNe: "पाठ पूर्णता",
        topics: [{ slug: "text-completion", name: "Text Completion", nameNe: "पाठ पूर्णता" }],
      },
      {
        slug: "sentence-equivalence",
        name: "Sentence Equivalence",
        nameNe: "वाक्य समानता",
        topics: [{ slug: "sentence-equivalence", name: "Sentence Equivalence", nameNe: "वाक्य समानता" }],
      },
      {
        slug: "reading-comprehension",
        name: "Reading Comprehension",
        nameNe: "पढाइ बोध",
        topics: [{ slug: "reading-comprehension", name: "Reading Comprehension", nameNe: "पढाइ बोध" }],
      },
    ],
  },
  {
    slug: "quantitative-reasoning",
    name: "Quantitative Reasoning",
    nameNe: "मात्रात्मक तर्क",
    sections: [
      {
        slug: "arithmetic",
        name: "Arithmetic",
        nameNe: "अंकगणित",
        topics: [{ slug: "arithmetic", name: "Arithmetic", nameNe: "अंकगणित" }],
      },
      {
        slug: "algebra",
        name: "Algebra",
        nameNe: "बीजगणित",
        topics: [{ slug: "equations", name: "Equations", nameNe: "समीकरण" }],
      },
      {
        slug: "geometry",
        name: "Geometry",
        nameNe: "ज्यामिति",
        topics: [{ slug: "geometry", name: "Geometry", nameNe: "ज्यामिति" }],
      },
      {
        slug: "data-analysis",
        name: "Data Analysis",
        nameNe: "तथ्याङ्क विश्लेषण",
        topics: [{ slug: "data-analysis", name: "Data Analysis", nameNe: "तथ्याङ्क विश्लेषण" }],
      },
    ],
  },
];

/** Five Analyze an Issue prompts: the only Analytical Writing task in the current GRE blueprint. */
export const GRE_AWA_QUESTIONS: ContentQuestion[] = [
  {
    publicId: "GRE-AWA-ISSUE1",
    topicKey: "gre:issue-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "Governments should fund public universities fully, even if that means higher taxes. Write a response in which you discuss the extent to which you agree or disagree with the statement and explain your reasoning. Support your position with examples and consider opposing views.",
    explanation:
      "A strong response states a clear position, develops it with specific examples, acknowledges the strongest counterargument, and explains why the position still holds.",
  },
  {
    publicId: "GRE-AWA-ISSUE2",
    topicKey: "gre:issue-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "The best way to preserve a language is to require its teaching in every school. Write a response in which you discuss the extent to which you agree or disagree with the claim.",
    explanation:
      "Consider the difference between school instruction, community use and digital media, and evaluate whether a mandate alone can sustain a language.",
  },
  {
    publicId: "GRE-AWA-ISSUE3",
    topicKey: "gre:issue-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "Scientific research should be judged by its practical applications rather than by curiosity-driven discovery. Write a response discussing the extent to which you agree or disagree.",
    explanation:
      "Weigh historical examples where curiosity-driven work produced unexpected applications against the case for directing research toward urgent problems.",
  },
  {
    publicId: "GRE-AWA-ISSUE4",
    topicKey: "gre:issue-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "Employers should be allowed to require employees to return to the office. Write a response discussing the extent to which you agree or disagree.",
    explanation:
      "Address productivity, collaboration, equity and personal circumstances, and consider whether a blanket policy is justified.",
  },
  {
    publicId: "GRE-AWA-ISSUE5",
    topicKey: "gre:issue-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "A society should be judged by how it treats its most vulnerable members rather than by its economic output. Write a response discussing the extent to which you agree or disagree.",
    explanation:
      "Define the terms, give concrete examples, and consider whether the two measures can be reconciled rather than merely opposed.",
  },
];

/** Section shape of the official GRE General Test blueprint (1h58m, 55 items). */
interface GreSection {
  name: string;
  instructions: string;
  durationMinutes: number;
  questionPublicIds: string[];
  topicKeys: string[];
  /** Score scale and adaptivity notes, surfaced in the test configuration. */
  scoring: { scale: string; adaptive: boolean };
}

interface GreMock {
  slug: string;
  name: string;
  description: string;
  durationMinutes: number;
  sections: GreSection[];
}

const DIFFICULTY_RANK: Record<string, number> = { EASY: 0, MEDIUM: 1, HARD: 2 };

/** A rotating window over the bank, so each form is a fresh set of distinct items. */
function windowOf<T extends { publicId: string; difficulty: string }>(bank: T[], count: number, offset: number): T[] {
  return Array.from({ length: count }, (_, index) => bank[(offset + index) % bank.length]);
}

const easierFirst = <T extends { difficulty: string }>(items: T[]) =>
  [...items].sort((a, b) => (DIFFICULTY_RANK[a.difficulty] ?? 1) - (DIFFICULTY_RANK[b.difficulty] ?? 1));

const ids = (questions: { publicId: string }[]) => questions.map((question) => question.publicId);

const VERBAL_TOPICS = ["gre:text-completion", "gre:sentence-equivalence", "gre:reading-comprehension"];
const QUANT_TOPICS = ["gre:arithmetic", "gre:equations", "gre:geometry", "gre:data-analysis"];

/**
 * Five GRE General Test forms on the official blueprint: one 30-minute Analyze an Issue essay, then
 * two section-adaptive Verbal sections (12 items/18 min and 15 items/23 min) and two section-adaptive
 * Quantitative sections (12 items/21 min and 15 items/26 min). Section 1 of each measure carries the
 * easier half of the items so it can stand in for the routing module, and Section 2 the harder half.
 */
export const GRE_MOCKS: GreMock[] = [1, 2, 3, 4, 5].map((index) => {
  const verbal = easierFirst(windowOf(GRE_VERBAL_QUESTIONS, 27, (index - 1) * 4));
  const quant = easierFirst(windowOf(GRE_QUANT_QUESTIONS, 27, (index - 1) * 3));
  const issue = GRE_AWA_QUESTIONS[(index - 1) % GRE_AWA_QUESTIONS.length];

  return {
    slug: `gre-mock-${index}`,
    name: `GRE General Test — Full Mock ${index}`,
    description:
      "Official ETS blueprint: Analyze an Issue essay (30 min), two adaptive Verbal sections (27 items, 41 min) and two adaptive Quantitative sections (27 items, 47 min). 55 items in 1 hour 58 minutes, no scheduled breaks.",
    durationMinutes: 118,
    sections: [
      {
        name: "Analytical Writing",
        instructions:
          "Analyze an Issue. 30 minutes for one essay. State a clear position, develop it with specific examples, and address the strongest counterargument. Tested on 0–6 in half-point steps.",
        durationMinutes: 30,
        questionPublicIds: [issue.publicId],
        topicKeys: ["gre:issue-task"],
        scoring: { scale: "0–6 (0.5 increments)", adaptive: false },
      },
      {
        name: "Verbal Reasoning — Section 1",
        instructions:
          "12 items in 18 minutes. Text Completion, Sentence Equivalence and Reading Comprehension. Standard ETS scoring: 130–170. This is the routing section; Section 2 adapts to it.",
        durationMinutes: 18,
        questionPublicIds: ids(verbal.slice(0, 12)),
        topicKeys: VERBAL_TOPICS,
        scoring: { scale: "130–170 (1-point increments)", adaptive: true },
      },
      {
        name: "Verbal Reasoning — Section 2",
        instructions:
          "15 items in 23 minutes. Slightly harder items than Section 1: multi-blank Text Completion, six-choice Sentence Equivalence and longer passages. 130–170.",
        durationMinutes: 23,
        questionPublicIds: ids(verbal.slice(12)),
        topicKeys: VERBAL_TOPICS,
        scoring: { scale: "130–170 (1-point increments)", adaptive: true },
      },
      {
        name: "Quantitative Reasoning — Section 1",
        instructions:
          "12 items in 21 minutes. Quantitative Comparison, single- and multiple-answer multiple choice, and numeric entry over high-school mathematics. On-screen calculator. 130–170.",
        durationMinutes: 21,
        questionPublicIds: ids(quant.slice(0, 12)),
        topicKeys: QUANT_TOPICS,
        scoring: { scale: "130–170 (1-point increments)", adaptive: true },
      },
      {
        name: "Quantitative Reasoning — Section 2",
        instructions:
          "15 items in 26 minutes. Harder arithmetic, algebra, geometry and data analysis, mirroring the adaptive second quant section. 130–170.",
        durationMinutes: 26,
        questionPublicIds: ids(quant.slice(12)),
        topicKeys: QUANT_TOPICS,
        scoring: { scale: "130–170 (1-point increments)", adaptive: true },
      },
    ],
  };
});
export const GRE_QUESTIONS: ContentQuestion[] = [
  ...GRE_VERBAL_QUESTIONS,
  ...GRE_QUANT_QUESTIONS,
  ...GRE_AWA_QUESTIONS,
];
