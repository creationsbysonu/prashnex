/**
 * ETS TOEFL iBT 2026 band-score scoring.
 *
 * From 21 January 2026 ETS reports Reading, Listening, Writing, Speaking and the overall
 * score on a 1–6 scale in half-band (0.5) increments. The overall score is the average of
 * the four section scores rounded to the nearest half band. Scores are aligned to the CEFR
 * (6 = C2, 5–5.5 = C1, 4–4.5 = B2, 3–3.5 = B1, 2–2.5 = A2, 1–1.5 = A1). During the
 * transition period ETS also reports a comparable 0–120 estimate, taken as the midpoint of
 * the legacy score range that maps to the reported band.
 *
 * Reference: ETS, "A banded score scale for the TOEFL iBT test" (April 2026), Tables 4–7;
 * ETS TOEFL iBT Technical Manual 2026, Table 9. Reading and Listening raw-to-band conversion
 * in this practice engine maps the share of correct answers onto the legacy 0–30 section
 * scale and then applies the published ETS band boundaries. The real test uses IRT equating,
 * so a practice band is an estimate and never an official ETS score.
 */

export type ToeflSectionKey = "reading" | "listening" | "writing" | "speaking";

export type ToeflCefr = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export interface ToeflSectionSpec {
  key: ToeflSectionKey;
  label: string;
  /** Official TOEFL iBT 2026 raw score maximum (Technical Manual 2026, Table 9). */
  officialRawMax: number;
  /**
   * Minimum legacy 0–30 scaled score for each band, taken from the ETS band-to-legacy
   * mapping (score-scale update, Table 6). Sorted from band 1 upwards.
   */
  thresholds: ReadonlyArray<readonly [band: number, minLegacy: number]>;
}

export const TOEFL_SECTION_SPECS: Readonly<Record<ToeflSectionKey, ToeflSectionSpec>> = {
  reading: {
    key: "reading",
    label: "Reading",
    officialRawMax: 35,
    thresholds: [
      [1, 0],
      [1.5, 2],
      [2, 3],
      [2.5, 4],
      [3, 6],
      [3.5, 12],
      [4, 18],
      [4.5, 22],
      [5, 24],
      [5.5, 27],
      [6, 29],
    ],
  },
  listening: {
    key: "listening",
    label: "Listening",
    officialRawMax: 35,
    thresholds: [
      [1, 0],
      [1.5, 2],
      [2, 4],
      [2.5, 6],
      [3, 9],
      [3.5, 13],
      [4, 17],
      [4.5, 20],
      [5, 22],
      [5.5, 26],
      [6, 28],
    ],
  },
  writing: {
    key: "writing",
    label: "Writing",
    officialRawMax: 20,
    thresholds: [
      [1, 0],
      [1.5, 3],
      [2, 7],
      [2.5, 11],
      [3, 13],
      [3.5, 15],
      [4, 17],
      [4.5, 21],
      [5, 24],
      [5.5, 27],
      [6, 29],
    ],
  },
  speaking: {
    key: "speaking",
    label: "Speaking",
    officialRawMax: 55,
    thresholds: [
      [1, 0],
      [1.5, 5],
      [2, 10],
      [2.5, 13],
      [3, 16],
      [3.5, 18],
      [4, 20],
      [4.5, 23],
      [5, 25],
      [5.5, 27],
      [6, 28],
    ],
  },
};

export const TOEFL_BAND_MIN = 1;
export const TOEFL_BAND_MAX = 6;
export const TOEFL_BAND_STEP = 0.5;

/** Official raw maxima for all four sections and the full test (Technical Manual 2026, Table 9). */
export const TOEFL_OFFICIAL_RAW_MAX = {
  reading: 35,
  listening: 35,
  writing: 20,
  speaking: 55,
  total: 145,
} as const;

/** Comparable legacy 0–120 total range for each overall band (score-scale update, Table 6). */
export const TOEFL_OVERALL_LEGACY_RANGES: ReadonlyArray<
  readonly [band: number, minTotal: number, maxTotal: number]
> = [
  [1, 0, 11],
  [1.5, 12, 23],
  [2, 24, 33],
  [2.5, 34, 43],
  [3, 44, 57],
  [3.5, 58, 71],
  [4, 72, 85],
  [4.5, 86, 94],
  [5, 95, 106],
  [5.5, 107, 113],
  [6, 114, 120],
];

