"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { t } from "@/lib/i18n";
import { getStation } from "@/lib/stations";
import { isLang, type Lang } from "@/lib/types";
import { useAsk } from "@/lib/useAsk";
import AnswerCard from "./answer/AnswerCard";
import AskPanel from "./ask/AskPanel";
import StationBoard from "./station/StationBoard";
import StationList from "./station/StationList";
import StatusLine from "./StatusLine";
import TopBar from "./TopBar";
import TripPlanner from "./trip/TripPlanner";
import FirstRide from "./guide/FirstRide";

type Tab = "ask" | "trip" | "guide";

const PinkLine3D = dynamic(() => import("./three/PinkLine3D"), { ssr: false, loading: () => null });

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>("mr");
  const [simple, setSimple] = useState(false);
  const [stationId, setStationId] = useState<string | null>(null);
  const [picking, setPicking] = useState(true);
  const [show3d, setShow3d] = useState(false);
  const [tab, setTab] = useState<Tab>("ask");
  const online = useOnline();
  const ask = useAsk();
  const askRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  // Restore saved choices after hydration (localStorage may be blocked: try/catch in load()).
  useEffect(() => {
    const l = load("vs.lang");
    const s = load("vs.station");
    /* eslint-disable react-hooks/set-state-in-effect */
    if (isLang(l)) setLang(l);
    if (load("vs.simple") === "1") setSimple(true);
    if (window.location.hash === "#trip" || new URLSearchParams(window.location.search).has("to")) setTab("trip");
    if (s && getStation(s)) {
      setStationId(s);
      setPicking(false);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.body.classList.toggle("simple", simple);
  }, [lang, simple]);

  const station = stationId ? getStation(stationId) : undefined;

  const choose = useCallback((id: string) => {
    setStationId(id);
    save("vs.station", id);
    setPicking(false);
    setShow3d(false);
    requestAnimationFrame(() => askRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  useEffect(() => {
    if (ask.state === "answer") answerRef.current?.focus();
  }, [ask.state]);

  return (
    <>
      <TopBar
        lang={lang}
        onLang={(l) => {
          setLang(l);
          save("vs.lang", l);
        }}
        simple={simple}
        onSimple={(v) => {
          setSimple(v);
          save("vs.simple", v ? "1" : "0");
          if (v) setShow3d(false);
        }}
      />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-5 pb-16">
        <h1 className="sr-only">VaatSathi: {t(lang, "tagline")}</h1>

        {tab === "trip" && <TripPlanner lang={lang} currentId={stationId} simple={simple} />}
        {tab === "guide" && (
          <>
            {!simple && (
              <section className="flex flex-col gap-3">
                <h2 className="text-2xl font-extrabold tracking-tight">{t(lang, "explore")}</h2>
                <PinkLine3D
                  lang={lang}
                  selectedId={stationId}
                  onSelect={(id) => {
                    choose(id);
                    setTab("ask");
                  }}
                  onFail={() => setSimple(true)}
                />
              </section>
            )}
            <FirstRide lang={lang} simple={simple} />
          </>
        )}
        {tab !== "ask" ? null : picking || !station ? (
          <section aria-labelledby="pick-title" className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="sign-label">Pink Line · {t("en", "station")}s</p>
                <h2 id="pick-title" className={`font-extrabold tracking-tight ${simple ? "text-3xl" : "text-2xl"}`}>
                  {t(lang, "chooseStation")}
                </h2>
              </div>
              {!simple && (
                <button
                  onClick={() => setShow3d((v) => !v)}
                  aria-pressed={show3d}
                  className="min-h-11 shrink-0 rounded-lg border border-line px-3 text-sm font-bold text-cyan hover:bg-surface"
                >
                  {show3d ? t(lang, "list") : t(lang, "view3d")}
                </button>
              )}
            </div>
            {show3d && !simple ? (
              <PinkLine3D lang={lang} selectedId={stationId} onSelect={choose} onFail={() => setShow3d(false)} />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-line">
                <StationList lang={lang} selectedId={stationId} onSelect={choose} simple={simple} />
              </div>
            )}
          </section>
        ) : (
          <>
            <StationBoard station={station} lang={lang} simple={simple} onChange={() => setPicking(true)} />

            <div ref={askRef} className="scroll-mt-32">
              <AskPanel
                lang={lang}
                state={ask.state}
                offline={!online}
                simple={simple}
                onPractice={() => ask.practice(lang)}
                onRecording={(on) => {
                  if (on) ask.setState("recording");
                  else if (ask.state === "recording") ask.setState("idle");
                }}
                onSend={({ text, photo, audio }) =>
                  void ask.send({
                    stationId: station.id,
                    uiLang: lang,
                    text,
                    image: photo ? { mimeType: photo.mimeType, data: photo.data } : undefined,
                    audio,
                  })
                }
              />
            </div>

            <StatusLine state={ask.state} lang={lang} offline={!online} error={ask.error} onRetry={ask.retry} />

            <div ref={answerRef} tabIndex={-1} aria-live="polite" className="outline-none">
              {ask.answer && ask.state === "answer" && (
                <AnswerCard
                  answer={ask.answer}
                  station={station}
                  uiLang={lang}
                  simple={simple}
                  speaking={ask.speaking}
                  onReplay={ask.replay}
                />
              )}
            </div>
          </>
        )}
      </main>

      <nav
        aria-label="VaatSathi"
        className="sticky bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
      >
        <div className="mx-auto grid w-full max-w-xl grid-cols-3">
          {(["ask", "trip", "guide"] as Tab[]).map((k) => {
            const label = t(lang, k === "ask" ? "tabAsk" : k === "trip" ? "tabTrip" : "tabGuide");
            const active = tab === k;
            return (
              <button
                key={k}
                onClick={() => {
                  setTab(k);
                  window.scrollTo({ top: 0 });
                }}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-bold ${active ? "text-pink" : "text-muted"}`}
              >
                <span aria-hidden="true" className={`absolute top-0 h-1 w-10 rounded-b ${active ? "bg-pink" : ""}`} />
                <span aria-hidden="true" className="font-mono text-lg leading-none">
                  {k === "ask" ? "◉" : k === "trip" ? "⇅" : "☰"}
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      <footer className="border-t border-line px-4 py-6 pb-24 text-center text-sm text-muted">
        <p>Ved Khairnar (Lead) · Yugraj Mangate · Rajesh Kakade · Gaurav Ghanwat · I²IT Pune</p>
        <p className="mt-1">
          GDG Pune · Build with Gemini: Pune Metro Edition ·{" "}
          <a className="underline underline-offset-4" href="https://github.com/yugrajmangate-dev/vaatsathi">
            Source
          </a>
        </p>
        <p className="mt-1 text-xs">Station data: Wikidata (CC0), Wikipedia (CC BY-SA). Not an official Pune Metro app.</p>
      </footer>
    </>
  );
}
