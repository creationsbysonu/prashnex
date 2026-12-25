import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cefrForToeflBand,
  combineToeflSections,
  roundToHalfBand,
  scoreToeflForm,
  scoreToeflSpeaking,
  scoreToeflWriting,
  toeflBandFromLegacyScaled,
  toeflOverallLegacyRange,
  validateToeflReport,
} from "../src/toefl-scoring";

describe("TOEFL iBT 2026 ETS band scoring", () => {
  it("maps legacy 0–30 section scores to the published ETS band boundaries", () => {
    // Reading: 18 = 4.0, 21 = 4.0, 22 = 4.5, 24 = 5.0, 29 = 6.0.
    assert.equal(toeflBandFromLegacyScaled("reading", 0), 1);
    assert.equal(toeflBandFromLegacyScaled("reading", 1), 1);
    assert.equal(toeflBandFromLegacyScaled("reading", 18), 4);
    assert.equal(toeflBandFromLegacyScaled("reading", 21), 4);
    assert.equal(toeflBandFromLegacyScaled("reading", 22), 4.5);
    assert.equal(toeflBandFromLegacyScaled("reading", 24), 5);
    assert.equal(toeflBandFromLegacyScaled("reading", 29), 6);
    assert.equal(toeflBandFromLegacyScaled("reading", 30), 6);

    // Listening: 17 = 4.0, 20 = 4.5, 22 = 5.0, 28 = 6.0.
    assert.equal(toeflBandFromLegacyScaled("listening", 17), 4);
    assert.equal(toeflBandFromLegacyScaled("listening", 20), 4.5);
    assert.equal(toeflBandFromLegacyScaled("listening", 22), 5);
    assert.equal(toeflBandFromLegacyScaled("listening", 28), 6);

    // Writing: 17 = 4.0, 21 = 4.5, 24 = 5.0, 29 = 6.0.
    assert.equal(toeflBandFromLegacyScaled("writing", 17), 4);
    assert.equal(toeflBandFromLegacyScaled("writing", 21), 4.5);
    assert.equal(toeflBandFromLegacyScaled("writing", 24), 5);
    assert.equal(toeflBandFromLegacyScaled("writing", 29), 6);

    // Speaking: 20 = 4.0, 23 = 4.5, 25 = 5.0, 28 = 6.0.
    assert.equal(toeflBandFromLegacyScaled("speaking", 20), 4);
    assert.equal(toeflBandFromLegacyScaled("speaking", 23), 4.5);
    assert.equal(toeflBandFromLegacyScaled("speaking", 25), 5);
    assert.equal(toeflBandFromLegacyScaled("speaking", 28), 6);
  });

  it("scores Writing from Build a Sentence plus two 0–5 rubric tasks (max 20)", () => {
    const result = scoreToeflWriting({
      buildSentenceCorrect: 8,
      buildSentenceTotal: 10,
      emailScore: 4,
      discussionScore: 3,
    });
    assert.equal(result.raw, 15);
    assert.equal(result.maxRaw, 20);
    assert.equal(result.legacyScaled, 23);
    assert.equal(result.band, 4.5);
    assert.equal(result.cefr, "B2");
  });

  it("scores Speaking from eleven 0–5 rubric tasks (max 55)", () => {
    const result = scoreToeflSpeaking(Array.from({ length: 11 }, () => 3));
    assert.equal(result.raw, 33);
    assert.equal(result.maxRaw, 55);
    assert.equal(result.legacyScaled, 18);
    assert.equal(result.band, 3.5);
    assert.throws(() => scoreToeflSpeaking([5, 5]), /11 task scores/);
    assert.throws(() => scoreToeflSpeaking(Array.from({ length: 11 }, () => 6)), /0 and 5/);
  });

  it("rounds the overall band to the nearest half band with halves rounding up", () => {
    // ETS examples: 5.125 -> 5.0 and 5.25 -> 5.5.
    assert.equal(roundToHalfBand(5.125), 5);
    assert.equal(roundToHalfBand(5.25), 5.5);
    assert.equal(roundToHalfBand(4.75), 5);
    assert.equal(roundToHalfBand(3.1), 3);
    assert.equal(roundToHalfBand(0.2), 1);
    assert.equal(roundToHalfBand(6.4), 6);
  });

  it("averages the four section bands into the overall band and CEFR", () => {
    const report = scoreToeflForm({
      reading: { correct: 40, total: 50 }, // 24/30 -> 5.0
      listening: { correct: 40, total: 47 }, // 26/30 -> 5.5
      writing: {
        buildSentenceCorrect: 9,
        buildSentenceTotal: 10,
        emailScore: 4,
        discussionScore: 4,
      }, // 17/20 -> 26/30 -> 5.0
      speaking: [
        4, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, // 36/55 -> 20/30 -> 4.0
      ],
    });

    assert.equal(report.reading.band, 5);
    assert.equal(report.listening.band, 5.5);
    assert.equal(report.writing.band, 5);
    assert.equal(report.speaking.band, 4);
    assert.equal(report.overall.average, 4.875);
    assert.equal(report.overall.band, 5);
    assert.equal(report.overall.cefr, "C1");
    // Overall band 5 maps to legacy 95–106; midpoint = 101.
    assert.equal(report.overall.comparable120, 101);

    const check = validateToeflReport(report);
    assert.equal(check.valid, true, check.issues.join("; "));
  });

  it("produces the published comparable 0–120 midpoint for every overall band", () => {
    assert.deepEqual(toeflOverallLegacyRange(1), { min: 0, max: 11 });
    assert.deepEqual(toeflOverallLegacyRange(4), { min: 72, max: 85 });
    assert.deepEqual(toeflOverallLegacyRange(6), { min: 114, max: 120 });
    assert.equal(cefrForToeflBand(6), "C2");
    assert.equal(cefrForToeflBand(5.5), "C1");
    assert.equal(cefrForToeflBand(4.5), "B2");
    assert.equal(cefrForToeflBand(3), "B1");
    assert.equal(cefrForToeflBand(2.5), "A2");
    assert.equal(cefrForToeflBand(1), "A1");
  });

  it("rejects impossible raw scores and invalid bands", () => {
    assert.throws(() => scoreToeflForm({
      reading: { correct: 51, total: 50 },
      listening: { correct: 0, total: 47 },
      writing: {
        buildSentenceCorrect: 10,
        buildSentenceTotal: 10,
        emailScore: 5,
        discussionScore: 5,
      },
      speaking: Array.from({ length: 11 }, () => 5),
    }), /cannot exceed/);
    assert.throws(() => toeflBandFromLegacyScaled("reading", 31), /between 0 and 30/);
    assert.throws(() => cefrForToeflBand(4.25), /half-band/);
    const base = scoreToeflForm({
      reading: { correct: 0, total: 50 },
      listening: { correct: 0, total: 47 },
      writing: {
        buildSentenceCorrect: 0,
        buildSentenceTotal: 10,
        emailScore: 0,
        discussionScore: 0,
      },
      speaking: Array.from({ length: 11 }, () => 0),
    });
    assert.throws(
      () =>
        combineToeflSections({
          ...base,
          reading: { ...base.reading, band: 4.25 },
        }),
      /half-band/,
    );
  });

  it("flags a tampered report during validation", () => {
    const report = scoreToeflForm({
      reading: { correct: 25, total: 50 }, // 15/30 -> 3.5
      listening: { correct: 25, total: 50 }, // 15/30 -> 3.5
      writing: {
        buildSentenceCorrect: 5,
        buildSentenceTotal: 10,
        emailScore: 2,
        discussionScore: 2,
      },
      speaking: Array.from({ length: 11 }, () => 2),
    });
    assert.equal(validateToeflReport(report).valid, true);

    const tampered = {
      ...report,
      overall: { ...report.overall, band: 6, cefr: "C2" as const },
    };
    const result = validateToeflReport(tampered);
    assert.equal(result.valid, false);
    assert.ok(result.issues.some((issue) => issue.includes("overall")));
  });
});
