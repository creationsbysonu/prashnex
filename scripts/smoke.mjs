#!/usr/bin/env node
/**
 * API smoke test for the critical learner path.
 * Requires the API and seeded Postgres to be running. Uses the dev-only sign-in endpoint.
 * Usage: node scripts/smoke.mjs [baseUrl]
 */
import assert from "node:assert/strict";

const base = process.argv[2] ?? process.env.API_URL ?? "http://localhost:4000/api/v1";
let cookie = "";

function cookieValue(name) {
  const match = cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return match?.[1];
}

async function request(path, init = {}) {
  const method = (init.method ?? "GET").toUpperCase();
  const csrf = !["GET", "HEAD", "OPTIONS"].includes(method) ? cookieValue("px_csrf") : undefined;
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...init.headers,
    },
  });

  const setCookies = response.headers.getSetCookie?.() ?? [];
  if (setCookies.length > 0) {
    cookie = setCookies.map((value) => value.split(";")[0]).join("; ");
  }

  const text = await response.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // keep text
  }

  if (!response.ok) {
    throw new Error(`${init.method ?? "GET"} ${path} returned ${response.status}: ${text.slice(0, 400)}`);
  }
  return data;
}

function log(step) {
  console.log(`✔ ${step}`);
}

const health = await request("/health/ready");
assert.equal(health.status, "ok");
log("health/ready reports the database is up");

const catalog = await request("/exams");
assert.ok(Array.isArray(catalog.exams) && catalog.exams.length >= 4);
log(`catalog lists ${catalog.exams.length} exams`);

const vocabDecks = await request("/vocab");
const deckSlugs = vocabDecks.exams.map((exam) => exam.slug).sort();
assert.deepEqual(deckSlugs, ["gre", "toefl"], "the vocab bank is GRE and TOEFL only");
assert.ok(vocabDecks.exams.every((exam) => exam.wordCount > 0));
const vocabTotal = vocabDecks.exams.reduce((sum, exam) => sum + exam.wordCount, 0);
assert.ok(vocabTotal >= 500, `expected at least 500 words, found ${vocabTotal}`);
log(`vocab exposes ${deckSlugs.join(" + ")} with ${vocabTotal} words`);

for (const deck of vocabDecks.exams) {
  const deckWords = await request(`/vocab/${deck.slug}`);
  assert.equal(deckWords.words.length, deck.wordCount);
  assert.equal(new Set(deckWords.words.map((entry) => entry.word.toLowerCase())).size, deck.wordCount);
}
log("each vocab deck returns unique words and matches its word count");

const detail = await request("/exams/loksewa");
assert.ok(detail.subjects.length > 0 && detail.totalQuestions > 0);
log(`exam detail has ${detail.totalQuestions} published questions`);

const signIn = await request("/auth/dev/sign-in", {
  method: "POST",
  body: JSON.stringify({ email: "learner@prashnex.dev", displayName: "Sita Sharma" }),
});
assert.ok(signIn.userId);
log("dev sign-in created a session");

const me = await request("/users/me");
assert.equal(me.id, signIn.userId);
log("users/me returns the signed-in learner");

await request("/users/me/onboarding", {
  method: "POST",
  body: JSON.stringify({
    displayName: "Sita Sharma",
    locale: "en",
    examSlugs: ["loksewa"],
    targetExamDate: null,
    confidence: 3,
    weeklyGoalMinutes: 300,
    startDiagnostic: false,
  }),
});
log("onboarding completed idempotently");

const attempt = await request("/attempts", {
  method: "POST",
  body: JSON.stringify({ mode: "QUICK", examSlug: "loksewa", count: 3 }),
});
assert.equal(attempt.status, "IN_PROGRESS");
assert.equal(attempt.questions.length, 3);
assert.ok(attempt.questions.every((question) => question.explanation === undefined));
log(`started quick practice with ${attempt.questions.length} sanitized questions`);

const first = attempt.questions[0];
const second = attempt.questions[1];
assert.ok(first.options.length >= 2);

const saved = await request(`/attempts/${attempt.id}/answers/${first.attemptQuestionId}`, {
  method: "PUT",
  body: JSON.stringify({
    selectedOptionId: first.options[0].id,
    markedForReview: false,
    revision: 1,
    confidence: 4,
  }),
});
assert.equal(saved.saved, true);
log("answer autosaved with revision");

await request(`/attempts/${attempt.id}/answers/${second.attemptQuestionId}`, {
  method: "PUT",
  body: JSON.stringify({
    selectedOptionId: null,
    markedForReview: true,
    revision: 1,
  }),
});
log("mark-for-review saved on an unanswered question");

const resumed = await request(`/attempts/${attempt.id}`);
assert.equal(resumed.questions[0].selectedOptionId, first.options[0].id);
assert.equal(resumed.questions[1].markedForReview, true);
log("attempt resumes with persisted answers");

const result = await request(`/attempts/${attempt.id}/submit`, {
  method: "POST",
  body: JSON.stringify({ confirm: true }),
});
assert.equal(result.score.correct + result.score.incorrect + result.score.skipped, 3);
assert.ok(result.reviewAvailable && result.review.length === 3);
assert.ok(result.review.every((item) => typeof item.explanation === "string"));
log(`submitted and reviewed: ${result.score.percentage}% with explanations`);

const dashboard = await request("/learning/dashboard");
assert.ok(dashboard.totals.attempts >= 1);
assert.ok(Array.isArray(dashboard.recommendations));
log("dashboard aggregates attempts and recommendations");

const sessions = await request("/auth/sessions");
assert.ok(sessions.sessions.length >= 1);
assert.ok(sessions.sessions.some((session) => session.current));
log("session listing works");

console.log("\nSmoke test passed.");
