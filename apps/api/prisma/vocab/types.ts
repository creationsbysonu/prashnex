export interface VocabSeed {
  examSlug: string;
  word: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  tip: string;
  topic: string;
}

/** One flashcard before it is assigned to an exam. */
export type VocabWord = Omit<VocabSeed, "examSlug">;
