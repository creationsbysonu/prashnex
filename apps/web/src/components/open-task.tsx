"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Badge, Button } from "@prashnex/ui";
import { t, type Dictionary } from "@/i18n";
import type { RunnerQuestion } from "@/lib/types";

interface OpenValue {
  responseText: string | null;
  recordingSeconds: number | null;
}

function formatSeconds(total: number): string {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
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
    <div className="mt-6 space-y-4">
      <div className="rounded-2xl border border-line/60 bg-white/30 p-4 text-xs leading-5 text-ink-muted dark:bg-white/5">
        {dict.runner.openTaskHint}
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge tone="accent">
            {dict.runner.prep}: {question.prepSeconds ?? 0}s
          </Badge>
          <Badge tone="neutral">
            {dict.runner.respond}: {question.responseSeconds ?? 45}s
          </Badge>
        </div>
      </div>

      <div className="rounded-2xl border border-line/70 bg-white/35 p-4 dark:bg-white/5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">{dict.runner.micTitle}</p>
            <p className="mt-1 max-w-md text-xs leading-5 text-ink-muted">{dict.runner.micBody}</p>
          </div>
          <div className="flex items-center gap-2">
            {micState === "ready" ? (
              <Badge tone="success">{dict.runner.micReady}</Badge>
            ) : (
              <Button type="button" size="sm" variant="secondary" onClick={() => void enableMic()}>
                {dict.runner.micEnable}
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={() => void toggleCamera()}>
              {cameraOn ? dict.runner.cameraReady : dict.runner.cameraEnable}
            </Button>
          </div>
        </div>
        {cameraOn ? (
          <video
            ref={videoRef}
            muted
            playsInline
            aria-label={dict.runner.cameraTitle}
            className="mt-3 h-32 w-44 rounded-xl border border-line/60 object-cover"
          />
        ) : null}
        {cameraError ? <p className="mt-2 text-xs text-danger-700">{cameraError}</p> : null}
        {micNotice ? (
          <div className="mt-3">
            <Alert tone="warning" title={micNotice} />
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-line/70 bg-white/35 p-4 dark:bg-white/5">
        {phase === "idle" ? (
          <Button type="button" onClick={startPrep}>
            {dict.runner.record}
          </Button>
        ) : null}

        {phase === "prep" ? (
          <div className="text-center">
            <p className="text-xs uppercase tracking-wide text-ink-muted">{dict.runner.prep}</p>
            <p className="mt-1 font-display text-4xl tabular-nums text-ink">
              {formatSeconds(secondsLeft)}
            </p>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={() => {
                setPhase("record");
                setSecondsLeft(question.responseSeconds ?? 45);
              }}
            >
              {dict.runner.prepDone}
            </Button>
          </div>
        ) : null}

        {phase === "record" ? (
          <div className="text-center">
            <p className="text-xs uppercase tracking-wide text-danger-700">
              {dict.runner.respond}
            </p>
            <p className="mt-1 font-display text-4xl tabular-nums text-ink">
              {formatSeconds(secondsLeft)}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button type="button" variant="danger" onClick={stopRecording}>
                {dict.runner.stop}
              </Button>
            </div>
          </div>
        ) : null}

        {phase === "recorded" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-success-700">
              {t(dict.runner.recorded, { seconds: recordedSeconds })}
            </p>
            {audioUrl ? (
              // Object URL from this tab's recording; never uploaded.
              <audio controls src={audioUrl} className="w-full">
                {dict.runner.play}
              </audio>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => void startRecording()}>
                {dict.runner.reRecord}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  onChange({ recordingSeconds: 0 });
                  setRecordedSeconds(0);
                  setPhase("recorded");
                }}
              >
                {dict.runner.skipSpeaking}
              </Button>
            </div>
          </div>
        ) : null}

        {error ? <p className="mt-2 text-xs text-danger-700">{error}</p> : null}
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
    <div className="mt-6 space-y-3">
      <div className="rounded-2xl border border-line/60 bg-white/30 p-4 text-xs leading-5 text-ink-muted dark:bg-white/5">
        {dict.runner.openTaskHint}
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge tone="accent">
            {dict.runner.respond}: {Math.round((question.responseSeconds ?? 600) / 60)} min
          </Badge>
          {limit > 0 ? (
            <Badge tone={words > limit ? "warning" : "neutral"}>
              {t(dict.runner.wordCount, { count: words, limit })}
            </Badge>
          ) : null}
        </div>
      </div>

      <label htmlFor={`writing-${question.attemptQuestionId}`} className="sr-only">
        {dict.runner.writingPlaceholder}
      </label>
      <textarea
        id={`writing-${question.attemptQuestionId}`}
        value={text}
        rows={12}
        onChange={(event) => onChange({ responseText: event.target.value })}
        placeholder={dict.runner.writingPlaceholder}
        className="w-full resize-y rounded-2xl border border-line/70 bg-white/45 p-4 text-sm leading-7 text-ink shadow-inner outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-600/40 dark:border-white/10 dark:bg-white/5"
      />
      <p className="text-xs text-ink-muted">
        {limit > 0 ? t(dict.runner.writingHint, { count: limit }) : dict.runner.writingHint}
      </p>
    </div>
  );
}