/** Official 0–5 raw rubric score for every Write an Email, Academic Discussion and Speaking task. */
export const TOEFL_RUBRIC_MAX = 5;
/** Build a Sentence items scored per official form (1 point each). */
export const TOEFL_BUILD_SENTENCE_MAX = 10;
/** Official Speaking task count: seven Listen and Repeat plus four Take an Interview. */
export const TOEFL_SPEAKING_TASK_COUNT = 11;

export interface ToeflSectionResult {
  key: ToeflSectionKey;
  label: string;
  band: number;
  cefr: ToeflCefr;
  raw: number;
  maxRaw: number;
  legacyScaled: number;
  legacyMin: number;
  legacyMax: number;
}

export interface ToeflOverallResult {
  band: number;
  cefr: ToeflCefr;
  average: number;
  comparable120: number;
  legacyMin: number;
  legacyMax: number;
}

export interface ToeflScoreReport {
  reading: ToeflSectionResult;
  listening: ToeflSectionResult;
  writing: ToeflSectionResult;
  speaking: ToeflSectionResult;
  overall: ToeflOverallResult;
}

export interface ToeflWritingInput {
  buildSentenceCorrect: number;
  buildSentenceTotal: number;
  emailScore: number;
  discussionScore: number;
}

const HALF_BAND_EPSILON = 1e-9;

function assertFiniteNumber(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number.`);
  }
}

function assertIntegerInRange(value: number, min: number, max: number, name: string): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}.`);
  }
}

/** True when a value is a valid reported TOEFL band (1–6 in half-band increments). */
export function isToeflBand(value: number): boolean {
  if (!Number.isFinite(value) || value < TOEFL_BAND_MIN || value > TOEFL_BAND_MAX) return false;
  const doubled = value * 2;
  return Math.abs(doubled - Math.round(doubled)) < HALF_BAND_EPSILON;
}

/** Round a section average to the nearest half band, with exact halves rounding up. */
export function roundToHalfBand(value: number): number {
  assertFiniteNumber(value, "Band value");
  const rounded = Math.floor(value * 2 + 0.5 + HALF_BAND_EPSILON) / 2;
  return Math.min(TOEFL_BAND_MAX, Math.max(TOEFL_BAND_MIN, rounded));
}

/** ETS CEFR alignment for a reported band (Table 7 / Technical Manual Table 10). */
export function cefrForToeflBand(band: number): ToeflCefr {
  if (!isToeflBand(band)) throw new Error("Band must be 1–6 in half-band increments.");
  if (band >= 6) return "C2";
  if (band >= 5) return "C1";
  if (band >= 4) return "B2";
  if (band >= 3) return "B1";
  if (band >= 2) return "A2";
  return "A1";
}

/** Legacy 0–30 range for a section band (score-scale update, Table 6). */
export function toeflSectionLegacyRange(
  section: ToeflSectionKey,
  band: number,
): { min: number; max: number } {
  if (!isToeflBand(band)) throw new Error("Band must be 1–6 in half-band increments.");
  const thresholds = TOEFL_SECTION_SPECS[section].thresholds;
  const index = thresholds.findIndex(([entryBand]) => entryBand === band);
  if (index < 0) throw new Error(`No legacy range exists for band ${band}.`);
  const min = thresholds[index]![1];
  const next = thresholds[index + 1];
  const max = next ? Math.max(min, next[1] - 1) : 30;
  return { min, max };
}

/** Legacy 0–120 range for an overall band (score-scale update, Table 6). */
export function toeflOverallLegacyRange(band: number): { min: number; max: number } {
  if (!isToeflBand(band)) throw new Error("Band must be 1–6 in half-band increments.");
  const match = TOEFL_OVERALL_LEGACY_RANGES.find(([entryBand]) => entryBand === band);
  if (!match) throw new Error(`No legacy range exists for band ${band}.`);
  return { min: match[1], max: match[2] };
}

/** Map a raw score onto the legacy 0–30 section scale, preserving the raw-score share. */
export function toeflLegacyScaledFromRaw(raw: number, maxRaw: number): number {
  assertFiniteNumber(raw, "Raw score");
  assertFiniteNumber(maxRaw, "Maximum raw score");
  if (maxRaw <= 0) throw new Error("Maximum raw score must be positive.");
  if (raw < 0 || raw > maxRaw) {
    throw new Error(`Raw score must be between 0 and ${maxRaw}.`);
  }
  return Math.round((raw / maxRaw) * 30);
}

