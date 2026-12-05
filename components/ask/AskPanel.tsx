"use client";

import { useEffect, useRef, useState } from "react";
import { audioContext, MAX_SECONDS, startRecording, type Recorder } from "@/lib/audio";
import { compressPhoto, type CapturedPhoto } from "@/lib/capture";
import { t } from "@/lib/i18n";
import type { AskState } from "@/lib/useAsk";
import type { Lang } from "@/lib/types";
import { Camera, Mic, Send } from "../Glyphs";

interface Props {
  lang: Lang;
  state: AskState;
  offline: boolean;
  simple: boolean;
  onSend: (input: { text?: string; photo?: CapturedPhoto; audio?: Blob }) => void;
  onRecording: (on: boolean) => void;
  onPractice: () => void;
}

export default function AskPanel({ lang, state, offline, simple, onSend, onRecording, onPractice }: Props) {
  const [stepFree, setStepFree] = useState(false);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null);
  const [rec, setRec] = useState<{ level: number; secs: number; tap: boolean } | null>(null);
  const [hint, setHint] = useState("");
  const recorder = useRef<Recorder | null>(null);
  const pressedAt = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = state === "uploading" || state === "thinking" || state === "retrying";
  const disabled = busy || offline;

  useEffect(() => () => recorder.current?.cancel(), []);

  async function begin() {
    setHint("");
    audioContext(); // unlock audio on iOS inside the gesture
    try {
      recorder.current = await startRecording((level, secs) => {
        setRec((r) => (r ? { ...r, level, secs } : r));
        if (secs >= MAX_SECONDS) void finish();
      });
      setRec({ level: 0, secs: 0, tap: false });
      onRecording(true);
    } catch {
      setHint(t(lang, "micDenied"));
    }
  }

  async function finish(cancel = false) {
    const r = recorder.current;
    recorder.current = null;
    if (!r) return;
    onRecording(false);
    setRec(null);
    if (cancel) return r.cancel();
    const wav = await r.stop();
    if (wav.size < 16_000 * 2 * 0.6) {
      setHint(t(lang, "tooShort"));
      return;
    }
    submit(wav);
  }

  function submit(audio?: Blob) {
    const q = text.trim();
    if (!q && !photo && !audio) return;
    // Step-free need is added as context; the system prompt still forbids calling any route step-free.
    const need = stepFree ? "[Rider needs a step-free route: lift or ramp, no stairs.]" : "";
    onSend({ text: [need, q].filter(Boolean).join("\n") || undefined, photo: photo ?? undefined, audio });
    setText("");
  }

  // Press and hold to talk; a quick tap switches to tap-to-start / tap-to-send (easier for many riders).
  function onPointerDown(e: React.PointerEvent) {
    if (disabled) return;
    e.preventDefault();
    if (recorder.current) {
      void finish();
      return;
    }
    pressedAt.current = Date.now();
    void begin();
  }
  function onPointerUp() {
    if (!recorder.current && !pressedAt.current) return;
    const held = Date.now() - pressedAt.current;
    pressedAt.current = 0;
    if (held > 450) void finish();
    else setRec((r) => (r ? { ...r, tap: true } : r));
  }
  function onKey(e: React.KeyboardEvent) {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat || disabled) return;
    if (recorder.current) void finish();
    else void begin().then(() => setRec((r) => (r ? { ...r, tap: true } : r)));
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setPhoto(await compressPhoto(f));
    } catch {
      setHint(t(lang, "error"));
    }
  }

  const recording = !!rec;
  const ring = rec ? 1 + rec.level * 0.55 : 1;

  return (
    <section aria-labelledby="ask-title" className="flex flex-col gap-5">
      <h2 id="ask-title" className="sign-label">
        {t(lang, "askTitle")}
      </h2>

      <div className="flex items-center justify-center gap-6">
        {/* Photo */}
        <div className="flex w-24 flex-col items-center gap-2">
          {photo ? (
            <div className="relative size-20 overflow-hidden rounded-xl border-2 border-cyan">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.previewUrl} alt={t(lang, "photoAdded")} className="size-full object-cover" />
              {busy && <span className="scanline" aria-hidden="true" />}
            </div>
          ) : (
            <button
              onClick={() => fileInput.current?.click()}
              disabled={disabled}
              aria-label={t(lang, "takePhoto")}
              className="flex size-20 items-center justify-center rounded-xl border-2 border-dashed border-line text-ink hover:border-cyan disabled:opacity-40"
            >
              <Camera className="size-9" />
            </button>
          )}
          {photo ? (
            <button
              onClick={() => setPhoto(null)}
              disabled={busy}
              className="min-h-11 text-sm font-semibold text-cyan underline underline-offset-4"
            >
              {t(lang, "removePhoto")}
            </button>
          ) : (
            <span className="text-center text-sm leading-tight text-muted">{t(lang, "takePhoto")}</span>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onFile}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>

        {/* Mic */}
        <div className="flex flex-col items-center gap-2">
          <div className="relative flex size-36 items-center justify-center">
            <span
              aria-hidden="true"
              className={`absolute inset-0 rounded-full border-4 transition-transform duration-75 ${
                recording ? "border-pink" : "border-line"
              }`}
              style={{ transform: `scale(${ring})` }}
            />
            {recording && (
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r="47"
                  fill="none"
                  stroke="var(--vs-cyan)"
                  strokeWidth="3"
                  strokeDasharray={`${(rec!.secs / MAX_SECONDS) * 295} 295`}
                />
              </svg>
            )}
            <button
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => void finish(true)}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={onKey}
              disabled={disabled}
              aria-pressed={recording}
              aria-label={recording ? t(lang, "recording") : t(lang, "holdToSpeak")}
              className={`relative flex size-28 touch-none items-center justify-center rounded-full select-none disabled:opacity-40 ${
                recording ? "bg-pink text-bg" : "bg-pink text-bg active:scale-95"
              }`}
            >
              <Mic className="size-12" />
            </button>
          </div>
          <span aria-live="polite" className="min-h-6 text-center text-base font-bold">
            {recording ? (
              <span className="text-pink">
                <span className="blink">●</span> {t(lang, "recording")} {Math.floor(rec!.secs)}s
                {rec!.tap && <span className="block text-sm font-semibold text-muted">{t(lang, "tapToStop")}</span>}
              </span>
            ) : (
              t(lang, "holdToSpeak")
            )}
          </span>
        </div>
      </div>

      {hint && (
        <p role="status" className="rounded-lg border border-[var(--vs-amber)]/50 px-3 py-2 text-sm text-[var(--vs-amber)]">
          {hint}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          audioContext();
          if (!disabled) submit();
        }}
        className="flex gap-2"
      >
        <label htmlFor="q" className="sr-only">
          {t(lang, "typeQuestion")}
        </label>
        <input
          id="q"
          lang={lang}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(lang, "typeQuestion")}
          maxLength={500}
          autoComplete="off"
          className={`min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 text-ink placeholder:text-muted focus:border-cyan ${
            simple ? "text-xl" : "text-base"
          }`}
        />
        <button
          type="submit"
          disabled={disabled || (!text.trim() && !photo)}
          aria-label={t(lang, "send")}
          className="flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-xl bg-cyan px-4 font-bold text-bg disabled:opacity-35"
        >
          <Send className="size-6" />
          <span className="hidden sm:inline">{t(lang, "send")}</span>
        </button>
      </form>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input
            type="checkbox"
            checked={stepFree}
            onChange={(e) => setStepFree(e.target.checked)}
            className="size-6 accent-[var(--vs-cyan)]"
          />
          <span aria-hidden="true" className="text-xl">♿</span>
          <span>{t(lang, "stepFree")}</span>
        </label>
        <button
          onClick={onPractice}
          disabled={busy}
          className="min-h-11 w-fit rounded-full border border-dashed border-muted px-4 text-sm font-bold text-muted hover:border-cyan hover:text-cyan"
        >
          {t(lang, "practice")}
        </button>
      </div>

      <p className="text-xs leading-relaxed text-muted">{t(lang, "privacy")}</p>
    </section>
  );
}
