"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t, type Dictionary } from "@/i18n";
import type { RunnerQuestion } from "@/lib/types";
import { toeflAudioSrc } from "@/lib/toefl-audio";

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

/** Text the browser should read aloud for a TOEFL speaking prompt. */
function speakingPromptText(stem: string): string {
  const repeat = stem.match(/Listen and repeat:\s*"([^"]+)"/i);
  if (repeat) return repeat[1];
  return stem
    .replace(/^Interview question:\s*/i, "")
    .replace(/\s*Answer in \d+ seconds.*$/i, "")
    .trim();
}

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
  const [micState, setMicState] = useState<
    "idle" | "requesting" | "ready" | "denied" | "unsupported"
  >("idle");
  const [phase, setPhase] = useState<"idle" | "prep" | "record" | "recorded">(
    value.recordingSeconds !== null ? "recorded" : "idle",
  );
  const [secondsLeft, setSecondsLeft] = useState(question.prepSeconds ?? 0);
  const [recordedSeconds, setRecordedSeconds] = useState(value.recordingSeconds ?? 0);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [promptSpeaking, setPromptSpeaking] = useState(false);
  const [promptUnsupported, setPromptUnsupported] = useState(false);
  const promptText = speakingPromptText(question.stem);
  const promptSrc = toeflAudioSrc("speaking", question.publicId);

  const streamRef = useRef<MediaStream | null>(null);
  const promptAudioRef = useRef<HTMLAudioElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const elapsedRef = useRef(0);
  const startedAtRef = useRef(0);
  const startingRef = useRef(false);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stopPrompt = useCallback(() => {
    const audio = promptAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      promptAudioRef.current = null;
    }
    setPromptSpeaking(false);
  }, []);

  function playPrompt() {
    if (!promptSrc || typeof Audio === "undefined") {
      setPromptUnsupported(true);
      return;
    }
    stopPrompt();
    const audio = new Audio(promptSrc);
    audio.preload = "auto";
    promptAudioRef.current = audio;
    audio.onended = () => {
      promptAudioRef.current = null;
      setPromptSpeaking(false);
    };
    audio.onerror = () => {
      promptAudioRef.current = null;
      setPromptSpeaking(false);
      setPromptUnsupported(true);
    };
    setPromptSpeaking(true);
    void audio.play().catch(() => {
      promptAudioRef.current = null;
      setPromptSpeaking(false);
      setPromptUnsupported(true);
    });
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      stopPrompt();
      stopTracks();
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, [stopPrompt, stopTracks]);

  async function requestMic(): Promise<boolean> {
    if (streamRef.current) return true;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicState("unsupported");
      return false;
    }
    setMicState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicState("ready");
      return true;
    } catch {
      setMicState("denied");
      return false;
    }
  }

  async function enableMic() {
    setError(null);
    await requestMic();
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

  async function beginRecording() {
    if (startingRef.current || recorderRef.current?.state === "recording") return;
    startingRef.current = true;
    try {
      setError(null);
      stopPrompt();
      if (!(await requestMic()) || !streamRef.current) {
        setPhase("idle");
        return;
      }
      if (typeof MediaRecorder === "undefined") {
        setMicState("unsupported");
        setPhase("idle");
        return;
      }
      chunksRef.current = [];
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(streamRef.current);
      } catch {
        setMicState("unsupported");
        setPhase("idle");
        return;
      }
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
      setSecondsLeft(question.responseSeconds ?? 45);
      setRecordedSeconds(0);
      setPhase("record");
    } finally {
      startingRef.current = false;
    }
  }

  async function startTask() {
    setError(null);
    // Ask for the microphone before the preparation timer so the permission prompt never
    // eats into the response time, and so a denied prompt leaves the task idle.
    if (!(await requestMic())) return;
    if ((question.prepSeconds ?? 0) > 0) {
      setSecondsLeft(question.prepSeconds ?? 0);
      setPhase("prep");
    } else {
      await beginRecording();
    }
  }

  useEffect(() => {
    if (phase !== "prep") return;
    const timer = setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "prep" && secondsLeft <= 0) {
      void beginRecording();
    }
    // beginRecording is intentionally read from the render that reached zero.
  }, [phase, secondsLeft]);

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
        {promptText ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`${actionBase} ${actionSecondary}`}
              onClick={promptSpeaking ? stopPrompt : playPrompt}
            >
              <span aria-hidden="true">{promptSpeaking ? "■" : "▶"}</span>{" "}
              {promptSpeaking ? dict.runner.stopAudio : dict.runner.playAudio}
            </button>
            {promptUnsupported ? (
              <span className="text-[11px] text-[#8a5a1f]">{dict.runner.audioUnsupported}</span>
            ) : null}
          </div>
        ) : null}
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
                disabled={micState === "requesting"}
              >
                {micState === "requesting" ? dict.common.loading : dict.runner.micEnable}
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
          <button type="button" className={`${actionBase} ${actionPrimary}`} onClick={() => void startTask()}>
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
              onClick={() => void beginRecording()}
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
                onClick={() => void beginRecording()}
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