/** Score a section directly from a raw score and the raw maximum of that form. */
export function scoreToeflRawSection(
  section: ToeflSectionKey,
  raw: number,
  maxRaw: number,
): ToeflSectionResult {
  return buildSectionResult(section, raw, maxRaw);
}

/** Convert a legacy 0–30 section score to its ETS 1–6 band. */
export function toeflBandFromLegacyScaled(section: ToeflSectionKey, legacyScaled: number): number {
  assertFiniteNumber(legacyScaled, "Legacy scaled score");
  if (legacyScaled < 0 || legacyScaled > 30) {
    throw new Error("Legacy scaled score must be between 0 and 30.");
  }
  const thresholds = TOEFL_SECTION_SPECS[section].thresholds;
  let band = TOEFL_BAND_MIN;
  for (const [entryBand, minimum] of thresholds) {
    if (legacyScaled + HALF_BAND_EPSILON >= minimum) band = entryBand;
  }
  return band;
}

function buildSectionResult(
  section: ToeflSectionKey,
  raw: number,
  maxRaw: number,
): ToeflSectionResult {
  const spec = TOEFL_SECTION_SPECS[section];
  const legacyScaled = toeflLegacyScaledFromRaw(raw, maxRaw);
  const band = toeflBandFromLegacyScaled(section, legacyScaled);
  const legacy = toeflSectionLegacyRange(section, band);
  return {
    key: section,
    label: spec.label,
    band,
    cefr: cefrForToeflBand(band),
    raw,
    maxRaw,
    legacyScaled,
    legacyMin: legacy.min,
    legacyMax: legacy.max,
  };
}

/**
 * Score Reading or Listening from the number of correct multiple-choice answers.
 * Unanswered questions count as incorrect (0 points); there is no negative marking.
 */
export function scoreToeflReceptiveSection(
  section: "reading" | "listening",
  correct: number,
  total: number,
): ToeflSectionResult {
  assertFiniteNumber(correct, "Correct answer count");
  assertFiniteNumber(total, "Question count");
  if (!Number.isInteger(correct) || correct < 0) {
    throw new Error("Correct answer count must be a non-negative integer.");
  }
  if (!Number.isInteger(total) || total <= 0) {
    throw new Error("Question count must be a positive integer.");
  }
  if (correct > total) {
    throw new Error("Correct answer count cannot exceed the question count.");
  }
  return buildSectionResult(section, correct, total);
}

/**
 * Score Writing: ten Build a Sentence items (1 point each, max 10) plus the rubric scores
 * for Write an Email and Write for an Academic Discussion (0–5 each), for a 0–20 raw score.
 */
export function scoreToeflWriting(input: ToeflWritingInput): ToeflSectionResult {
  const { buildSentenceCorrect, buildSentenceTotal, emailScore, discussionScore } = input;
  assertIntegerInRange(
    buildSentenceCorrect,
    0,
    buildSentenceTotal,
    "Build a Sentence correct count",
  );
  if (!Number.isInteger(buildSentenceTotal) || buildSentenceTotal < 0) {
    throw new Error("Build a Sentence total must be a non-negative integer.");
  }
  assertIntegerInRange(emailScore, 0, TOEFL_RUBRIC_MAX, "Write an Email rubric score");
  assertIntegerInRange(
    discussionScore,
    0,
    TOEFL_RUBRIC_MAX,
    "Academic Discussion rubric score",
  );
  const raw = buildSentenceCorrect + emailScore + discussionScore;
  const maxRaw = buildSentenceTotal + TOEFL_RUBRIC_MAX * 2;
  return buildSectionResult("writing", raw, maxRaw);
}

/**
 * Score Speaking: every task is rated on the ETS 0–5 rubric. A full form has eleven tasks
 * (seven Listen and Repeat and four Take an Interview), for a 0–55 raw score.
 */
export function scoreToeflSpeaking(taskScores: readonly number[]): ToeflSectionResult {
  if (taskScores.length !== TOEFL_SPEAKING_TASK_COUNT) {
    throw new Error(
      `Speaking requires ${TOEFL_SPEAKING_TASK_COUNT} task scores, received ${taskScores.length}.`,
    );
  }
  taskScores.forEach((score, index) => {
    assertIntegerInRange(score, 0, TOEFL_RUBRIC_MAX, `Speaking task ${index + 1} score`);
  });
  const raw = taskScores.reduce((sum, score) => sum + score, 0);
  return buildSectionResult("speaking", raw, TOEFL_SPEAKING_TASK_COUNT * TOEFL_RUBRIC_MAX);
}

