"use client";

import { LANG_NAMES, t } from "@/lib/i18n";
import { LANGS, type Lang } from "@/lib/types";

interface Props {
  lang: Lang;
  onLang: (l: Lang) => void;
  simple: boolean;
  onSimple: (v: boolean) => void;
}

export default function TopBar({ lang, onLang, simple, onSimple }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          <span lang="mr" className="text-2xl font-extrabold leading-none text-pink">
            वाटसाथी
          </span>
          <span className="truncate text-sm font-semibold text-muted">VaatSathi</span>
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
          <span className="hidden sm:inline">{t(lang, "simpleView")}</span>
          <span className="sr-only sm:hidden">{t(lang, "simpleView")}</span>
          <input
            type="checkbox"
            role="switch"
            checked={simple}
            onChange={(e) => onSimple(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative h-7 w-12 rounded-full border-2 border-line bg-surface transition-colors peer-checked:border-cyan peer-checked:bg-cyan/20 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan"
          >
            <span
              className={`absolute top-0.5 size-5 rounded-full transition-all ${simple ? "left-6 bg-cyan" : "left-0.5 bg-muted"}`}
            />
          </span>
          <span aria-hidden="true" className="text-xs font-bold sm:hidden">
            Aa
          </span>
        </label>
      </div>

      <nav aria-label="Language / भाषा" className="mx-auto w-full max-w-xl px-4 pb-3">
        <div role="radiogroup" className="grid grid-cols-3 rounded-xl border border-line bg-surface p-1">
          {LANGS.map((l) => (
            <button
              key={l}
              role="radio"
              aria-checked={lang === l}
              lang={l}
              onClick={() => onLang(l)}
              className={`min-h-11 rounded-lg text-base font-bold transition-colors ${
                lang === l ? "bg-pink text-bg" : "text-ink hover:bg-line/60"
              }`}
            >
              {LANG_NAMES[l]}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}
