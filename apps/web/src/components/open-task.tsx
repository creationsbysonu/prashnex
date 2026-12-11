"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t, type Dictionary } from "@/i18n";
import type { RunnerQuestion } from "@/lib/types";

interface OpenValue {
  responseText: string | null;
  recordingSeconds: number | null;
}

function formatSeconds(total: number): string {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

const actionBase =
  "inline-flex h-9 items-center justify-center border px-3.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5aa8] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40";
const actionPrimary =
  "border-[#1e5aa8] bg-[#1e5aa8] text-white hover:border-[#174a8b] hover:bg-[#174a8b]";
const actionSecondary =
  "border-[#b9b9b3] bg-[#f7f7f3] text-[#1f2937] hover:bg-[#ecece6]";
const actionGhost = "border-transparent text-[#1e5aa8] hover:bg-[#eef4fb]";
const actionDanger = "border-[#993b33] bg-[#993b33] text-white hover:bg-[#bf574c]";

/** Speaking task: microphone permission, optional camera check, timed recording and playback. */
export function SpeakingTask({
  question,
  dict,
  value,
  onChange,
}: {
  question: RunnerQuestion;
  dict: Dictionary;
  value: OpenValue;
  onChange: (update: Partial<OpenValue>) => void;
}) {
  const [micState, setMicState] = useState<"idle" | "ready" | "denied" | "unsupported">("idle");
  const [phase, setPhase] = useState<"idle" | "prep" | "record" | "recorded">(
    value.recordingSeconds !== null ? "recorded" : "idle",
  );
  const [secondsLeft, setSecondsLeft] = useState(question.prepSeconds ?? 0);
  const [recordedSeconds, setRecordedSeconds] = useState(value.recordingSeconds ?? 0);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const elapsedRef = useRef(0);
  const startedAtRef = useRef(0);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      stopTracks();
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, [stopTracks]);

  async function enableMic() {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicState("unsupported");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicState("ready");
    } catch {
      setMicState("denied");
    }
  }

  async function toggleCamera() {
    setCameraError(null);
    if (cameraOn) {
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
      setCameraOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      cameraStreamRef.current = stream;
      setCameraOn(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(dict.runner.cameraDenied);
    }
  }

  function startPrep() {
    if ((question.prepSeconds ?? 0) > 0) {
      setPhase("prep");
      setSecondsLeft(question.prepSeconds ?? 0);
    } else {
      setPhase("record");
      setSecondsLeft(question.responseSeconds ?? 45);
    }
  }

  useEffect(() => {
    if (phase !== "prep") return;
    const timer = setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          clearInterval(timer);
          setPhase("record");
          return question.responseSeconds ?? 45;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, question.responseSeconds]);

  async function startRecording() {
    if (!streamRef.current) {
      await enableMic();
      if (!streamRef.current) return;
    }
    if (typeof MediaRecorder === "undefined") {
      setMicState("unsupported");
      return;
    }
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current);
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      setAudioUrl(url);
      const seconds = Math.max(elapsedRef.current, 1);
      setRecordedSeconds(seconds);
      setPhase("recorded");
      onChange({ recordingSeconds: seconds });
    };
    elapsedRef.current = 0;
    startedAtRef.current = Date.now();
    recorder.start();
    setPhase("record");
    setSecondsLeft(question.responseSeconds ?? 45);
    setRecordedSeconds(0);
  }

  useEffect(() => {
    if (phase !== "record" || recorderRef.current?.state !== "recording") return;
    const limitSeconds = question.responseSeconds ?? 45;
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      elapsedRef.current = elapsed;
      const remaining = Math.max(0, limitSeconds - elapsed);
      setSecondsLeft(remaining);
      if (remaining === 0) {
        clearInterval(timer);
        if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      }
    }, 250);
    timerRef.current = timer;
    return () => clearInterval(timer);
  }, [phase, question.responseSeconds]);

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    elapsedRef.current = Math.floor((Date.now() - startedAtRef.current) / 1000);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    else onChange({ recordingSeconds: Math.max(elapsedRef.current, 1) });
  }

  const micNotice =
    micState === "denied"
      ? dict.runner.micDenied
      : micState === "unsupported"
        ? dict.runner.micUnsupported
        : null;

  return (
    <div className="mt-5 space-y-3">
      <div className="border border-[#d6d6cf] bg-[#fafaf7] p-3.5 text-[11.5px] leading-5 text-[#4b5563]">
        {dict.runner.openTaskHint}
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="border border-[#d3dce8] bg-[#eef4fb] px-2 py-0.5 text-[11px] font-semibold text-[#1e5aa8]">
            {dict.runner.prep}: {question.prepSeconds ?? 0}s
          </span>
          <span className="border border-[#d6d6cf] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#4b5563]">
            {dict.runner.respond}: {question.responseSeconds ?? 45}s
          </span>
        </div>
      </div>

      <div className="border border-[#d6d6cf] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-bold text-[#111827]">{dict.runner.micTitle}</p>
            <p className="mt-1 max-w-md text-[11.5px] leading-5 text-[#4b5563]">
              {dict.runner.micBody}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {micState === "ready" ? (
              <span className="border border-[#2f6b47]/25 bg-[#eef6ef] px-2 py-1 text-[11px] font-semibold text-[#2f6b47]">
                {dict.runner.micReady}
              </span>
            ) : (
              <button
                type="button"
                className={`${actionBase} ${actionSecondary}`}
                onClick={() => void enableMic()}
              >
                {dict.runner.micEnable}
              </button>
            )}
            <button
              type="button"
              className={`${actionBase} ${actionGhost}`}
              onClick={() => void toggleCamera()}
            >
              {cameraOn ? dict.runner.cameraReady : dict.runner.cameraEnable}
            </button>
          </div>
        </div>
        {cameraOn ? (
          <video
            ref={videoRef}
            muted
            playsInline
            aria-label={dict.runner.cameraTitle}
            className="mt-3 h-32 w-44 border border-[#c9c9c2] object-cover"
          />
        ) : null}
        {cameraError ? <p className="mt-2 text-[11.5px] text-[#b3261e]">{cameraError}</p> : null}
        {micNotice ? (
          <p
            role="status"
            className="mt-3 border border-[#b47c32]/30 bg-[#fdf6e8] px-3 py-2 text-[11.5px] text-[#8a5a1f]"
          >
            {micNotice}
          </p>
        ) : null}
      </div>

      <div className="border border-[#d6d6cf] bg-[#fafaf7] p-4">
        {phase === "idle" ? (
          <button type="button" className={`${actionBase} ${actionPrimary}`} onClick={startPrep}>
            {dict.runner.record}
          </button>
        ) : null}

        {phase === "prep" ? (
          <div className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6b7280]">
              {dict.runner.prep}
            </p>
            <p className="mt-1 font-mono text-3xl tabular-nums text-[#111827]">
              {formatSeconds(secondsLeft)}
            </p>
            <button
              type="button"
              className={`${actionBase} ${actionSecondary} mt-3`}
              onClick={() => {
                setPhase("record");
                setSecondsLeft(question.responseSeconds ?? 45);
              }}
            >
              {dict.runner.prepDone}
            </button>
          </div>
        ) : null}

        {phase === "record" ? (
          <div className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b3261e]">
              ● {dict.runner.respond}
            </p>
            <p className="mt-1 font-mono text-3xl tabular-nums text-[#111827]">
              {formatSeconds(secondsLeft)}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                className={`${actionBase} ${actionDanger}`}
                onClick={stopRecording}
              >
                {dict.runner.stop}
              </button>
            </div>
          </div>
        ) : null}

        {phase === "recorded" ? (
          <div className="space-y-3">
            <p className="text-[12px] font-semibold text-[#2f6b47]">
              {t(dict.runner.recorded, { seconds: recordedSeconds })}
            </p>
            {audioUrl ? (
              // Object URL from this tab's recording; never uploaded.
              <audio controls src={audioUrl} className="w-full">
                {dict.runner.play}
              </audio>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={`${actionBase} ${actionSecondary}`}
                onClick={() => void startRecording()}
              >
                {dict.runner.reRecord}
              </button>
              <button
                type="button"
                className={`${actionBase} ${actionGhost}`}
                onClick={() => {
                  onChange({ recordingSeconds: 0 });
                  setRecordedSeconds(0);
                  setPhase("recorded");
                }}
              >
                {dict.runner.skipSpeaking}
              </button>
            </div>
          </div>
        ) : null}

        {error ? <p className="mt-2 text-[11.5px] text-[#b3261e]">{error}</p> : null}
      </div>
    </div>
  );
}

