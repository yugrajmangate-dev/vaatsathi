"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playWav, stopPlayback } from "./audio";
import { blobToBase64 } from "./capture";
import { SPEECH_LANG } from "./i18n";
import { PRACTICE_ANSWERS } from "@/components/ask/PracticeSign";
import type { AskResponse, Lang, MediaPart } from "./types";

export type AskState = "idle" | "recording" | "uploading" | "thinking" | "answer" | "retrying" | "error";

interface AskInput {
  stationId: string;
  uiLang: Lang;
  text?: string;
  image?: MediaPart;
  audio?: Blob;
}

const CLIENT_TIMEOUT_MS = 110_000; // server retries Gemini until 100 s

export function useAsk() {
  const [state, setState] = useState<AskState>("idle");
  const [answer, setAnswer] = useState<AskResponse | null>(null);
  const [error, setError] = useState<string>("");
  const [speaking, setSpeaking] = useState(false);
  const voice = useRef<{ wav?: ArrayBuffer; text: string; lang: Lang; browserOnly?: boolean } | null>(null);
  const lastInput = useRef<AskInput | null>(null);

  const speakAnswer = useCallback(async (replay = false) => {
    const v = voice.current;
    if (!v) return;
    setSpeaking(true);
    try {
      if (!replay || !v.wav) {
        if (!v.wav && !v.browserOnly && !isFixtureMode()) {
          const r = await fetch("/api/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: v.text, lang: v.lang }),
          });
          if (r.ok && r.headers.get("content-type")?.includes("audio/wav")) v.wav = await r.arrayBuffer();
        }
      }
      if (v.wav) await playWav(v.wav);
      else await browserSpeak(v.text, v.lang);
    } catch {
      await browserSpeak(v.text, v.lang).catch(() => {});
    } finally {
      setSpeaking(false);
    }
  }, []);

  const send = useCallback(
    async (input: AskInput) => {
      lastInput.current = input;
      stopPlayback();
      window.speechSynthesis?.cancel();
      setError("");
      setState("uploading");
      const body = JSON.stringify({
        stationId: input.stationId,
        uiLang: input.uiLang,
        text: input.text || undefined,
        image: input.image,
        audio: input.audio ? { mimeType: "audio/wav", data: await blobToBase64(input.audio) } : undefined,
      });

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          setState(attempt === 0 ? "thinking" : "retrying");
          const res = await devFixture(input) ?? (await fetch("/api/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
          }));
          const json = await res.json();
          if (!res.ok) {
            setError(json?.error ?? "");
            setState("error");
            return;
          }
          const a = json as AskResponse;
          setAnswer(a);
          setState("answer");
          voice.current = { text: [a.nextStep, a.answer].filter(Boolean).join(" "), lang: a.detectedLang };
          void speakAnswer();
          return;
        } catch {
          if (attempt === 1) {
            setState("error");
            return;
          }
        }
      }
    },
    [speakAnswer],
  );

  /** Labelled practice mode: a prepared answer for the illustrated sign. No Gemini call, browser voice. */
  const practice = useCallback((lang: Lang) => {
    stopPlayback();
    const p = PRACTICE_ANSWERS[lang];
    const a: AskResponse = {
      detectedLang: lang,
      transcript: p.transcript,
      signReading: "← Platform 1 · माणकडे · Towards Maan\nलिफ्ट · Lift →",
      answer: p.answer,
      nextStep: p.nextStep,
      needsLastMile: false,
      destination: "",
      suggestedMode: "none",
      lastMileTip: "",
      confidence: "high",
      practice: true,
    };
    setAnswer(a);
    setState("answer");
    voice.current = { text: `${p.nextStep} ${p.answer}`, lang, browserOnly: true };
    void speakAnswer();
  }, [speakAnswer]);

  const retry = useCallback(() => {
    if (lastInput.current) void send(lastInput.current);
  }, [send]);

  const reset = useCallback(() => {
    stopPlayback();
    window.speechSynthesis?.cancel();
    setAnswer(null);
    setState("idle");
  }, []);

  useEffect(() => () => stopPlayback(), []);

  return { state, setState, answer, error, send, retry, reset, practice, speaking, replay: () => speakAnswer(true) };
}

function browserSpeak(text: string, lang: Lang): Promise<void> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[lang];
    u.rate = 0.9;
    const v = synth.getVoices().find((x) => x.lang === u.lang) ?? synth.getVoices().find((x) => x.lang.startsWith(lang));
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

/**
 * DEV ONLY (E4): `?fixture=1` returns a canned answer so the UI can be built while the free-tier
 * quota is exhausted. `process.env.NODE_ENV` is inlined at build time, so this is dead code in
 * production builds. Remove before SHIP (P6).
 */
function isFixtureMode() {
  return process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).has("fixture");
}

async function devFixture(input: AskInput): Promise<Response | null> {
  if (!isFixtureMode()) return null;
  await new Promise((r) => setTimeout(r, 1800));
  const mr = input.uiLang === "mr";
  const fixture: AskResponse = {
    detectedLang: input.uiLang,
    transcript: input.text || (mr ? "मला इन्फोसिस फेज १ च्या गेटला जायचं आहे." : "I want to go to Infosys Phase 1 gate."),
    signReading: input.image ? "EXIT / निर्गमन  →  Hinjawadi Phase 1" : "",
    answer: mr
      ? "फोटोमधील फलकावर बाहेर पडण्याचा बाण उजवीकडे दाखवला आहे. नेमका गेट माहीत नसल्यास स्टेशन कर्मचाऱ्यांना विचारा."
      : "The sign in your photo shows the exit arrow to the right. If you are unsure of the gate, ask station staff.",
    nextStep: mr ? "उजवीकडील 'निर्गमन' फलकाच्या दिशेने चालत जा." : "Walk towards the 'Exit' sign on your right.",
    needsLastMile: true,
    destination: "Infosys Phase 1 Gate, Hinjawadi, Pune",
    suggestedMode: "auto",
    lastMileTip: mr ? "रिक्षा कदाचित सर्वात सोपी पडेल." : "An auto is probably easiest.",
    confidence: "medium",
  };
  return new Response(JSON.stringify(fixture), { headers: { "Content-Type": "application/json" } });
}
