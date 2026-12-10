import { GRE_VOCAB } from "./vocab/gre";
import { TOEFL_VOCAB } from "./vocab/toefl";
import type { VocabSeed } from "./vocab/types";

export type { VocabSeed };

/**
 * Vocabulary flashcards with exam-specific tips. Only the two English admissions exams carry
 * decks, because the words are chosen for ETS Verbal and academic reading rather than for
 * subject knowledge.
 */
export const VOCAB: VocabSeed[] = [
  ...GRE_VOCAB.map((entry) => ({ ...entry, examSlug: "gre" })),
  ...TOEFL_VOCAB.map((entry) => ({ ...entry, examSlug: "toefl" })),
];
