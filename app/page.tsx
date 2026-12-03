// Static pre-event teaser (allowed before 5 Dec). No app features, no Gemini calls, no 3D.
// On build day, prompt P3 replaces this page with the real app shell.

const REPO_URL = "https://github.com/yugrajmangate-dev/vaatsathi";

const TEAM = [
  { name: "Ved Khairnar", role: "Lead" },
  { name: "Yugraj Mangate" },
  { name: "Rajesh Kakade" },
  { name: "Gaurav Ghanwat" },
];

// Decorative only: an abstract line with station dots (original artwork, no official map).
function LineMotif() {
  const stops = [24, 88, 152, 216, 280, 344, 408, 472];
  return (
    <svg
      viewBox="0 0 496 48"
      className="h-10 w-full max-w-md"
      aria-hidden="true"
      focusable="false"
    >
      <line
        x1="24"
        y1="24"
        x2="472"
        y2="24"
        stroke="var(--vs-pink)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {stops.map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy="24"
          r={i === 0 || i === stops.length - 1 ? 10 : 7}
          fill="var(--vs-bg)"
          stroke={i === stops.length - 1 ? "var(--vs-cyan)" : "var(--vs-pink)"}
          strokeWidth="4"
        />
      ))}
    </svg>
  );
}

export default function Teaser() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-10 px-6 py-16">
      <p className="inline-flex w-fit items-center gap-2 rounded-full border border-pink/40 bg-pink/10 px-4 py-2 text-sm font-semibold text-pink">
        <span className="size-2 animate-pulse rounded-full bg-pink" aria-hidden="true" />
        Live on 5 Dec 2026
      </p>

      <header className="flex flex-col gap-4">
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
          VaatSathi{" "}
          <span lang="mr" className="text-pink">
            वाटसाथी
          </span>
        </h1>
        <p className="text-xl leading-relaxed text-ink sm:text-2xl">
          Your Marathi / Hindi / English guide on Pune&apos;s Pink Line.
        </p>
        <p className="text-lg leading-relaxed text-muted">
          Built live on a moving metro train on 5 Dec 2026 at GDG Pune&apos;s Build
          with Gemini.
        </p>
      </header>

      <LineMotif />

      <ul className="flex flex-col gap-2 text-lg text-muted">
        <li lang="mr">पिंक लाइनवर तुमच्या भाषेत तुमचा वाटसाथी.</li>
        <li lang="hi">पिंक लाइन पर आपकी भाषा में आपका साथी.</li>
      </ul>

      <section aria-labelledby="team-heading" className="flex flex-col gap-3">
        <h2 id="team-heading" className="text-sm font-semibold uppercase tracking-widest text-cyan">
          Team · I²IT Pune
        </h2>
        <ul className="flex flex-wrap gap-2">
          {TEAM.map((m) => (
            <li
              key={m.name}
              className="rounded-xl border border-line bg-surface px-4 py-3 text-base"
            >
              {m.name}
              {m.role ? <span className="text-muted"> · {m.role}</span> : null}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <a
          href={REPO_URL}
          className="inline-flex min-h-11 w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-pink px-6 py-3 text-base font-semibold text-bg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cyan"
        >
          View the source on GitHub
        </a>
        <p className="text-sm text-muted">
          Gemini API (key and prompt testing in Google AI Studio) · Deployed on Google
          Cloud Run
        </p>
      </div>

      <footer className="border-t border-line pt-6 text-sm text-muted">
        GDG Pune · DevFest Pune 2026 · Build with Gemini: Pune Metro Edition
      </footer>
    </main>
  );
}