/**
 * Overall band = average of the four section bands, rounded to the nearest half band.
 * The comparable 0–120 estimate is the midpoint of the legacy total range for that band.
 */
export function combineToeflSections(
  sections: Readonly<Record<ToeflSectionKey, ToeflSectionResult>>,
): ToeflOverallResult {
  const keys: ToeflSectionKey[] = ["reading", "listening", "writing", "speaking"];
  for (const key of keys) {
    if (!isToeflBand(sections[key].band)) {
      throw new Error(`${key} band must be 1–6 in half-band increments.`);
    }
  }
  const average =
    keys.reduce((sum, key) => sum + sections[key].band, 0) / keys.length;
  const band = roundToHalfBand(average);
  const legacy = toeflOverallLegacyRange(band);
  return {
    band,
    cefr: cefrForToeflBand(band),
    average,
    comparable120: Math.round((legacy.min + legacy.max) / 2),
    legacyMin: legacy.min,
    legacyMax: legacy.max,
  };
}

/** Score a complete TOEFL form where all four sections are available. */
export function scoreToeflForm(input: {
  reading: { correct: number; total: number };
  listening: { correct: number; total: number };
  writing: ToeflWritingInput;
  speaking: readonly number[];
}): ToeflScoreReport {
  const reading = scoreToeflReceptiveSection("reading", input.reading.correct, input.reading.total);
  const listening = scoreToeflReceptiveSection(
    "listening",
    input.listening.correct,
    input.listening.total,
  );
  const writing = scoreToeflWriting(input.writing);
  const speaking = scoreToeflSpeaking(input.speaking);
  const overall = combineToeflSections({ reading, listening, writing, speaking });
  return { reading, listening, writing, speaking, overall };
}

/**
 * Validate a finished report against ETS rules before it is shown to a learner. This is a
 * consistency check on server-computed numbers; invalid reports must be rejected rather
 * than displayed.
 */
export function validateToeflReport(report: ToeflScoreReport): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const sections: ToeflSectionKey[] = ["reading", "listening", "writing", "speaking"];

  for (const key of sections) {
    const section = report[key];
    if (!isToeflBand(section.band)) {
      issues.push(`${key}: band ${section.band} is not a valid 1–6 half-band score.`);
      continue;
    }
    if (section.cefr !== cefrForToeflBand(section.band)) {
      issues.push(`${key}: CEFR ${section.cefr} does not match band ${section.band}.`);
    }
    const expectedLegacy = toeflBandFromLegacyScaled(
      key,
      toeflLegacyScaledFromRaw(section.raw, section.maxRaw),
    );
    if (expectedLegacy !== section.band) {
      issues.push(`${key}: band ${section.band} does not match raw score ${section.raw}.`);
    }
    const range = toeflSectionLegacyRange(key, section.band);
    if (section.legacyMin !== range.min || section.legacyMax !== range.max) {
      issues.push(`${key}: legacy range does not match band ${section.band}.`);
    }
  }

  if (isToeflBand(report.overall.band)) {
    const expectedOverall = roundToHalfBand(report.overall.average);
    if (expectedOverall !== report.overall.band) {
      issues.push(
        `overall: band ${report.overall.band} is not the rounded average of the four sections.`,
      );
    }
    if (report.overall.cefr !== cefrForToeflBand(report.overall.band)) {
      issues.push(`overall: CEFR ${report.overall.cefr} does not match band.`);
    }
    const legacy = toeflOverallLegacyRange(report.overall.band);
    if (report.overall.legacyMin !== legacy.min || report.overall.legacyMax !== legacy.max) {
      issues.push(`overall: legacy range does not match band ${report.overall.band}.`);
    }
    const expectedComparable = Math.round((legacy.min + legacy.max) / 2);
    if (report.overall.comparable120 !== expectedComparable) {
      issues.push("overall: comparable 0–120 score is not the midpoint of the legacy range.");
    }
  } else {
    issues.push(`overall: band ${report.overall.band} is not a valid 1–6 half-band score.`);
  }

  return { valid: issues.length === 0, issues };
}
