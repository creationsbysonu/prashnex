/**
 * On-site study guide for a syllabus topic. Each guide is short enough to read in
 * one sitting and gives the main ideas, points to remember and an exam tip.
 */
export interface StudyGuide {
  /** Two short sentences that explain what the topic is about. */
  summary: string;
  /** Main ideas, rules and formulas to remember. */
  keyPoints: string[];
  /** One practical tip for the exam. */
  tip: string;
}

/** An extra study topic added to an exam that has no syllabus topics yet. */
export interface ExtraStudyTopic {
  subjectSlug: string;
  slug: string;
  name: string;
}
