import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCsv, toRecords } from "../src/modules/imports/csv";
import {
  findBatchDuplicates,
  normalizeStem,
  validateImportRecord,
} from "../src/modules/imports/imports.service";

const topic = { id: "topic-1", name: "Physical Geography", subtopicId: null };

function row(overrides: Record<string, string> = {}) {
  return {
    topic: "geography:physical",
    stem: "Which province contains Mount Everest?",
    option_a: "Koshi Province",
    option_b: "Bagmati Province",
    option_c: "Karnali Province",
    option_d: "Sudurpashchim Province",
    correct: "A",
    explanation: "Everest sits in Solukhumbu, Koshi Province.",
    difficulty: "EASY",
    ...overrides,
  };
}

describe("CSV import parsing", () => {
  it("handles quoted commas, escaped quotes and a BOM", () => {
    const rows = parseCsv(
      '\uFEFFtopic,stem,note\r\ngeography,"A, B and C","He said ""hello"""\r\n',
    );
    assert.deepEqual(rows, [
      ["topic", "stem", "note"],
      ["geography", "A, B and C", 'He said "hello"'],
    ]);
  });

  it("maps normalized headers onto each data row", () => {
    const records = toRecords(parseCsv("Topic , Option A\ngeography,Koshi\n"));
    assert.equal(records.length, 1);
    assert.equal(records[0].line, 2);
    assert.equal(records[0].values.topic, "geography");
    assert.equal(records[0].values.option_a, "Koshi");
  });
});

describe("validateImportRecord", () => {
  it("accepts a complete row and normalises the answer", () => {
    const result = validateImportRecord(row({ correct: "b", difficulty: "medium" }), topic);
    assert.deepEqual(result.errors, []);
    assert.equal(result.candidate?.correctIndex, 1);
    assert.equal(result.candidate?.difficulty, "MEDIUM");
    assert.equal(result.candidate?.estimatedSeconds, 60);
    assert.equal(result.candidate?.topicId, topic.id);
  });

  it("rejects a missing explanation, bad answer letter and unknown difficulty", () => {
    const result = validateImportRecord(
      row({ explanation: "short", correct: "E", difficulty: "IMPOSSIBLE" }),
      topic,
    );
    const fields = result.errors.map((error) => error.field);
    assert.ok(fields.includes("explanation"));
    assert.ok(fields.includes("correct"));
    assert.ok(fields.includes("difficulty"));
    assert.equal(result.candidate, null);
  });

  it("requires both translation columns together", () => {
    const result = validateImportRecord(row({ translation_stem: "नेपालको कुन प्रदेशमा..." }), topic);
    assert.equal(result.errors[0].field, "translation");
    assert.equal(result.candidate, null);
  });

  it("normalises stems for duplicate comparison", () => {
    assert.equal(
      normalizeStem("  Which Province, contains   Mount Everest? "),
      normalizeStem("which province contains mount everest"),
    );
  });

  it("skips repeats inside one file and keeps the first row", () => {
    const { duplicates, unique } = findBatchDuplicates([
      { row: 2, topicId: "t1", stem: "Which province contains Mount Everest?" },
      { row: 3, topicId: "t1", stem: "which province contains mount everest" },
      { row: 4, topicId: "t2", stem: "Which province contains Mount Everest?" },
    ]);
    assert.deepEqual(
      duplicates.map((duplicate) => duplicate.row),
      [3],
    );
    assert.equal(duplicates[0].reason, "batch");
    assert.match(duplicates[0].message, /row 2/);
    assert.deepEqual(
      unique.map((candidate) => candidate.row),
      [2, 4],
    );
  });

  it("builds an optional citation and tags", () => {
    const result = validateImportRecord(
      row({
        source_title: "Survey Department",
        source_url: "https://example.com/map",
        source_year: "2024",
        tags: "maps; provinces",
      }),
      topic,
    );
    assert.equal(result.errors.length, 0);
    assert.equal(result.candidate?.source?.title, "Survey Department");
    assert.deepEqual(result.candidate?.tags, ["maps", "provinces"]);
  });
});
