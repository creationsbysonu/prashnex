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
      {
        slug: "argument-task",
        name: "Analyze an Argument",
        nameNe: "तर्क विश्लेषण",
        topics: [{ slug: "argument-task", name: "Analyze an Argument", nameNe: "तर्क विश्लेषण" }],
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

/** Ten Analytical Writing prompts: five issue tasks and five argument tasks. */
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
  {
    publicId: "GRE-AWA-ARG1",
    topicKey: "gre:argument-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "A town's new bike lanes were followed by a 20% rise in downtown shop revenue. The council concludes that bike lanes cause economic growth and plans to remove two car lanes on every main street. Write a response in which you examine the stated and unstated assumptions of the argument and explain what evidence would weaken or strengthen it.",
    explanation:
      "Identify alternative explanations (seasonality, new shops, roadworks ending), question the causal leap, and discuss whether the sample generalises to every main street.",
  },
  {
    publicId: "GRE-AWA-ARG2",
    topicKey: "gre:argument-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "A company that introduced four-day weeks for its engineering team saw productivity rise 15%. Its CEO recommends a four-day week company-wide. Write a response examining the argument's assumptions and the evidence needed to evaluate it.",
    explanation:
      "Consider the difference between engineering and customer-facing roles, how productivity was measured, the novelty effect, and whether other changes coincided.",
  },
  {
    publicId: "GRE-AWA-ARG3",
    topicKey: "gre:argument-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "Students who ate breakfast scored higher on a national exam than students who skipped it. A school board concludes that providing free breakfast will raise scores. Write a response examining the argument's assumptions and what evidence would test them.",
    explanation:
      "Question whether breakfast causes the difference or merely correlates with household income and routine, and whether the board's intervention would change outcomes.",
  },
  {
    publicId: "GRE-AWA-ARG4",
    topicKey: "gre:argument-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "A city's air quality improved after a congestion charge was introduced. Officials claim the charge is responsible and propose doubling it. Write a response examining the argument's assumptions and what evidence would strengthen or weaken it.",
    explanation:
      "Evaluate confounders such as weather, cleaner vehicles and industrial changes, and whether doubling the charge would produce proportional gains.",
  },
  {
    publicId: "GRE-AWA-ARG5",
    topicKey: "gre:argument-task",
    kind: "WRITING",
    difficulty: "MEDIUM",
    responseSeconds: 1800,
    estimatedSeconds: 1800,
    stem: "An online course with recorded lectures reports higher completion rates than a course with live lectures. Its provider concludes that recorded lectures improve learning. Write a response examining the argument's assumptions and what evidence would be needed.",
    explanation:
      "Consider selection effects (who enrols), differences in assessment and support, and whether completion measures learning.",
  },
];

interface GreMock {
  slug: string;
  name: string;
  description: string;
  verbal: string[];
  quant: string[];
  awa: string[];
}

const V = (ids: string[]) => ids;
export const GRE_MOCKS: GreMock[] = [
  {
    slug: "gre-mock-1",
    name: "GRE Full Mock 1",
    description:
      "AWA issue and argument tasks, eight verbal items and eight quantitative items across all four math topics.",
    verbal: V(["GRE-V-TC1", "GRE-V-TC2", "GRE-V-TC3", "GRE-V-SE1", "GRE-V-SE2", "GRE-V-RC1", "GRE-V-RC2", "GRE-V-RC3"]),
    quant: V(["GRE-Q-AR1", "GRE-Q-AR2", "GRE-Q-AL1", "GRE-Q-AL2", "GRE-Q-GE1", "GRE-Q-GE2", "GRE-Q-DA1", "GRE-Q-DA2"]),
    awa: ["GRE-AWA-ISSUE1", "GRE-AWA-ARG1"],
  },
  {
    slug: "gre-mock-2",
    name: "GRE Full Mock 2",
    description:
      "AWA issue and argument tasks, eight verbal items and eight quantitative items across all four math topics.",
    verbal: V(["GRE-V-TC4", "GRE-V-TC5", "GRE-V-TC6", "GRE-V-SE3", "GRE-V-SE4", "GRE-V-RC4", "GRE-V-RC5", "GRE-V-RC6"]),
    quant: V(["GRE-Q-AR3", "GRE-Q-AR4", "GRE-Q-AL3", "GRE-Q-AL4", "GRE-Q-GE3", "GRE-Q-GE4", "GRE-Q-DA3", "GRE-Q-DA4"]),
    awa: ["GRE-AWA-ISSUE2", "GRE-AWA-ARG2"],
  },
  {
    slug: "gre-mock-3",
    name: "GRE Full Mock 3",
    description:
      "AWA issue and argument tasks, eight verbal items and eight quantitative items across all four math topics.",
    verbal: V(["GRE-V-TC7", "GRE-V-TC8", "GRE-V-TC9", "GRE-V-SE5", "GRE-V-SE6", "GRE-V-RC7", "GRE-V-RC8", "GRE-V-RC9"]),
    quant: V(["GRE-Q-AR5", "GRE-Q-AR6", "GRE-Q-AL5", "GRE-Q-AL6", "GRE-Q-GE5", "GRE-Q-GE6", "GRE-Q-DA5", "GRE-Q-DA6"]),
    awa: ["GRE-AWA-ISSUE3", "GRE-AWA-ARG3"],
  },
  {
    slug: "gre-mock-4",
    name: "GRE Full Mock 4",
    description:
      "AWA issue and argument tasks, eight verbal items and eight quantitative items across all four math topics.",
    verbal: V(["GRE-V-TC10", "GRE-V-TC11", "GRE-V-TC12", "GRE-V-SE7", "GRE-V-SE8", "GRE-V-RC10", "GRE-V-RC11", "GRE-V-RC12"]),
    quant: V(["GRE-Q-AR7", "GRE-Q-AR8", "GRE-Q-AL7", "GRE-Q-AL8", "GRE-Q-GE7", "GRE-Q-GE8", "GRE-Q-DA7", "GRE-Q-DA8"]),
    awa: ["GRE-AWA-ISSUE4", "GRE-AWA-ARG4"],
  },
  {
    slug: "gre-mock-5",
    name: "GRE Full Mock 5",
    description:
      "AWA issue and argument tasks, eight verbal items and eight quantitative items across all four math topics.",
    verbal: V(["GRE-V-TC13", "GRE-V-TC14", "GRE-V-TC15", "GRE-V-SE9", "GRE-V-SE10", "GRE-V-RC13", "GRE-V-RC14", "GRE-V-RC15"]),
    quant: V(["GRE-Q-AR9", "GRE-Q-AR10", "GRE-Q-AL9", "GRE-Q-AL10", "GRE-Q-GE9", "GRE-Q-GE10", "GRE-Q-DA9", "GRE-Q-DA10"]),
    awa: ["GRE-AWA-ISSUE5", "GRE-AWA-ARG5"],
  },
];

export const GRE_QUESTIONS: ContentQuestion[] = [
  ...GRE_VERBAL_QUESTIONS,
  ...GRE_QUANT_QUESTIONS,
  ...GRE_AWA_QUESTIONS,
];
