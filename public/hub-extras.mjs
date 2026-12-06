// Tickets + History sections (added 5 Dec). Rendered into #hub-tickets and #hub-history.
// Ticketing: VaatSathi does NOT sell tickets or take payments. It links to the official channels
// reported for Pune Metro (WhatsApp QR booking, the Pune Metro app, counters/TVMs, NCMC card).
import { clearHistory, historyCsv, logActivity, readHistory, sectionLabel } from '/history.mjs';
import { isBoardable, lineName, lines, stationName } from '/network.mjs';

const WHATSAPP = '919420101990'; // +91 94201 01990, reported by Punekar News (Nov 2026) for Lines 1, 2 and 3

const T = {
  en: {
    ticketsTitle: 'Buy a metro ticket', ticketsIntro: 'VaatSathi does not sell tickets. These open the official Pune Metro channels.',
    wa: 'Book a QR ticket on WhatsApp', waSub: '+91 94201 01990 · send "Hi" → Book Now → choose Line 3 (Pink) or Line 1 & 2',
    app: 'Pune Metro app', appSub: 'Search “Pune Metro” in your app store; it has separate booking for Line 3 and Lines 1 & 2',
    play: 'Google Play', ios: 'App Store',
    counter: 'At the station', counterSub: 'Ticket counters and ticket vending machines; NCMC / One Pune card recharge at counters',
    transfer: 'Changing between Line 3 and Lines 1/2 at District Court currently needs two separate QR tickets.',
    verify: 'Source: Punekar News and Free Press Journal (Nov 2026). Confirm in the official app before paying.',
    historyTitle: 'My history', historyIntro: 'What you did in each section. Stored only on this phone; never sent anywhere.',
    all: 'All sections', empty: 'No activity yet.', clear: 'Clear history', csv: 'Download CSV', confirmClear: 'Delete all history on this device?'
  },
  mr: {
    ticketsTitle: 'मेट्रो तिकीट घ्या', ticketsIntro: 'वाटसाथी तिकीट विकत नाही. हे पर्याय अधिकृत पुणे मेट्रो सेवा उघडतात.',
    wa: 'WhatsApp वर QR तिकीट बुक करा', waSub: '+91 94201 01990 · "Hi" पाठवा → Book Now → लाईन 3 (पिंक) किंवा लाईन 1 व 2 निवडा',
    app: 'पुणे मेट्रो ॲप', appSub: 'ॲप स्टोअरमध्ये “Pune Metro” शोधा; लाईन 3 आणि लाईन 1 व 2 साठी वेगळे बुकिंग',
    play: 'Google Play', ios: 'App Store',
    counter: 'स्टेशनवर', counterSub: 'तिकीट काउंटर आणि तिकीट मशीन; NCMC / वन पुणे कार्ड रिचार्ज काउंटरवर',
    transfer: 'जिल्हा न्यायालय येथे लाईन 3 आणि लाईन 1/2 मध्ये बदल करताना सध्या दोन वेगळी QR तिकिटे लागतात.',
    verify: 'स्रोत: पुणेकर न्यूज आणि फ्री प्रेस जर्नल (नोव्हें. 2026). पैसे देण्यापूर्वी अधिकृत ॲपमध्ये खात्री करा.',
    historyTitle: 'माझा इतिहास', historyIntro: 'प्रत्येक विभागात तुम्ही काय केले. फक्त या फोनवर साठवले जाते; कुठेही पाठवले जात नाही.',
    all: 'सर्व विभाग', empty: 'अजून काही नोंद नाही.', clear: 'इतिहास पुसा', csv: 'CSV डाउनलोड करा', confirmClear: 'या फोनवरील सर्व इतिहास पुसायचा?'
  },
  hi: {
    ticketsTitle: 'मेट्रो टिकट लें', ticketsIntro: 'वाटसाथी टिकट नहीं बेचता. ये विकल्प आधिकारिक पुणे मेट्रो सेवा खोलते हैं.',
    wa: 'WhatsApp पर QR टिकट बुक करें', waSub: '+91 94201 01990 · "Hi" भेजें → Book Now → लाइन 3 (पिंक) या लाइन 1 और 2 चुनें',
    app: 'पुणे मेट्रो ऐप', appSub: 'ऐप स्टोर में “Pune Metro” खोजें; लाइन 3 और लाइन 1 व 2 के लिए अलग बुकिंग',
    play: 'Google Play', ios: 'App Store',
    counter: 'स्टेशन पर', counterSub: 'टिकट काउंटर और टिकट मशीन; NCMC / वन पुणे कार्ड रिचार्ज काउंटर पर',
    transfer: 'ज़िला न्यायालय पर लाइन 3 और लाइन 1/2 के बीच बदलने पर अभी दो अलग QR टिकट लगते हैं.',
    verify: 'स्रोत: पुणेकर न्यूज़ और फ़्री प्रेस जर्नल (नवं. 2026). भुगतान से पहले आधिकारिक ऐप में पुष्टि करें.',
    historyTitle: 'मेरा इतिहास', historyIntro: 'हर सेक्शन में आपने क्या किया. सिर्फ़ इसी फ़ोन पर सेव; कहीं नहीं भेजा जाता.',
    all: 'सभी सेक्शन', empty: 'अभी कोई गतिविधि नहीं.', clear: 'इतिहास मिटाएँ', csv: 'CSV डाउनलोड करें', confirmClear: 'इस फ़ोन का पूरा इतिहास मिटाएँ?'
  }
};
const lang = () => (T[document.documentElement.lang] ? document.documentElement.lang : 'en');
const tt = k => T[lang()][k] ?? T.en[k];
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  n.append(...kids.filter(k => k !== null && k !== undefined));
  return n;
};

