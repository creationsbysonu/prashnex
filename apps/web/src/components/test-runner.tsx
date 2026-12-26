"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ButtonHTMLAttributes, CSSProperties } from "react";
import { cn } from "@prashnex/ui";
import { StudyLoader } from "@/components/motion/study-loader";
import { ApiError, apiFetch } from "@/lib/client";
import { toeflAudioSrc } from "@/lib/toefl-audio";
import { t, type Dictionary, type Locale } from "@/i18n";
import type { AttemptDto } from "@/lib/types";
import { SpeakingTask, WritingTask } from "@/components/open-task";
import { SavedQuestionActions } from "@/components/saved-question-actions";

interface AnswerState {
  selectedOptionId: string | null;
  responseText: string | null;
  recordingSeconds: number | null;
  markedForReview: boolean;
  revision: number;
}

interface Draft {
  answers: Record<string, AnswerState>;
  savedAt: string;
}

interface SectionView {
  id: string | null;
  name: string;
  instructions: string | null;
  durationMinutes: number | null;
  questionCount: number;
}

const draftKey = (id: string) => `prashnex:attempt:${id}`;

function examKindFromSlug(slug?: string | null): "gre" | "toefl" | "nec" | "generic" {
  if (slug?.startsWith("gre")) return "gre";
  if (slug?.startsWith("toefl")) return "toefl";
  if (slug?.startsWith("nec")) return "nec";
  return "generic";
}

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

const ExamButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    tone?: "primary" | "secondary" | "ghost" | "danger";
  }
>(function ExamButton({ tone = "secondary", className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 border px-4 text-[12px] font-semibold tracking-[0.01em] transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--exam-accent)] focus-visible:ring-offset-1",
        "disabled:cursor-not-allowed disabled:opacity-40",
        tone === "primary" &&
          "border-[var(--exam-accent)] bg-[var(--exam-accent)] text-white hover:bg-[var(--exam-accent-dark)] hover:border-[var(--exam-accent-dark)]",
        tone === "secondary" &&
          "border-[#b9b9b3] bg-[#f7f7f3] text-[#1f2937] hover:bg-[#ecece6]",
        tone === "ghost" &&
          "border-transparent bg-transparent text-[var(--exam-accent)] hover:bg-[#f0f4f9]",
        tone === "danger" &&
          "border-[#b3261e]/50 bg-white text-[#b3261e] hover:bg-[#fdf1f0]",
        className,
      )}
      {...props}
    />
  );
});

