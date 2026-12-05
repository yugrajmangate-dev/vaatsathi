"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import { mapsLinks, type LastMileKind } from "@/lib/lastmile";
import type { AskResponse, Lang, Station } from "@/lib/types";
import { ArrowOut, Auto, Bus, Speaker, Walk } from "../Glyphs";
import PracticeSign from "../ask/PracticeSign";

const MODES: { kind: LastMileKind; Icon: typeof Walk }[] = [
  { kind: "walk", Icon: Walk },
  { kind: "bus", Icon: Bus },
  { kind: "auto", Icon: Auto },
];

/** The answer as a ticket: the next step above the perforation, the details below. */
export default function AnswerCard({
  answer,
  station,
  uiLang,
  simple,
  speaking,
  onReplay,
}: {
  answer: AskResponse;
  station: Station;
  uiLang: Lang;
  simple: boolean;
  speaking: boolean;
  onReplay: () => void;
}) {
  const [showSign, setShowSign] = useState(!!answer.practice);
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState("");
  const lang = answer.detectedLang;
  const links = answer.needsLastMile ? mapsLinks(here ?? station, answer.destination) : null;

  function useLocation() {
    if (!navigator.geolocation) return setGeoMsg(t(uiLang, "locationFail"));
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setHere({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) });
        setGeoMsg(t(uiLang, "locationOn"));
      },
      () => setGeoMsg(t(uiLang, "locationFail")),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  return (
    <article aria-labelledby="next-step" className="ticket overflow-hidden">
      <div className="px-5 pt-5 pb-6">
        {answer.practice && (
          <div className="mb-4 flex flex-col gap-3">
            <p className="rounded-lg border border-dashed border-[var(--vs-amber)] px-3 py-2 text-sm font-bold text-[var(--vs-amber)]">
              {t(uiLang, "practiceNote")}
            </p>
            <PracticeSign className="w-full max-w-sm rounded-lg" />
          </div>
        )}
        {answer.transcript && (
          <p className="mb-3 text-sm text-muted">
            {t(uiLang, "youAsked")}: <span lang={lang} className="text-ink">“{answer.transcript}”</span>
          </p>
        )}
        <p className="inline-block rounded-md bg-pink px-2 py-0.5 text-xs font-extrabold tracking-[0.14em] text-bg uppercase">
          {t(uiLang, "nextStep")}
        </p>
        <p
          id="next-step"
          lang={lang}
          className={`mt-3 font-extrabold leading-[1.15] tracking-tight text-ink ${simple ? "text-4xl" : "text-[1.9rem]"}`}
        >
          {answer.nextStep}
        </p>
        <button
          onClick={onReplay}
          disabled={speaking}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-cyan px-4 font-bold text-cyan disabled:border-line disabled:text-muted"
        >
          <Speaker className={`size-5 ${speaking ? "blink" : ""}`} />
          {t(uiLang, "listenAgain")}
        </button>
      </div>

      <div className="perforation" aria-hidden="true" />

      <div className="flex flex-col gap-4 px-5 pt-5 pb-5">
        <p lang={lang} className={`leading-relaxed text-ink ${simple ? "text-xl" : "text-base"}`}>
          {answer.answer}
        </p>

        {answer.confidence === "low" && (
          <p className="rounded-lg border-l-4 border-cyan bg-cyan/10 px-3 py-2 font-semibold text-cyan">
            {t(uiLang, "notSure")}
          </p>
        )}

        {answer.signReading && (
          <div>
            <button
              onClick={() => setShowSign((v) => !v)}
              aria-expanded={showSign}
              className="flex min-h-11 items-center gap-2 text-sm font-bold text-muted"
            >
              <span aria-hidden="true">{showSign ? "−" : "+"}</span> {t(uiLang, "signSays")}
            </button>
            {showSign && (
              <p className="mt-1 rounded-lg border-2 border-ink/80 bg-black px-3 py-2 font-mono text-base whitespace-pre-wrap text-ink">
                {answer.signReading}
              </p>
            )}
          </div>
        )}

        {links && (
          <section aria-labelledby="lm-title" className="rounded-xl border border-line p-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 id="lm-title" className="sign-label">
                {t(uiLang, "lastMile")}
              </h3>
              <span className="text-xs text-muted">{t(uiLang, "opensMaps")}</span>
            </div>
            <p className="mt-1 text-sm">
              <span className="text-muted">{t(uiLang, "goingTo")}: </span>
              <span className="font-semibold">{answer.destination}</span>
            </p>
            {answer.lastMileTip && (
              <p lang={lang} className="mt-2 text-sm text-ink">
                {answer.lastMileTip}
              </p>
            )}
            <button
              onClick={useLocation}
              className="mt-3 flex min-h-11 items-center gap-2 text-sm font-bold text-cyan underline underline-offset-4"
            >
              ◎ {t(uiLang, "useLocation")}
            </button>
            {geoMsg && <p role="status" className="text-xs text-muted">{geoMsg}</p>}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {MODES.map(({ kind, Icon }) => {
                const suggested = answer.suggestedMode === kind;
                return (
                  <a
                    key={kind}
                    href={links[kind]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`relative flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border-2 font-bold ${
                      suggested ? "border-pink bg-pink text-bg" : "border-line text-ink hover:border-cyan"
                    }`}
                  >
                    {suggested && (
                      <span className="absolute -top-2.5 rounded-full bg-bg px-2 text-[0.65rem] font-extrabold tracking-wider text-pink uppercase ring-1 ring-pink">
                        {t(uiLang, "suggested")}
                      </span>
                    )}
                    <Icon className="size-7" />
                    <span className="flex items-center gap-1">
                      {t(uiLang, kind)} <ArrowOut className="size-3.5" />
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
