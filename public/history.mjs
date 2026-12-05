// Activity history (added 5 Dec): what the rider did in each section, stored ONLY on this device
// (localStorage, max 300 entries). Never sent to a server. Photos, audio and GPS coordinates are not stored.
const KEY = 'vaatsathi-history-v1';
const MAX = 300;

const SECTION_LABELS = {
  stations: { en: 'Stations', mr: 'स्थानके', hi: 'स्टेशन' },
  assistant: { en: 'AI assistant', mr: 'AI सहाय्यक', hi: 'AI सहायक' },
  lastmile: { en: 'Last mile', mr: 'स्टेशनपासून पुढे', hi: 'स्टेशन से आगे' },
  commute: { en: 'Commute planner', mr: 'प्रवास नियोजन', hi: 'यात्रा योजना' },
  route: { en: 'Route copilot', mr: 'मार्ग सहाय्यक', hi: 'रूट सहायक' },
  tickets: { en: 'Tickets', mr: 'तिकीट', hi: 'टिकट' },
  line3d: { en: 'Pink Line 3D', mr: 'पिंक लाईन 3D', hi: 'पिंक लाइन 3D' },
  language: { en: 'Language', mr: 'भाषा', hi: 'भाषा' },
  navigation: { en: 'Navigation', mr: 'नेव्हिगेशन', hi: 'नेविगेशन' },
  reports: { en: 'Reports', mr: 'तक्रारी', hi: 'रिपोर्ट' },
  other: { en: 'Other', mr: 'इतर', hi: 'अन्य' }
};

export function sectionLabel(section, locale = 'en') {
  return (SECTION_LABELS[section] ?? SECTION_LABELS.other)[locale] ?? section;
}

export function readHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** logActivity('assistant', 'Asked: Which way is the lift?', { answer: 'Turn right…' }) */
export function logActivity(section, action, detail = {}) {
  try {
    const clean = Object.fromEntries(Object.entries(detail)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => [k, String(v).slice(0, 240)]));
    const entry = { at: new Date().toISOString(), section, action: String(action).slice(0, 200), detail: clean };
    const list = readHistory();
    list.unshift(entry);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
    document.dispatchEvent(new CustomEvent('vaatsathi:history', { detail: entry }));
  } catch {
    // storage full or blocked: history is best effort
  }
}

export function clearHistory() {
  try { localStorage.removeItem(KEY); } catch {}
  document.dispatchEvent(new CustomEvent('vaatsathi:history', { detail: null }));
}

export function historyCsv(locale = 'en') {
  const esc = v => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const rows = readHistory().map(e => [e.at, sectionLabel(e.section, locale), e.action,
    Object.entries(e.detail ?? {}).map(([k, v]) => `${k}: ${v}`).join(' | ')].map(esc).join(','));
  return ['time,section,action,detail', ...rows].join('\n');
}