const card = (href, icon, title, sub, section, extra) =>
  el('a', { class: 'vx-card', href, target: '_blank', rel: 'noopener noreferrer',
    onclick: () => logActivity('tickets', `Opened: ${title}`, { link: href }) },
    el('span', { class: 'vx-icon', 'aria-hidden': 'true' }, icon),
    el('span', {}, el('strong', {}, title), el('small', {}, sub), extra));

function renderTickets() {
  const host = document.getElementById('hub-tickets');
  if (!host) return;
  const station = (() => { try { return document.getElementById('station')?.value || ''; } catch { return ''; } })();
  const waText = encodeURIComponent('Hi');
  host.replaceChildren(
    el('h3', { id: 'hub-tickets-title' }, tt('ticketsTitle')),
    el('p', { class: 'vx-muted' }, tt('ticketsIntro')),
    el('div', { class: 'vx-grid' },
      card(`https://wa.me/${WHATSAPP}?text=${waText}`, '✆', tt('wa'), tt('waSub')),
      el('div', { class: 'vx-card vx-static' },
        el('span', { class: 'vx-icon', 'aria-hidden': 'true' }, '▣'),
        el('span', {}, el('strong', {}, tt('app')), el('small', {}, tt('appSub')),
          el('span', { class: 'vx-links' },
            el('a', { href: 'https://play.google.com/store/apps/details?id=org.mahametro.punemobileapp', target: '_blank', rel: 'noopener noreferrer', onclick: () => logActivity('tickets', 'Opened: Pune Metro official app (Google Play)') }, tt('play') + ' ↗'),
            el('a', { href: 'https://apps.apple.com/in/app/pune-metro-official-app/id1571012648', target: '_blank', rel: 'noopener noreferrer', onclick: () => logActivity('tickets', 'Opened: Pune Metro official app (App Store)') }, tt('ios') + ' ↗')))),
      el('div', { class: 'vx-card vx-static' },
        el('span', { class: 'vx-icon', 'aria-hidden': 'true' }, '⌂'),
        el('span', {}, el('strong', {}, tt('counter') + (station ? ` · ${station}` : '')), el('small', {}, tt('counterSub'))))),
    el('p', { class: 'vx-note' }, tt('transfer')),
    el('p', { class: 'vx-muted vx-small' }, tt('verify'))
  );
}

