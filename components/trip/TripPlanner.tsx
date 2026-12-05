"use client";

import { useEffect, useMemo, useState } from "react";
import { t } from "@/lib/i18n";
import { STATIONS, stationName } from "@/lib/stations";
import { nearestOpen, planTrip } from "@/lib/trip";
import type { Lang } from "@/lib/types";

function load(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}

export default function TripPlanner({
  lang,
  currentId,
  simple,
}: {
  lang: Lang;
  currentId: string | null;
  simple: boolean;
}) {
  const [from, setFrom] = useState(currentId ?? STATIONS[0].id);
  const [to, setTo] = useState(STATIONS[STATIONS.length - 1].id);
  const [saved, setSaved] = useState<{ from: string; to: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const f = q.get("from");
    const tt = q.get("to");
    /* eslint-disable react-hooks/set-state-in-effect */
    if (f && STATIONS.some((s) => s.id === f)) setFrom(f);
    if (tt && STATIONS.some((s) => s.id === tt)) setTo(tt);
    try {
      const s = JSON.parse(load("vs.trip") ?? "null");
      if (s?.from && s?.to) setSaved(s);
    } catch {}
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const plan = useMemo(() => planTrip(from, to), [from, to]);
  const name = (id: string) => stationName(STATIONS.find((s) => s.id === id)!, lang);
  const toClosed = plan && !plan.to.isOpen ? nearestOpen(plan.to.id) : null;

  async function share() {
    const url = `${window.location.origin}/?from=${from}&to=${to}#trip`;
    const text = plan
      ? `${name(from)} → ${name(to)} · ${t(lang, "boardTowards")} ${stationName(plan.towards, lang)} · ${plan.stopCount} ${t(lang, "stops")}`
      : "";
    try {
      if (navigator.share) await navigator.share({ title: "VaatSathi", text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {}
  }

  const select = (id: string, value: string, onChange: (v: string) => void, label: string) => (
    <label htmlFor={id} className="flex flex-col gap-1">
      <span className="sign-label">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        lang={lang}
        className={`min-h-12 rounded-xl border border-line bg-surface px-3 font-bold text-ink focus:border-cyan ${simple ? "text-xl" : "text-base"}`}
      >
        {STATIONS.map((s) => (
          <option key={s.id} value={s.id}>
            {String(s.order).padStart(2, "0")} · {stationName(s, lang)}
            {s.isOpen ? "" : ` (${t(lang, "notOpenYet")})`}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section aria-labelledby="trip-title" className="flex flex-col gap-4">
      <h2 id="trip-title" className={`font-extrabold tracking-tight ${simple ? "text-3xl" : "text-2xl"}`}>
        {t(lang, "planTrip")}
      </h2>

      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <div className="flex flex-col gap-3">
          {select("trip-from", from, setFrom, t(lang, "from"))}
          {select("trip-to", to, setTo, t(lang, "to"))}
        </div>
        <button
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
          aria-label={t(lang, "swap")}
          className="mb-1 flex size-12 items-center justify-center rounded-xl border border-line text-xl font-bold text-cyan"
        >
          ⇅
        </button>
      </div>

      {saved && (saved.from !== from || saved.to !== to) && (
        <button
          onClick={() => {
            setFrom(saved.from);
            setTo(saved.to);
          }}
          className="min-h-11 w-fit rounded-full border border-cyan px-4 text-sm font-bold text-cyan"
        >
          ★ {t(lang, "savedTrip")}: {name(saved.from)} → {name(saved.to)}
        </button>
      )}

      {!plan ? (
        <p className="text-[var(--vs-amber)]">{t(lang, "sameStation")}</p>
      ) : (
        <div className="ticket overflow-hidden">
          <div className="flex flex-col gap-1 px-5 pt-5 pb-5">
            <p className="sign-label">{t(lang, "boardTowards")}</p>
            <p lang={lang} className={`font-extrabold leading-tight text-pink ${simple ? "text-4xl" : "text-3xl"}`}>
              {stationName(plan.towards, lang)} {plan.towards.order === 1 ? "↑" : "↓"}
            </p>
            <p className="mt-2 text-lg">
              <span className="font-mono text-2xl font-bold tabular-nums">{plan.stopCount}</span>{" "}
              <span className="text-muted">{t(lang, "stops")}</span> · {t(lang, "getOffAt")}{" "}
              <strong lang={lang}>{stationName(plan.to, lang)}</strong>
            </p>
            {toClosed && (
              <p className="mt-2 rounded-lg border-l-4 border-[var(--vs-amber)] bg-[var(--vs-amber)]/10 px-3 py-2 font-semibold text-[var(--vs-amber)]">
                {t(lang, "closedDest")} {stationName(toClosed, lang)}
              </p>
            )}
            {plan.interchange.length > 0 && (
              <p className="mt-2 rounded-lg border-l-4 border-cyan bg-cyan/10 px-3 py-2 text-sm text-cyan">
                {t(lang, "interchange")} {plan.interchange.join(" · ")}
              </p>
            )}
          </div>
          <div className="perforation" aria-hidden="true" />
          {/* the ride, drawn as a short strip map */}
          <ol className="px-5 py-4" aria-label={`${name(from)} → ${name(to)}`}>
            {[plan.from, ...plan.stops].map((s, i, arr) => {
              const end = i === 0 || i === arr.length - 1;
              return (
                <li key={s.id} className="relative flex min-h-9 items-center gap-3 pl-8">
                  {i < arr.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-1/2 left-[11px] h-full w-1.5 ${arr[i + 1].isOpen && s.isOpen ? "bg-pink" : "bg-[var(--vs-closed)]"}`}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={`absolute left-1 rounded-full border-4 ${end ? "size-5 border-cyan bg-cyan" : s.isOpen ? "size-4 border-pink bg-bg left-[6px]" : "size-4 border-[var(--vs-closed)] bg-bg left-[6px]"}`}
                  />
                  <span lang={lang} className={`${end ? "font-extrabold" : ""} ${s.isOpen ? "" : "text-muted line-through"}`}>
                    {stationName(s, lang)}
                  </span>
                  {!s.isOpen && <span className="text-xs text-muted">{t(lang, "passes")}</span>}
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4">
            <button
              onClick={() => {
                try {
                  localStorage.setItem("vs.trip", JSON.stringify({ from, to }));
                } catch {}
                setSaved({ from, to });
              }}
              className="min-h-11 rounded-xl bg-pink px-4 font-bold text-bg"
            >
              ★ {t(lang, "saveTrip")}
            </button>
            <button onClick={share} className="min-h-11 rounded-xl border border-line px-4 font-bold text-ink">
              {copied ? t(lang, "copied") : t(lang, "shareTrip")}
            </button>
            {currentId && currentId !== from && (
              <button
                onClick={() => setFrom(currentId)}
                className="min-h-11 rounded-xl border border-line px-4 text-sm font-bold text-cyan"
              >
                {t(lang, "missedTrain")}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