function ExamCalculator({
  label,
  closeLabel,
  onClose,
}: {
  label: string;
  closeLabel: string;
  onClose: () => void;
}) {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [replace, setReplace] = useState(true);
  const [memory, setMemory] = useState<number | null>(null);
  const pressRef = useRef<(key: string) => void>(() => undefined);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const format = (value: number) =>
    Number.isFinite(value) ? String(Number(value.toPrecision(12))) : "Error";

  function compute(a: number, b: number, op: string): number {
    if (op === "+") return a + b;
    if (op === "−") return a - b;
    if (op === "×") return a * b;
    if (op === "÷") return b === 0 ? Number.NaN : a / b;
    return b;
  }

  function digit(value: string) {
    setDisplay(replace ? value : display === "0" ? value : `${display}${value}`.slice(0, 15));
    setReplace(false);
  }

  function decimal() {
    if (replace) {
      setDisplay("0.");
      setReplace(false);
    } else if (!display.includes(".")) {
      setDisplay(`${display}.`);
    }
  }

  function sign() {
    setDisplay(display.startsWith("-") ? display.slice(1) : display === "0" ? "0" : `-${display}`);
  }

  function percent() {
    setDisplay(format(Number(display) / 100));
    setReplace(true);
  }

  function clearAll() {
    setDisplay("0");
    setStored(null);
    setOperator(null);
    setReplace(true);
  }

  function backspace() {
    if (replace) return;
    const next = display.length > 1 ? display.slice(0, -1) : "0";
    setDisplay(next === "-" ? "0" : next);
    if (next === "0" || next === "-") setReplace(true);
  }

  function memoryClear() {
    setMemory(null);
  }

  function memoryRecall() {
    if (memory === null) return;
    setDisplay(format(memory));
    setReplace(true);
  }

  function memoryAdd() {
    const value = Number(display);
    if (!Number.isFinite(value)) return;
    setMemory((current) => (current === null ? value : current + value));
    setReplace(true);
  }

  function choose(next: string) {
    const value = Number(display);
    if (stored !== null && operator && !replace) {
      const result = compute(stored, value, operator);
      setStored(result);
      setDisplay(format(result));
    } else {
      setStored(value);
    }
    setOperator(next);
    setReplace(true);
  }

  function equals() {
    if (stored === null || !operator) return;
    const result = compute(stored, Number(display), operator);
    setDisplay(format(result));
    setStored(null);
    setOperator(null);
    setReplace(true);
  }

  function press(key: string) {
    if (/^[0-9]$/.test(key)) return digit(key);
    if (key === ".") return decimal();
    if (key === "C") return clearAll();
    if (key === "±") return sign();
    if (key === "%") return percent();
    if (key === "=") return equals();
    if (key === "MC") return memoryClear();
    if (key === "MR") return memoryRecall();
    if (key === "M+") return memoryAdd();
    if (key === "⌫") return backspace();
    return choose(key);
  }
  pressRef.current = press;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      const map: Record<string, string> = {
        "*": "×",
        x: "×",
        X: "×",
        "/": "÷",
        "-": "−",
        "+": "+",
        Enter: "=",
        "=": "=",
        Backspace: "⌫",
        Delete: "C",
        Escape: "C",
      };
      const mapped = /^[0-9.]$/.test(event.key) ? event.key : map[event.key];
      if (!mapped) return;
      event.preventDefault();
      pressRef.current(mapped);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const keys = [
    ["C", "⌫", "%", "÷"],
    ["7", "8", "9", "×"],
    ["4", "5", "6", "−"],
    ["1", "2", "3", "+"],
    ["0", ".", "±", "="],
  ];
  const memoryKeys = ["MC", "MR", "M+"];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0f172a]/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="calculator-title"
        className="w-full max-w-[290px] border border-[#cfcfc8] bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.6)]"
      >
        <header className="flex items-center justify-between bg-[var(--exam-bar)] px-3 py-2 text-white">
          <h2 id="calculator-title" className="text-[12px] font-bold tracking-[0.04em]">
            {label}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="grid size-6 place-items-center border border-white/35 text-[11px] text-white/85 hover:bg-white/10"
          >
            ✕
          </button>
        </header>
        <div className="border-b border-[#dcdcd5] bg-[#111827] px-3 py-3 text-right">
          <p className="flex h-3.5 items-center justify-end gap-1.5 text-[10px] text-white/55">
            {memory !== null ? (
              <span className="border border-white/30 px-1 text-[9px] font-bold text-white/80">M</span>
            ) : null}
            <span>
              {stored !== null && operator ? `${format(stored)} ${operator}` : ""}
            </span>
          </p>
          <p
            aria-live="polite"
            className="truncate font-mono text-[26px] leading-tight tabular-nums text-white"
          >
            {display}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-px border-b border-[#dcdcd5] bg-[#dcdcd5]">
          {memoryKeys.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => press(key)}
              disabled={memory === null && key !== "M+"}
              className="h-8 bg-[#eef1f5] text-[11px] font-semibold text-[#374151] transition-colors hover:bg-[#e2e6ec] disabled:opacity-45"
            >
              {key}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-px bg-[#dcdcd5]">
          {keys.flat().map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => press(key)}
              className={cn(
                "h-10 bg-[#f7f7f3] text-[14px] font-semibold text-[#1f2937] transition-colors hover:bg-[#ecece6]",
                ["÷", "×", "−", "+", "="].includes(key) &&
                  "bg-[#e8eef7] text-[#1e5aa8] hover:bg-[#dbe6f4]",
              )}
            >
              {key}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 7.5V12l3 1.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * TOEFL listening items ship with pre-generated audio files named by public id.
 * Split the stem into the spoken script and the question so the runner can play the audio
 * while the question stays visible and the transcript is available on demand.
 */
function parseListeningStem(stem: string): {
  intro: string | null;
  script: string;
  question: string;
} | null {
  const trimmed = stem.trim();
  // Extra listening items use "Script — ..." paragraphs with the question at the end.
  if (trimmed.startsWith("Script —")) {
    const body = trimmed.replace(/^Script —\s*/, "").trim();
    const chooseReply = body.match(/^(.*?)\s*Choose the most appropriate reply\.?$/i);
    if (chooseReply && chooseReply[1].trim()) {
      return {
        intro: null,
        script: chooseReply[1].trim(),
        question: "Choose the most appropriate reply.",
      };
    }
    const split = body.match(
      /^(.*)(\s+(?:What|Why|How|Which|When|Where|Who|Whom|Whose)\b[^?]*\?)\s*$/,
    );
    if (split && split[1].trim()) {
      return { intro: null, script: split[1].trim(), question: split[2].trim() };
    }
    return null;
  }
  if (!/^Listen to/i.test(trimmed)) return null;
  const blocks = trimmed
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (blocks.length < 2) return null;
  const first = blocks[0];
  const last = blocks[blocks.length - 1];
  const looksLikeQuestion =
    /\?$/.test(last) || /^(What|Why|How|Which|When|Where|Who|Whom|Whose)\b/i.test(last);
  if (blocks.length >= 3 && looksLikeQuestion) {
    return {
      intro: first,
      script: blocks.slice(1, -1).join("\n\n"),
      question: last,
    };
  }
  if (blocks.length === 2) {
    return { intro: null, script: blocks[1], question: first };
  }
  return { intro: null, script: blocks.slice(1).join("\n\n"), question: first };
}

function ListeningPrompt({
  stem,
  publicId,
  dict,
}: {
  stem: string;
  publicId: string;
  dict: Dictionary;
}) {
  const parsed = useMemo(() => parseListeningStem(stem), [stem]);
  const src = useMemo(() => toeflAudioSrc("listening", publicId), [publicId]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audioRef.current = null;
    }
    setSpeaking(false);
  }, []);

  useEffect(() => {
    stop();
    setShowTranscript(false);
    setUnsupported(false);
    return stop;
  }, [publicId, stop]);

  if (!parsed) return null;

  function play() {
    if (!src || typeof Audio === "undefined") {
      setUnsupported(true);
      setShowTranscript(true);
      return;
    }
    stop();
    const audio = new Audio(src);
    audio.preload = "auto";
    audioRef.current = audio;
    audio.onended = () => {
      audioRef.current = null;
      setSpeaking(false);
    };
    audio.onerror = () => {
      audioRef.current = null;
      setSpeaking(false);
      setUnsupported(true);
      setShowTranscript(true);
    };
    setSpeaking(true);
    void audio.play().catch(() => {
      audioRef.current = null;
      setSpeaking(false);
      setUnsupported(true);
      setShowTranscript(true);
    });
  }

  return (
    <div>
      <h2 className="text-[15px] leading-7 text-[#111827] sm:text-[16px]">{parsed.question}</h2>
      <div className="mt-4 border border-[#d6d6cf] bg-[#fafaf7] p-3.5 sm:p-4">
        {parsed.intro && parsed.intro !== parsed.question ? (
          <p className="text-[12px] leading-5 text-[#4b5563]">{parsed.intro}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={speaking ? stop : play}
            className="inline-flex h-9 items-center justify-center gap-1.5 border border-[var(--exam-accent)] bg-[var(--exam-accent)] px-3.5 text-[12px] font-semibold text-white transition-colors hover:border-[var(--exam-accent-dark)] hover:bg-[var(--exam-accent-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--exam-accent)] focus-visible:ring-offset-1"
          >
            <span aria-hidden="true">{speaking ? "■" : "▶"}</span>
            {speaking ? dict.runner.stopAudio : dict.runner.playAudio}
          </button>
          <button
            type="button"
            onClick={() => setShowTranscript((current) => !current)}
            aria-expanded={showTranscript}
            className="inline-flex h-9 items-center justify-center border border-[#b9b9b3] bg-[#f7f7f3] px-3.5 text-[12px] font-semibold text-[#1f2937] transition-colors hover:bg-[#ecece6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--exam-accent)] focus-visible:ring-offset-1"
          >
            {showTranscript ? dict.runner.hideTranscript : dict.runner.showTranscript}
          </button>
        </div>
        {unsupported ? (
          <p role="status" className="mt-2 text-[11px] text-[#8a5a1f]">
            {dict.runner.audioUnsupported}
          </p>
        ) : null}
        {showTranscript ? (
          <p className="mt-3 whitespace-pre-line border-t border-[#e7e7e1] pt-3 text-[13px] leading-6 text-[#374151]">
            {parsed.script}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function TestRunner({
  attemptId,
  locale,
  dict,
}: {
  attemptId: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<AttemptDto | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [index, setIndex] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(0);
  const [offline, setOffline] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [reviewOpen, setReviewOpen] = useState(false);
  const [endSectionOpen, setEndSectionOpen] = useState(false);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [sectionStarts, setSectionStarts] = useState<Record<string, number>>({});

  const answersRef = useRef<Record<string, AnswerState>>({});
  const dirtyRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const autoSubmittedRef = useRef(false);
  const advancedSectionsRef = useRef<Set<string>>(new Set());
  const sectionClockLoadedRef = useRef(false);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await apiFetch<AttemptDto>(`/attempts/${attemptId}`);
        if (!active) return;
        if (data.status !== "IN_PROGRESS") {
          router.replace(`/${locale}/results/${attemptId}`);
          return;
        }
        const serverAnswers: Record<string, AnswerState> = {};
        for (const question of data.questions) {
          serverAnswers[question.attemptQuestionId] = {
            selectedOptionId: question.selectedOptionId,
            responseText: question.responseText,
            recordingSeconds: question.recordingSeconds,
            markedForReview: question.markedForReview,
            revision: question.revision,
          };
        }

        try {
          const raw = window.localStorage.getItem(draftKey(attemptId));
          if (raw) {
            const draft = JSON.parse(raw) as Draft;
            for (const [questionId, answer] of Object.entries(draft.answers)) {
              const server = serverAnswers[questionId];
              if (!server) continue;
              if (answer.revision > server.revision) {
                serverAnswers[questionId] = answer;
                dirtyRef.current.add(questionId);
              }
            }
          }
        } catch {
          // A corrupt draft must never block the attempt.
        }

        setAttempt(data);
        setAnswers(serverAnswers);
        setOffline(!navigator.onLine);
      } catch (caught) {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          router.replace(`/${locale}/sign-in?returnTo=/${locale}/practice/session/${attemptId}`);
          return;
        }
        setLoadError(dict.runner.notFound);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [attemptId]);

  useEffect(() => {
    if (!attempt) return;
    try {
      window.localStorage.setItem(
        draftKey(attemptId),
        JSON.stringify({ answers, savedAt: new Date().toISOString() } satisfies Draft),
      );
    } catch {
      // Storage can be unavailable (private mode); server autosave still applies.
    }
  }, [answers, attempt, attemptId]);

  const question = attempt?.questions[index];

  const sections = useMemo<SectionView[]>(() => {
    if (!attempt) return [];
    if (attempt.sections.length > 0) {
      return attempt.sections.map((section) => ({
        id: section.id,
        name: section.name,
        instructions: section.instructions,
        durationMinutes: section.durationMinutes,
        questionCount: section.questionCount,
      }));
    }
    const grouped = new Map<string | null, SectionView>();
    for (const item of attempt.questions) {
      if (grouped.has(item.sectionId)) continue;
      grouped.set(item.sectionId, {
        id: item.sectionId,
        name: item.sectionId ? item.topic.name : dict.runner.practiceMode,
        instructions: null,
        durationMinutes: null,
        questionCount: 0,
      });
    }
    return [...grouped.values()];
  }, [attempt, dict.runner.practiceMode]);

  const activeSection = useMemo(
    () => sections.find((section) => section.id === question?.sectionId) ?? sections[0] ?? null,
    [sections, question?.sectionId],
  );

  const sectionIndex = activeSection
    ? Math.max(
        0,
        sections.findIndex((section) => section.id === activeSection.id),
      )
    : 0;

  const exam = examKindFromSlug(attempt?.template?.slug);
  const listeningLocked =
    exam === "toefl" && (activeSection?.name ?? "").toLowerCase().includes("listening");

  const sectionQuestions = useMemo(() => {
    if (!attempt) return [];
    if (!activeSection) return attempt.questions;
    const scoped = attempt.questions.filter(
      (item) => item.sectionId === activeSection.id,
    );
    return scoped.length > 0 ? scoped : attempt.questions;
  }, [attempt, activeSection]);

  const sectionPosition = sectionQuestions.findIndex(
    (item) => item.attemptQuestionId === question?.attemptQuestionId,
  );

  const counts = useMemo(() => {
    const values = Object.values(answers);
    const answered = values.filter(
      (answer) =>
        answer.selectedOptionId !== null ||
        Boolean(answer.responseText?.trim()) ||
        answer.recordingSeconds !== null,
    ).length;
    const marked = values.filter((answer) => answer.markedForReview).length;
    const total = attempt?.questions.length ?? 0;
    return { answered, marked, unanswered: total - answered, total };
  }, [answers, attempt]);

  const globalRemaining =
    attempt?.expiresAt !== null && attempt?.expiresAt !== undefined
      ? Math.max(0, Math.floor((Date.parse(attempt.expiresAt) - now) / 1000))
      : null;

  const sectionKey = activeSection?.id ?? "practice";
  const sectionRemaining = useMemo(() => {
    if (!attempt || !activeSection?.durationMinutes) return null;
    const startedAt = sectionStarts[sectionKey];
    if (!startedAt) return null;
    const spent = Math.floor((now - startedAt) / 1000);
    return Math.max(0, activeSection.durationMinutes * 60 - spent);
  }, [attempt, activeSection, sectionKey, sectionStarts, now]);

  const remaining = sectionRemaining ?? globalRemaining;
  const expired = globalRemaining !== null && globalRemaining <= 0;
  const hasNextSection = sectionIndex < sections.length - 1;

  const goToSectionPosition = useCallback(
    (position: number) => {
      const target = sectionQuestions[position];
      if (!target || !attempt) return;
      const globalIndex = attempt.questions.indexOf(target);
      if (globalIndex >= 0) setIndex(globalIndex);
      setReviewOpen(false);
    },
    [attempt, sectionQuestions],
  );

  const openNextSection = useCallback(() => {
    if (!attempt) return;
    const nextSection = sections[sectionIndex + 1];
    if (!nextSection) return;
    const target = attempt.questions.find((item) => item.sectionId === nextSection.id);
    if (!target) return;
    setIndex(attempt.questions.indexOf(target));
    setSectionStarts((current) => {
      const key = nextSection.id ?? `section-${sectionIndex + 1}`;
      return current[key] ? current : { ...current, [key]: Date.now() };
    });
    setReviewOpen(false);
    setEndSectionOpen(false);
    setDirectionsOpen(false);
  }, [attempt, sections, sectionIndex]);

  const saveAnswer = useCallback(
    async (attemptQuestionId: string) => {
      const answer = answersRef.current[attemptQuestionId];
      if (!answer) return;
      const revision = answer.revision;
      setSaving((current) => current + 1);
      try {
        await apiFetch(`/attempts/${attemptId}/answers/${attemptQuestionId}`, {
          method: "PUT",
          keepalive: true,
          body: JSON.stringify({
            selectedOptionId: answer.selectedOptionId,
            responseText: answer.responseText,
            recordingSeconds: answer.recordingSeconds,
            markedForReview: answer.markedForReview,
            revision,
            confidence: null,
          }),
        });
        if (answersRef.current[attemptQuestionId]?.revision === revision) {
          dirtyRef.current.delete(attemptQuestionId);
        }
        setSaveError(false);
        setOffline(!navigator.onLine);
      } catch {
        setSaveError(true);
        setOffline(!navigator.onLine);
      } finally {
        setSaving((current) => Math.max(0, current - 1));
      }
    },
    [attemptId],
  );

  const scheduleSave = useCallback(
    (attemptQuestionId: string) => {
      dirtyRef.current.add(attemptQuestionId);
      const existing = timersRef.current.get(attemptQuestionId);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        void saveAnswer(attemptQuestionId);
      }, 350);
      timersRef.current.set(attemptQuestionId, timer);
    },
    [saveAnswer],
  );

  function updateAnswer(
    attemptQuestionId: string,
    update: Partial<
      Pick<
        AnswerState,
        "selectedOptionId" | "markedForReview" | "responseText" | "recordingSeconds"
      >
    >,
  ) {
    setAnswers((current) => {
      const previous = current[attemptQuestionId] ?? {
        selectedOptionId: null,
        responseText: null,
        recordingSeconds: null,
        markedForReview: false,
        revision: 0,
      };
      const next = { ...previous, ...update, revision: previous.revision + 1 };
      answersRef.current = { ...current, [attemptQuestionId]: next };
      return answersRef.current;
    });
    scheduleSave(attemptQuestionId);
  }

  const submit = useCallback(
    async (automatic: boolean) => {
      if (submitting) return;
      if (automatic && autoSubmittedRef.current) return;
      setSubmitting(true);
      setSubmitError(null);
      if (automatic) autoSubmittedRef.current = true;

      for (const timer of timersRef.current.values()) clearTimeout(timer);
      timersRef.current.clear();

      try {
        await Promise.all([...dirtyRef.current].map((questionId) => saveAnswer(questionId)));
        await apiFetch(`/attempts/${attemptId}/submit`, {
          method: "POST",
          body: JSON.stringify({ confirm: true }),
        });
        router.replace(`/${locale}/results/${attemptId}`);
        router.refresh();
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 409) {
          router.replace(`/${locale}/results/${attemptId}`);
          return;
        }
        setSubmitError(
          automatic
            ? `${dict.runner.timeUp} ${dict.common.retry}`
            : caught instanceof ApiError
              ? caught.message
              : dict.common.error,
        );
        setSubmitting(false);
        setConfirmOpen(false);
      }
    },
    [attemptId, dict, locale, router, saveAnswer, submitting],
  );

  useEffect(() => {
    if (!attempt) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [attempt]);

  // Each section runs on its own clock, like the real test. The start time is kept in
  // localStorage so a refresh mid-section does not hand the learner a fresh clock.
  useEffect(() => {
    if (!attempt || sectionClockLoadedRef.current) return;
    sectionClockLoadedRef.current = true;
    const storageKey = `prashnex:attempt:${attemptId}:sections`;
    let stored: Record<string, number> = {};
    try {
      stored = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}") as Record<string, number>;
    } catch {
      stored = {};
    }
    const firstKey = attempt.questions[0]?.sectionId ?? "practice";
    if (typeof stored[firstKey] !== "number") {
      const started = Date.parse(attempt.startedAt);
      const fresh = Number.isFinite(started) && Date.now() - started < 120_000;
      stored[firstKey] = fresh ? started : Date.now();
    }
    setSectionStarts(stored);
  }, [attempt, attemptId]);

  useEffect(() => {
    if (Object.keys(sectionStarts).length === 0) return;
    try {
      window.localStorage.setItem(
        `prashnex:attempt:${attemptId}:sections`,
        JSON.stringify(sectionStarts),
      );
    } catch {
      // Storage can be unavailable; the clock still works for this tab.
    }
  }, [attemptId, sectionStarts]);

  useEffect(() => {
    if (expired && attempt?.status === "IN_PROGRESS") {
      void submit(true);
    }
  }, [expired, attempt?.status, submit]);

  // Official behaviour: when a section clock reaches zero, the test moves on to the next
  // section on its own. The final section falls through to the overall attempt expiry.
  useEffect(() => {
    if (!attempt || sectionRemaining === null || sectionRemaining > 0) return;
    if (!activeSection || !hasNextSection) return;
    const key = activeSection.id ?? `section-${sectionIndex}`;
    if (advancedSectionsRef.current.has(key)) return;
    advancedSectionsRef.current.add(key);
    openNextSection();
    setDirectionsOpen(true);
  }, [
    activeSection,
    attempt,
    hasNextSection,
    openNextSection,
    sectionIndex,
    sectionRemaining,
  ]);

  // When the final section clock reaches zero, submit the attempt automatically.
  useEffect(() => {
    if (!attempt || attempt.status !== "IN_PROGRESS") return;
    if (sectionRemaining !== null && sectionRemaining <= 0 && !hasNextSection) {
      void submit(true);
    }
  }, [attempt, hasNextSection, sectionRemaining, submit]);

  useEffect(() => {
    function onOnline() {
      setOffline(false);
      void Promise.all([...dirtyRef.current].map((questionId) => saveAnswer(questionId)));
    }
    function onOffline() {
      setOffline(true);
    }
    function flushDirty() {
      if (dirtyRef.current.size > 0) {
        void Promise.all([...dirtyRef.current].map((questionId) => saveAnswer(questionId)));
      }
    }
    function onVisibility() {
      if (document.visibilityState === "hidden") flushDirty();
      if (!attempt?.integrityEnabled || attempt.status !== "IN_PROGRESS") return;
      void apiFetch(`/attempts/${attemptId}/events`, {
        method: "POST",
        body: JSON.stringify({
          type: document.visibilityState === "hidden" ? "tab_blur" : "tab_focus",
          occurredAt: new Date().toISOString(),
        }),
      }).catch(() => undefined);
    }
    function onPageHide() {
      flushDirty();
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      flushDirty();
      if (dirtyRef.current.size > 0 || saving > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [attempt?.integrityEnabled, attempt?.status, attemptId, saveAnswer, saving]);

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current.values()) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (confirmOpen) confirmButtonRef.current?.focus();
  }, [confirmOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (confirmOpen || reviewOpen || directionsOpen || endSectionOpen || !attempt || !question)
        return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      if (event.key === "ArrowLeft") {
        if (!listeningLocked) goToSectionPosition(Math.max(0, sectionPosition - 1));
      } else if (event.key === "ArrowRight") {
        if (sectionPosition < sectionQuestions.length - 1) {
          goToSectionPosition(sectionPosition + 1);
        }
      } else if (/^[1-6]$/.test(event.key)) {
        const option = question.options[Number(event.key) - 1];
        if (option) {
          updateAnswer(question.attemptQuestionId, { selectedOptionId: option.id });
        }
      } else if (event.key.toLowerCase() === "m" && !listeningLocked) {
        const current = answers[question.attemptQuestionId];
        updateAnswer(question.attemptQuestionId, {
          markedForReview: !(current?.markedForReview ?? false),
        });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    answers,
    attempt,
    confirmOpen,
    directionsOpen,
    endSectionOpen,
    goToSectionPosition,
    listeningLocked,
    question,
    reviewOpen,
    sectionPosition,
    sectionQuestions.length,
  ]);

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="border border-[#d8d8d2] bg-white p-6">
          <p className="text-sm font-semibold text-[#b3261e]">{loadError}</p>
          <Link href={`/${locale}/dashboard`} className="mt-3 inline-block text-sm underline">
            {dict.common.backToDashboard}
          </Link>
        </div>
      </div>
    );
  }

  if (!attempt || !question) {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <div className="flex flex-col items-center gap-4">
          <StudyLoader className="size-10" />
          <p className="text-sm text-ink-muted" role="status">
            {dict.runner.loading}
          </p>
        </div>
      </div>
    );
  }

  const currentAnswer = answers[question.attemptQuestionId] ?? {
    selectedOptionId: null,
    responseText: null,
    recordingSeconds: null,
    markedForReview: false,
    revision: 0,
  };
  const examVars = {
    "--exam-accent": exam === "toefl" ? "#0072bc" : exam === "nec" ? "#8f1d3a" : "#1e5aa8",
    "--exam-accent-dark": exam === "toefl" ? "#005c98" : exam === "nec" ? "#72162e" : "#174a8b",
    "--exam-bar": exam === "toefl" ? "#0b3f63" : exam === "nec" ? "#4a1024" : "#1f2f4d",
  } as CSSProperties;
  const timerWarning = remaining !== null && remaining <= 300;
  const listeningPrompt =
    exam === "toefl" && question.kind === "MCQ" ? parseListeningStem(question.stem) : null;
  const showCalculator =
    exam === "gre" && Boolean(activeSection?.name.toLowerCase().includes("quantitative"));
  const answeredInSection = sectionQuestions.filter((item) => {
    const answer = answers[item.attemptQuestionId];
    return Boolean(
      answer &&
        (answer.selectedOptionId !== null ||
          answer.responseText?.trim() ||
          answer.recordingSeconds !== null),
    );
  }).length;
  const statusLabel = saving > 0 ? dict.runner.saving : saveError ? dict.runner.saveError : dict.runner.saved;

  return (
    <div
      className="flex min-h-dvh flex-col bg-[#f1f1ed] text-[#111827]"
      style={{ ...examVars, fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif" }}
    >
      <header className="sticky top-0 z-30">
        <div className="bg-[var(--exam-bar)] text-white">
          <div className="mx-auto flex h-11 w-full max-w-[1180px] items-center gap-3 px-4">
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-bold tracking-[0.16em]">
                {exam === "gre"
                  ? "GRE"
                  : exam === "toefl"
                    ? "TOEFL iBT"
                    : exam === "nec"
                      ? "NEC License"
                      : "PRASHNEX"}
              </span>
              <span className="hidden text-[10px] uppercase tracking-[0.16em] text-white/65 sm:inline">
                {exam === "gre"
                  ? "General Test"
                  : exam === "toefl"
                    ? "Practice Test"
                    : exam === "nec"
                      ? "Licence Exam"
                      : dict.runner.practiceMode}
              </span>
            </div>
            <span className="h-4 w-px bg-white/25" aria-hidden="true" />
            <p className="min-w-0 truncate text-[11.5px] text-white/85">
              {attempt.template?.name ?? dict.runner.practiceMode}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={submitting}
                className="h-7 border border-white/35 px-2.5 text-[11px] font-semibold text-white/90 transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                {dict.runner.submit}
              </button>
            </div>
          </div>
        </div>

        <div className="border-b border-[#cfcfc8] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
          <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2">
            <div className="min-w-0">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]">
                {sections.length > 1
                  ? t(dict.runner.sectionOf, {
                      current: sectionIndex + 1,
                      total: sections.length,
                    })
                  : dict.runner.practiceMode}
              </p>
              <div className="flex items-center gap-2">
                <h1 className="max-w-[42ch] truncate text-[14px] font-bold text-[#111827]">
                  {activeSection?.name ?? dict.runner.practiceMode}
                </h1>
                {activeSection?.instructions ? (
                  <button
                    type="button"
                    onClick={() => setDirectionsOpen(true)}
                    className="text-[11px] font-semibold text-[var(--exam-accent)] underline underline-offset-2 hover:text-[var(--exam-accent-dark)]"
                  >
                    {dict.runner.directions}
                  </button>
                ) : null}
              </div>
            </div>

            <span className="hidden h-8 w-px bg-[#e4e4de] sm:block" aria-hidden="true" />

            <p className="text-[11.5px] font-semibold text-[#4b5563]">
              {t(dict.runner.questionOf, {
                current: Math.max(0, sectionPosition) + 1,
                total: sectionQuestions.length,
              })}
            </p>

            <div className="ml-auto flex items-center gap-3">
              <span
                aria-live="polite"
                className="hidden text-[10.5px] text-[#6b7280] md:inline"
              >
                {statusLabel}
              </span>
              <div
                className={cn(
                  "flex items-center gap-2 border px-3 py-1",
                  timerWarning
                    ? "border-[#b3261e]/40 bg-[#fdf3f2]"
                    : "border-[#d5d5ce] bg-[#fbfbf8]",
                )}
              >
                <ClockIcon
                  className={cn("size-4", timerWarning ? "text-[#b3261e]" : "text-[#4b5563]")}
                />
                <div>
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                    {remaining === null ? dict.runner.untimed : dict.runner.timeRemaining}
                  </p>
                  {remaining !== null ? (
                    <p
                      role="timer"
                      aria-label={`${dict.runner.timeRemaining} ${formatDuration(remaining)}`}
                      className={cn(
                        "font-mono text-[17px] leading-none tabular-nums tracking-[0.02em]",
                        timerWarning ? "text-[#b3261e]" : "text-[#111827]",
                      )}
                    >
                      {formatDuration(remaining)}
                    </p>
                  ) : (
                    <p className="text-[13px] leading-none text-[#4b5563]">—</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {offline || saveError ? (
          <div className="border-b border-[#b47c32]/30 bg-[#fdf6e8] px-4 py-1.5 text-center text-[11px] font-medium text-[#8a5a1f]">
            {offline ? dict.runner.offline : dict.runner.saveError}
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-[1180px] flex-1 px-3 py-4 sm:px-4 sm:py-6">
        <article className="min-w-0 flex-1 border border-[#d6d6cf] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2 sm:px-6">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6b7280]">
              {activeSection?.name ?? dict.runner.practiceMode}
            </span>
            <span className="flex items-center gap-3">
              {showCalculator ? (
                <button
                  type="button"
                  onClick={() => setCalculatorOpen(true)}
                  className="border border-[#c9c9c2] bg-white px-2 py-1 text-[10.5px] font-semibold text-[var(--exam-accent)] hover:bg-[#eef4fb]"
                >
                  {dict.runner.calculator}
                </button>
              ) : null}
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9ca3af]">
                {question.topic.name} · {question.difficulty.toLowerCase()}
              </span>
            </span>
          </div>

          <div className="max-w-[860px] px-4 py-5 sm:px-8 sm:py-7">
            {listeningPrompt && question.language === "en" ? (
              <ListeningPrompt stem={question.stem} publicId={question.publicId} dict={dict} />
            ) : (
              <h2
                className="whitespace-pre-line text-[15px] leading-7 text-[#111827] sm:text-[16px] sm:leading-7"
                lang={question.language}
              >
                {question.stem}
              </h2>
            )}

            {question.assets.length > 0 ? (
              <div className="mt-4 space-y-3">
                {question.assets.map((asset) =>
                  asset.url ? (
                    <figure key={asset.id}>
                      {/* Signed Supabase URL; the browser never receives storage credentials. */}
                      <img
                        src={asset.url}
                        alt={asset.altText}
                        width={asset.width ?? undefined}
                        height={asset.height ?? undefined}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="max-h-80 w-auto max-w-full border border-[#d6d6cf] bg-white object-contain"
                      />
                    </figure>
                  ) : null,
                )}
              </div>
            ) : null}

            {question.kind === "SPEAKING" ? (
              <SpeakingTask
                key={question.attemptQuestionId}
                question={question}
                dict={dict}
                value={{
                  responseText: currentAnswer.responseText,
                  recordingSeconds: currentAnswer.recordingSeconds,
                }}
                onChange={(update) => updateAnswer(question.attemptQuestionId, update)}
              />
            ) : question.kind === "WRITING" ? (
              <WritingTask
                key={question.attemptQuestionId}
                question={question}
                dict={dict}
                value={{
                  responseText: currentAnswer.responseText,
                  recordingSeconds: currentAnswer.recordingSeconds,
                }}
                onChange={(update) => updateAnswer(question.attemptQuestionId, update)}
              />
            ) : (
              <div
                role="radiogroup"
                aria-label={t(dict.runner.questionOf, {
                  current: Math.max(0, sectionPosition) + 1,
                  total: sectionQuestions.length,
                })}
                className="mt-5 space-y-2"
              >
                {question.options.map((option, optionIndex) => {
                  const selected = currentAnswer.selectedOptionId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        updateAnswer(question.attemptQuestionId, { selectedOptionId: option.id })
                      }
                      className={cn(
                        "flex w-full items-start gap-3 border px-3.5 py-3 text-left transition-colors duration-150",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--exam-accent)] focus-visible:ring-offset-1",
                        selected
                          ? "border-[var(--exam-accent)] bg-[#eef4fb]"
                          : "border-[#c9c9c2] bg-white hover:border-[#8fa6c2] hover:bg-[#f8fafc]",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-[3px] grid size-[18px] shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                          selected
                            ? "border-[var(--exam-accent)] bg-[var(--exam-accent)] text-white"
                            : "border-[#9a9a92] bg-white text-[#4b5563]",
                        )}
                        aria-hidden="true"
                      >
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span className="text-[14px] leading-6 text-[#111827]">{option.text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {question.kind === "MCQ" ? (
              <p className="mt-3 text-[11px] text-[#6b7280]">
                {listeningLocked ? dict.runner.listeningNoBack : dict.runner.keyboardHint}
              </p>
            ) : null}

            <div className="mt-7 border-t border-[#e7e7e1] pt-4">
              <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#6b7280]">
                {dict.runner.studyTools}
              </p>
              <SavedQuestionActions
                key={question.attemptQuestionId}
                questionId={question.questionId}
                initialBookmarked={question.bookmarked}
                initialNote={question.note}
                labels={dict.saved}
              />
            </div>
          </div>
        </article>
      </div>

      <footer className="sticky bottom-0 z-20 border-t border-[#cfcfc8] bg-[#fbfbf8]/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center gap-2 px-4 py-2">
          {listeningLocked ? (
            <p className="text-[11.5px] font-medium text-[#6b7280]">
              {dict.runner.listeningNoBack}
            </p>
          ) : (
            <label className="flex cursor-pointer select-none items-center gap-2 text-[11.5px] font-semibold text-[#374151]">
              <input
                type="checkbox"
                checked={currentAnswer.markedForReview}
                onChange={() =>
                  updateAnswer(question.attemptQuestionId, {
                    markedForReview: !currentAnswer.markedForReview,
                  })
                }
                className="size-[15px] accent-[var(--exam-accent)]"
              />
              {currentAnswer.markedForReview ? dict.runner.marked : dict.runner.mark}
            </label>
          )}

          <div className="ml-auto flex items-center gap-2">
            <ExamButton
              onClick={() => goToSectionPosition(Math.max(0, sectionPosition - 1))}
              disabled={sectionPosition <= 0 || listeningLocked}
            >
              ← {dict.runner.previous}
            </ExamButton>
            <ExamButton tone="ghost" onClick={() => setReviewOpen(true)}>
              {dict.runner.reviewScreen}
            </ExamButton>
            <ExamButton
              tone="primary"
              onClick={() => {
                if (sectionPosition < sectionQuestions.length - 1) {
                  goToSectionPosition(sectionPosition + 1);
                } else {
                  setReviewOpen(true);
                }
              }}
            >
              {sectionPosition < sectionQuestions.length - 1
                ? `${dict.runner.next} →`
                : `${dict.runner.reviewScreen} →`}
            </ExamButton>
          </div>
        </div>
      </footer>

      {reviewOpen ? (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#0f172a]/45 p-3 sm:p-8">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-title"
            className="mx-auto w-full max-w-2xl border border-[#cfcfc8] bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.6)]"
          >
            <header className="flex items-start justify-between gap-3 border-b border-[#dcdcd5] bg-[#f6f6f2] px-5 py-3">
              <div>
                <h2 id="review-title" className="text-[14px] font-bold text-[#111827]">
                  {dict.runner.reviewScreen}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#4b5563]">
                  {activeSection?.name ?? dict.runner.practiceMode} ·{" "}
                  {t(dict.runner.questionOf, {
                    current: Math.max(0, sectionPosition) + 1,
                    total: sectionQuestions.length,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                aria-label={dict.common.close}
                className="grid size-7 place-items-center border border-[#c9c9c2] text-[13px] text-[#4b5563] hover:bg-[#ecece6]"
              >
                ✕
              </button>
            </header>

            <div className="px-5 py-4">
              <div className="mb-2 grid grid-cols-[72px_1fr_110px] gap-2 border-b border-[#dcdcd5] pb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                <span>{dict.runner.questionOf.split("{")[0].trim() || "#"}</span>
                <span>{dict.runner.status}</span>
                <span>{dict.runner.marked}</span>
              </div>
              <ul className="max-h-[52vh] divide-y divide-[#e7e7e1] overflow-y-auto border-y border-[#e7e7e1]">
                {sectionQuestions.map((item, itemIndex) => {
                  const answer = answers[item.attemptQuestionId];
                  const answered = Boolean(
                    answer &&
                      (answer.selectedOptionId !== null ||
                        answer.responseText?.trim() ||
                        answer.recordingSeconds !== null),
                  );
                  const marked = answer?.markedForReview ?? false;
                  const current = itemIndex === sectionPosition;
                  return (
                    <li key={item.attemptQuestionId}>
                      <button
                        type="button"
                        onClick={() => goToSectionPosition(itemIndex)}
                        disabled={listeningLocked && itemIndex < sectionPosition}
                        aria-current={current ? "step" : undefined}
                        className={cn(
                          "grid w-full grid-cols-[72px_1fr_110px] items-center gap-2 px-2 py-2 text-left text-[12px] transition-colors hover:bg-[#f2f6fb]",
                          current && "bg-[#eef4fb]",
                          listeningLocked &&
                            itemIndex < sectionPosition &&
                            "cursor-not-allowed opacity-45 hover:bg-transparent",
                        )}
                      >
                        <span className="font-semibold tabular-nums text-[#111827]">
                          {itemIndex + 1}.
                        </span>
                        <span
                          className={cn(
                            answered ? "text-[#1f4f3a]" : "text-[#6b7280]",
                            "flex items-center gap-1.5 font-medium",
                          )}
                        >
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              answered ? "bg-[#2f6b47]" : "border border-[#9a9a92] bg-white",
                            )}
                            aria-hidden="true"
                          />
                          {answered ? dict.runner.answered : dict.runner.unanswered}
                        </span>
                        <span className="text-[11px] font-semibold text-[#8a5a1f]">
                          {marked ? `● ${dict.runner.marked}` : "—"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[11px] text-[#4b5563]">
                {t(dict.runner.answeredCount, { count: answeredInSection })} ·{" "}
                {t(dict.runner.unansweredCount, {
                  count: sectionQuestions.length - answeredInSection,
                })}
              </p>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dcdcd5] bg-[#f9f9f5] px-5 py-3">
              <ExamButton tone="ghost" onClick={() => setReviewOpen(false)}>
                {dict.common.close}
              </ExamButton>
              <div className="flex flex-wrap gap-2">
                {hasNextSection ? (
                  <ExamButton
                    tone="primary"
                    onClick={() => {
                      if (exam === "toefl") {
                        setEndSectionOpen(true);
                        return;
                      }
                      openNextSection();
                    }}
                  >
                    {dict.runner.endSection} →
                  </ExamButton>
                ) : (
                  <ExamButton
                    tone="primary"
                    onClick={() => {
                      setReviewOpen(false);
                      setConfirmOpen(true);
                    }}
                  >
                    {dict.runner.submit}
                  </ExamButton>
                )}
              </div>
            </footer>
          </section>
        </div>
      ) : null}

      {directionsOpen ? (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#0f172a]/45 p-3 sm:p-8">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="directions-title"
            className="mx-auto w-full max-w-xl border border-[#cfcfc8] bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.6)]"
          >
            <header className="border-b border-[#dcdcd5] bg-[#f6f6f2] px-5 py-3">
              <h2 id="directions-title" className="text-[14px] font-bold text-[#111827]">
                {dict.runner.sectionDirections}
              </h2>
              <p className="mt-0.5 text-[11px] text-[#4b5563]">
                {activeSection?.name ?? dict.runner.practiceMode}
              </p>
            </header>
            <div className="px-5 py-4">
              <p className="whitespace-pre-line text-[13px] leading-6 text-[#1f2937]">
                {activeSection?.instructions ?? dict.runner.integrityNotice}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#e7e7e1] pt-3 text-[11px]">
                <div>
                  <dt className="uppercase tracking-[0.12em] text-[#6b7280]">Questions</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                    {sectionQuestions.length}
                  </dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.12em] text-[#6b7280]">
                    {dict.runner.timeRemaining}
                  </dt>
                  <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                    {activeSection?.durationMinutes
                      ? `${activeSection.durationMinutes} min`
                      : dict.runner.untimed}
                  </dd>
                </div>
              </dl>
              {attempt.integrityEnabled ? (
                <p className="mt-3 border-t border-[#e7e7e1] pt-3 text-[10.5px] leading-5 text-[#6b7280]">
                  {dict.runner.integrityNotice}
                </p>
              ) : null}
            </div>
            <footer className="flex justify-end border-t border-[#dcdcd5] bg-[#f9f9f5] px-5 py-3">
              <ExamButton tone="primary" onClick={() => setDirectionsOpen(false)}>
                {dict.common.close}
              </ExamButton>
            </footer>
          </section>
        </div>
      ) : null}

      {calculatorOpen ? (
        <ExamCalculator
          label={dict.runner.calculator}
          closeLabel={dict.common.close}
          onClose={() => setCalculatorOpen(false)}
        />
      ) : null}

      {endSectionOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0f172a]/50 p-4"
          onKeyDown={(event) => {
            if (event.key === "Escape") setEndSectionOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-section-title"
            className="w-full max-w-md border border-[#cfcfc8] bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.6)]"
          >
            <div className="border-b border-[#dcdcd5] bg-[#f6f6f2] px-5 py-3">
              <h2 id="end-section-title" className="text-[14px] font-bold text-[#111827]">
                {dict.runner.endSectionTitle}
              </h2>
            </div>
            <div className="px-5 py-4">
              <p className="text-[12.5px] leading-6 text-[#4b5563]">
                {dict.runner.endSectionBody}
              </p>
              {activeSection?.name ? (
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b7280]">
                  {activeSection.name} → {sections[sectionIndex + 1]?.name}
                </p>
              ) : null}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#dcdcd5] bg-[#f9f9f5] px-5 py-3">
              <ExamButton tone="secondary" onClick={() => setEndSectionOpen(false)}>
                {dict.common.cancel}
              </ExamButton>
              <ExamButton tone="primary" onClick={openNextSection}>
                {dict.runner.endSectionConfirm} →
              </ExamButton>
            </div>
          </div>
        </div>
      ) : null}

      {confirmOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0f172a]/50 p-4"
          onKeyDown={(event) => {
            if (event.key === "Escape") setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-title"
            className="w-full max-w-md border border-[#cfcfc8] bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.6)]"
          >
            <div className="border-b border-[#dcdcd5] bg-[#f6f6f2] px-5 py-3">
              <h2 id="submit-title" className="text-[14px] font-bold text-[#111827]">
                {dict.runner.submitTitle}
              </h2>
            </div>
            <div className="px-5 py-4">
              <p className="text-[12.5px] leading-6 text-[#4b5563]">{dict.runner.submitBody}</p>
              <ul className="mt-3 divide-y divide-[#e7e7e1] border-y border-[#e7e7e1] text-[12px]">
                <li className="flex items-center justify-between py-1.5">
                  <span>{dict.runner.answered}</span>
                  <span className="font-semibold tabular-nums">{counts.answered}</span>
                </li>
                <li className="flex items-center justify-between py-1.5">
                  <span>{dict.runner.unanswered}</span>
                  <span className="font-semibold tabular-nums">{counts.unanswered}</span>
                </li>
                <li className="flex items-center justify-between py-1.5">
                  <span>{dict.runner.marked}</span>
                  <span className="font-semibold tabular-nums">{counts.marked}</span>
                </li>
              </ul>
              {submitError ? (
                <p role="alert" className="mt-3 border border-[#b3261e]/30 bg-[#fdf3f2] px-3 py-2 text-[11.5px] text-[#b3261e]">
                  {submitError}
                </p>
              ) : null}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#dcdcd5] bg-[#f9f9f5] px-5 py-3">
              <ExamButton tone="secondary" onClick={() => setConfirmOpen(false)} disabled={submitting}>
                {dict.common.cancel}
              </ExamButton>
              <ExamButton
                ref={confirmButtonRef}
                tone="primary"
                onClick={() => void submit(false)}
                disabled={submitting}
              >
                {submitting ? dict.runner.submitting : dict.runner.confirmSubmit}
              </ExamButton>
            </div>
          </div>
        </div>
      ) : null}

      {submitting ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-white/70 backdrop-blur-sm">
          <p className="text-sm font-medium text-[#111827]" role="status">
            {dict.runner.submitting}
          </p>
        </div>
      ) : null}
    </div>
  );
}