let filter = 'all';
function renderHistory() {
  const host = document.getElementById('hub-history');
  if (!host) return;
  const list = readHistory();
  const sections = [...new Set(list.map(e => e.section))];
  const fmt = new Intl.DateTimeFormat(`${lang()}-IN`, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
  const shown = filter === 'all' ? list : list.filter(e => e.section === filter);
  const select = el('select', { 'aria-label': tt('all'), onchange: e => { filter = e.target.value; renderHistory(); } },
    el('option', { value: 'all' }, `${tt('all')} (${list.length})`),
    ...sections.map(s => {
      const o = el('option', { value: s }, `${sectionLabel(s, lang())} (${list.filter(e => e.section === s).length})`);
      if (s === filter) o.selected = true;
      return o;
    }));
  host.replaceChildren(
    el('h3', { id: 'hub-history-title' }, tt('historyTitle')),
    el('p', { class: 'vx-muted' }, tt('historyIntro')),
    el('div', { class: 'vx-actions' },
      select,
      el('button', { type: 'button', onclick: () => {
        const blob = new Blob([historyCsv(lang())], { type: 'text/csv' });
        const a = el('a', { href: URL.createObjectURL(blob), download: 'vaatsathi-history.csv' });
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } }, tt('csv')),
      el('button', { type: 'button', class: 'vx-danger', onclick: () => { if (confirm(tt('confirmClear'))) { clearHistory(); filter = 'all'; } } }, tt('clear'))),
    shown.length
      ? el('ol', { class: 'vx-timeline' }, ...shown.slice(0, 150).map(e => el('li', {},
          el('span', { class: 'vx-dot', 'aria-hidden': 'true' }),
          el('div', {},
            el('div', { class: 'vx-meta' }, el('b', {}, sectionLabel(e.section, lang())), ' · ', el('time', { datetime: e.at }, fmt.format(new Date(e.at)))),
            el('div', { class: 'vx-action' }, e.action),
            Object.keys(e.detail ?? {}).length
              ? el('div', { class: 'vx-detail' }, Object.entries(e.detail).map(([k, v]) => `${k}: ${v}`).join(' · '))
              : null))))
      : el('p', { class: 'vx-muted' }, tt('empty'))
  );
}

// ---- styles (scoped with vx-) ----
document.head.append(el('style', {}, `
#hub-tickets .vx-grid{display:grid;gap:.75rem;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin:1rem 0}
.vx-card{display:flex;gap:.8rem;align-items:flex-start;padding:1rem;border:1px solid var(--line,#2a2a3a);border-radius:14px;text-decoration:none;color:inherit;background:var(--panel,#14141f);min-height:88px}
a.vx-card:hover{border-color:var(--theme,#ff7eb6)}
.vx-card strong{display:block;font-size:1.02rem}.vx-card small{display:block;color:var(--muted,#a1a1b5);margin-top:.25rem;line-height:1.4}
.vx-icon{flex:0 0 40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--rose,#ff7eb622);color:var(--theme,#ff7eb6);font-size:1.2rem}
.vx-links{display:flex;gap:.6rem;margin-top:.5rem;flex-wrap:wrap}.vx-links a{color:var(--theme,#ff7eb6);font-weight:700}
.vx-note{border-left:4px solid var(--theme,#ff7eb6);padding:.5rem .75rem;background:var(--panel,#14141f);border-radius:8px}
.vx-muted{color:var(--muted,#a1a1b5)}.vx-small{font-size:.8rem}
.vx-actions{display:flex;gap:.5rem;flex-wrap:wrap;margin:.75rem 0}
.vx-actions select,.vx-actions button{min-height:44px;border-radius:10px;padding:0 .8rem;font:inherit;font-weight:600;border:1px solid var(--line,#2a2a3a);background:var(--panel,#14141f);color:inherit}
.vx-danger{color:#ff8a8a!important}
.vx-timeline{list-style:none;margin:0;padding:0 0 0 .4rem;border-left:3px solid var(--rose,#ff7eb655)}
.vx-timeline li{position:relative;padding:.55rem 0 .55rem 1rem}
.vx-dot{position:absolute;left:-.62rem;top:.95rem;width:.85rem;height:.85rem;border-radius:50%;background:var(--theme,#ff7eb6);border:3px solid var(--bg,#0b0b12)}
.vx-meta{font-size:.78rem;color:var(--muted,#a1a1b5)}.vx-action{font-weight:600}.vx-detail{font-size:.82rem;color:var(--muted,#a1a1b5);overflow-wrap:anywhere}
`));

renderTickets();
renderHistory();
document.addEventListener('vaatsathi:history', () => renderHistory());
new MutationObserver(() => { renderTickets(); renderHistory(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

// ---- cross-section logging hooks (no changes needed inside the other modules) ----
let autoAt = 0;
document.addEventListener('vaatsathi:station-auto', () => { autoAt = Date.now(); });
// pinStation() fires "confirmed" just before "auto"; wait a tick so an auto-detection is logged once.
document.addEventListener('vaatsathi:station-confirmed', e => setTimeout(() => {
  if (Date.now() - autoAt > 500) logActivity('stations', 'Station selected', { station: e.detail });
}, 0));
document.addEventListener('vaatsathi:station-auto', e => logActivity('stations', 'Station detected automatically', { station: e.detail?.id, line: e.detail?.line }));
let lastHash = location.hash;
addEventListener('hashchange', () => {
  if (location.hash && location.hash !== lastHash) logActivity('navigation', `Opened section ${location.hash.slice(1)}`);
  lastHash = location.hash;
  if (location.hash === '#hub-tickets') renderTickets();
});
new MutationObserver(() => logActivity('language', `Language: ${document.documentElement.lang}`))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
for (const form of document.querySelectorAll('form')) {
  form.addEventListener('submit', () => {
    const id = form.id || 'form';
    if (id === 'ask-form' || id === 'journey-form') return; // logged with richer detail by app.js / mobility.mjs
    const section = id === 'ask-form' ? 'assistant' : id === 'journey-form' ? 'commute' : /report|civic|access|safety|issue/i.test(id) ? 'reports' : 'other';
    const fields = Object.fromEntries([...form.querySelectorAll('input[type=text],input:not([type]),textarea,select')]
      .filter(f => (f.id || f.name) && f.value && !/position|coord/i.test(f.id || f.name)).slice(0, 6).map(f => [f.id || f.name, f.value]));
    logActivity(section, `Submitted ${id}`, fields);
  });
}

// ---- "You are at" board on top of the AI assistant (from the first VaatSathi build) ----
const HERE = {
  en: { at: 'You are at', choose: 'Choose your station', change: 'Change', closed: 'not open yet', of: 'stop' },
  mr: { at: 'तुम्ही येथे आहात', choose: 'तुमचे स्टेशन निवडा', change: 'बदला', closed: 'अजून सुरू नाही', of: 'स्टेशन' },
  hi: { at: 'आप यहाँ हैं', choose: 'अपना स्टेशन चुनें', change: 'बदलें', closed: 'अभी शुरू नहीं', of: 'स्टेशन' }
};
const ht = k => HERE[lang()][k] ?? HERE.en[k];
function currentStationId() {
  try { return JSON.parse(localStorage.getItem('vaatsathi-current-station') ?? 'null'); } catch { return null; }
}
function renderHere(id = currentStationId()) {
  const host = document.getElementById('here-board');
  if (!host) return;
  const l = lang();
  let active = null;
  try { active = JSON.parse(localStorage.getItem('vaatsathi-line') ?? 'null'); } catch {}
  const onLine = key => lines[key]?.stations.some(([stop]) => stop === id);
  // interchanges (District Court) belong to several lines: prefer the line the rider has open
  const lineId = id && (onLine(active) ? active : Object.keys(lines).find(onLine));
  if (!lineId) {
    host.replaceChildren(el('a', { class: 'here-empty', href: '#stations-board' }, '📍 ' + ht('choose') + ' →'));
    return;
  }
  const stops = lines[lineId].stations.map(([stop]) => stop);
  const i = stops.indexOf(id);
  const names = [...new Set(['mr', 'hi', 'en'].map(x => stationName(id, x)))].filter(n => n !== stationName(id, l));
  const neighbour = (stop, terminus, arrow) => el('div', { class: 'here-next' },
    el('span', { class: 'here-arrow', 'aria-hidden': 'true' }, arrow),
    el('span', {},
      el('small', {}, stationName(terminus, l)),
      el('b', {}, stop ? stationName(stop, l) + (isBoardable(stop) ? '' : ` (${ht('closed')})`) : '—')));
  host.replaceChildren(
    el('div', { class: 'here-top' },
      el('div', {},
        el('p', { class: 'here-label' }, ht('at') + ' · ' + lineName(lineId, l)),
        el('h2', { class: 'here-name', lang: l }, stationName(id, l)),
        el('p', { class: 'here-alt' }, names.join(' · '))),
      el('div', { class: 'here-side' },
        el('span', { class: 'here-count' }, `${String(i + 1).padStart(2, '0')}/${stops.length}`),
        el('a', { class: 'here-change', href: '#stations-board' }, ht('change')))),
    el('div', { class: 'here-grid' },
      neighbour(stops[i - 1], stops[0], '↑'),
      neighbour(stops[i + 1], stops[stops.length - 1], '↓')));
}
document.head.append(el('style', {}, `
.here-board{margin:0 0 1rem;border:1px solid var(--line,#2a2a3a);border-radius:16px;overflow:hidden;background:var(--panel,#14141f)}
.here-board:empty{display:none}
.here-top{display:flex;justify-content:space-between;gap:.75rem;padding:.9rem 1rem .8rem;border-top:6px solid var(--theme,#ff7eb6)}
.here-label{margin:0;font-size:.72rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted,#a1a1b5)}
:lang(mr) .here-label,:lang(hi) .here-label{letter-spacing:normal;font-size:.82rem}
.here-name{margin:.15rem 0 0;font-size:clamp(1.6rem,5vw,2.3rem);line-height:1.05}
.here-alt{margin:.25rem 0 0;color:var(--muted,#a1a1b5);font-size:.85rem}
.here-side{display:flex;flex-direction:column;align-items:flex-end;gap:.5rem}
.here-count{font-family:ui-monospace,monospace;border:1px solid var(--line,#2a2a3a);border-radius:8px;padding:.15rem .5rem;color:var(--muted,#a1a1b5)}
.here-change{min-height:44px;display:inline-flex;align-items:center;padding:0 .8rem;border:1px solid var(--line,#2a2a3a);border-radius:10px;font-weight:700;text-decoration:none;color:var(--theme,#ff7eb6)}
.here-grid{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--line,#2a2a3a)}
.here-next{display:flex;gap:.5rem;align-items:center;padding:.55rem 1rem;min-height:52px}
.here-next+.here-next{border-left:1px solid var(--line,#2a2a3a)}
.here-next small{display:block;font-size:.66rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#a1a1b5)}
.here-next b{display:block;font-size:.92rem}
.here-arrow{color:var(--theme,#ff7eb6);font-weight:900;font-size:1.2rem}
.here-empty{display:block;padding:1rem;font-weight:800;text-decoration:none;color:var(--theme,#ff7eb6)}
`));
renderHere();
document.addEventListener('vaatsathi:station-confirmed', e => renderHere(e.detail));
document.addEventListener('vaatsathi:station-auto', e => renderHere(e.detail?.id));
for (const b of document.querySelectorAll('[data-line-choice]')) b.addEventListener('click', () => setTimeout(() => renderHere(), 0));
new MutationObserver(() => renderHere()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
