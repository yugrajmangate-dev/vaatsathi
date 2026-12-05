// Hand-drawn line glyphs (original; no icon library). 2px strokes, currentColor.
type P = { className?: string };
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const Mic = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
  </svg>
);

export const Camera = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" />
    <circle cx="12" cy="13.2" r="3.4" />
  </svg>
);

export const Send = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M4 12h14M13 6l6 6-6 6" />
  </svg>
);

export const Speaker = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
);

export const Walk = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <circle cx="13" cy="4.5" r="1.8" />
    <path d="M10.5 21l2-6.5-2.5-2.5.8-4.5 3.2 3.2 3 1M10.8 7.5 7.5 9.5 6.5 13M12.5 14.5 15 21" />
  </svg>
);

export const Bus = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <rect x="5" y="3.5" width="14" height="14" rx="2.5" />
    <path d="M5 11h14M7.5 20.5v-3M16.5 20.5v-3" />
    <circle cx="8.5" cy="14.3" r="0.6" fill="currentColor" />
    <circle cx="15.5" cy="14.3" r="0.6" fill="currentColor" />
  </svg>
);

// Auto-rickshaw: canopy + three wheels
export const Auto = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M3.5 16.5V11c0-3 2.5-5.5 6-5.5H14l4.5 5.5H21v5.5" />
    <path d="M9.5 5.5V16.5M3.5 11h15" />
    <circle cx="6.5" cy="17.5" r="2" />
    <circle cx="17.5" cy="17.5" r="2" />
  </svg>
);

export const ArrowOut = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M9 5H5v14h14v-4M13 4h7v7M20 4l-9 9" />
  </svg>
);

export const Chevron = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M9 6l6 6-6 6" />
  </svg>
);