/** Writing task: word-limited text area that saves through the attempt autosave. */
export function WritingTask({
  question,
  dict,
  value,
  onChange,
}: {
  question: RunnerQuestion;
  dict: Dictionary;
  value: OpenValue;
  onChange: (update: Partial<OpenValue>) => void;
}) {
  const text = value.responseText ?? "";
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const limit = question.wordLimit ?? 0;

  return (
    <div className="mt-5 space-y-3">
      <div className="border border-[#d6d6cf] bg-[#fafaf7] p-3.5 text-[11.5px] leading-5 text-[#4b5563]">
        {dict.runner.openTaskHint}
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="border border-[#d3dce8] bg-[#eef4fb] px-2 py-0.5 text-[11px] font-semibold text-[#1e5aa8]">
            {dict.runner.respond}: {Math.round((question.responseSeconds ?? 600) / 60)} min
          </span>
          {limit > 0 ? (
            <span
              className={
                words > limit
                  ? "border border-[#b47c32]/30 bg-[#fdf6e8] px-2 py-0.5 text-[11px] font-semibold text-[#8a5a1f]"
                  : "border border-[#d6d6cf] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#4b5563]"
              }
            >
              {t(dict.runner.wordCount, { count: words, limit })}
            </span>
          ) : null}
        </div>
      </div>

      <label htmlFor={`writing-${question.attemptQuestionId}`} className="sr-only">
        {dict.runner.writingPlaceholder}
      </label>
      <textarea
        id={`writing-${question.attemptQuestionId}`}
        value={text}
        rows={14}
        onChange={(event) => onChange({ responseText: event.target.value })}
        placeholder={dict.runner.writingPlaceholder}
        className="w-full resize-y border border-[#c9c9c2] bg-white p-4 text-[14px] leading-7 text-[#111827] outline-none transition-colors placeholder:text-[#9ca3af] focus:border-[#1e5aa8] focus:ring-1 focus:ring-[#1e5aa8]"
      />
      <p className="text-[11px] text-[#6b7280]">
        {limit > 0 ? t(dict.runner.writingHint, { count: limit }) : dict.runner.writingHintNoLimit}
      </p>
    </div>
  );
}
