// Floating chat assistant (added 5 Dec): a chat button in the bottom-right corner on every screen.
// Questions go to the same Gemini endpoint as the sign assistant (/api/assist, text only), with the
// rider's current station and line as context. Replies can be read aloud. Nothing is stored on the
// server; the conversation lives in this tab and a one-line summary goes to "My history".
import { logActivity } from '/history.mjs';
import { lineName, lines, stationName } from '/network.mjs';
import { stationCoordinates } from '/station-data.mjs';

const T = {
  en: { title: 'Ask VaatSathi', hint: 'Ask anything about your metro trip.', place: 'Type your question…', send: 'Send',
    thinking: 'Gemini is thinking… (can take up to 30 s today)', error: 'Gemini is busy right now. Please try again in a moment.',
    at: 'You are at', none: 'No station selected', listen: 'Listen', maps: 'Open in Google Maps', open: 'Open chat assistant', close: 'Close chat',
    hello: 'Namaste! Ask me about your station, exits, lifts, tickets or how to reach your destination.',
    chips: ['Where is the lift?', 'Which side for District Court?', 'How do I buy a ticket?', 'How do I reach Hinjawadi Phase 1?'] },
  mr: { title: 'वाटसाथीला विचारा', hint: 'तुमच्या मेट्रो प्रवासाबद्दल काहीही विचारा.', place: 'तुमचा प्रश्न लिहा…', send: 'पाठवा',
    thinking: 'Gemini विचार करत आहे… (आज ३० सेकंद लागू शकतात)', error: 'Gemini सध्या व्यस्त आहे. थोड्या वेळाने पुन्हा प्रयत्न करा.',
    at: 'तुम्ही येथे आहात', none: 'स्टेशन निवडलेले नाही', listen: 'ऐका', maps: 'Google Maps मध्ये उघडा', open: 'चॅट सहाय्यक उघडा', close: 'चॅट बंद करा',
    hello: 'नमस्कार! स्टेशन, बाहेर पडण्याचा मार्ग, लिफ्ट, तिकीट किंवा पुढे कसे जायचे ते विचारा.',
    chips: ['लिफ्ट कुठे आहे?', 'जिल्हा न्यायालयाकडे कोणती बाजू?', 'तिकीट कसे घ्यायचे?', 'हिंजवडी फेज १ ला कसे जायचे?'] },
  hi: { title: 'वाटसाथी से पूछें', hint: 'अपनी मेट्रो यात्रा के बारे में कुछ भी पूछें.', place: 'अपना सवाल लिखें…', send: 'भेजें',
    thinking: 'Gemini सोच रहा है… (आज ३० सेकंड तक लग सकते हैं)', error: 'Gemini अभी व्यस्त है. थोड़ी देर बाद फिर कोशिश करें.',
    at: 'आप यहाँ हैं', none: 'कोई स्टेशन नहीं चुना', listen: 'सुनें', maps: 'Google Maps में खोलें', open: 'चैट सहायक खोलें', close: 'चैट बंद करें',
    hello: 'नमस्ते! स्टेशन, निकास, लिफ़्ट, टिकट या आगे कैसे जाना है, पूछें.',
    chips: ['लिफ़्ट कहाँ है?', 'ज़िला न्यायालय के लिए कौन सी तरफ़?', 'टिकट कैसे लें?', 'हिंजवडी फेज़ 1 कैसे पहुँचें?'] }
};
const lang = () => (T[document.documentElement.lang] ? document.documentElement.lang : 'en');
const t = k => T[lang()][k] ?? T.en[k];
const read = key => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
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

function context() {
  const id = read('vaatsathi-current-station');
  const active = read('vaatsathi-line');
  const onLine = key => lines[key]?.stations.some(([s]) => s === id);
  const line = id && (onLine(active) ? active : Object.keys(lines).find(onLine));
  return { id, line, name: id ? stationName(id, 'en') : '', label: id ? `${stationName(id, lang())} · ${lineName(line, lang())}` : t('none') };
}

// ---- UI ----
const fab = el('button', { type: 'button', class: 'vs-chat-fab', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
  el('span', { 'aria-hidden': 'true', class: 'vs-chat-icon' }));
fab.querySelector('.vs-chat-icon').innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v10H9l-5 4z"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="12" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/></svg>';
const log = el('div', { class: 'vs-chat-log', role: 'log', 'aria-live': 'polite' });
const input = el('textarea', { class: 'vs-chat-input', rows: '1', maxlength: '400' });
const sendBtn = el('button', { type: 'submit', class: 'vs-chat-send' });
const chips = el('div', { class: 'vs-chat-chips' });
const where = el('p', { class: 'vs-chat-where' });
const title = el('strong', { id: 'vs-chat-title' });
const hint = el('p', { class: 'vs-chat-hint' });
const closeBtn = el('button', { type: 'button', class: 'vs-chat-close' }, '×');
const form = el('form', { class: 'vs-chat-form' }, input, sendBtn);
const panel = el('section', { class: 'vs-chat-panel', role: 'dialog', 'aria-labelledby': 'vs-chat-title', hidden: '' },
  el('header', { class: 'vs-chat-head' }, el('div', {}, title, where), closeBtn),
  log, chips, hint, form);
document.body.append(fab, panel);

function bubble(who, text, extra) {
  const b = el('div', { class: `vs-msg vs-${who}` }, el('div', { class: 'vs-msg-text' }, text), extra);
  log.append(b);
  log.scrollTop = log.scrollHeight;
  return b;
}
function speak(text) {
  // Prefer Gemini's voice; fall back to the device voice.
  fetch('/api/speech', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(25000) })
    .then(r => (r.ok ? r.blob() : Promise.reject()))
    .then(blob => { const a = new Audio(URL.createObjectURL(blob)); return a.play(); })
    .catch(() => {
      const u = new SpeechSynthesisUtterance(text);
      const v = speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith(lang())) ||
        speechSynthesis.getVoices().find(x => /-in$/i.test(x.lang));
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = 0.9;
      speechSynthesis.speak(u);
    });
}
function renderChrome() {
  title.textContent = t('title');
  hint.textContent = t('hint');
  input.placeholder = t('place');
  sendBtn.textContent = t('send');
  fab.setAttribute('aria-label', t('open'));
  closeBtn.setAttribute('aria-label', t('close'));
  where.textContent = `📍 ${t('at')}: ${context().label}`;
  chips.replaceChildren(...t('chips').map(q => el('button', { type: 'button', class: 'vs-chip', onclick: () => ask(q) }, q)));
  if (!log.children.length) bubble('bot', t('hello'));
}
function open(state) {
  panel.hidden = !state;
  fab.setAttribute('aria-expanded', String(state));
  fab.classList.toggle('vs-open', state);
  if (state) { renderChrome(); setTimeout(() => input.focus(), 50); logActivity('assistant', 'Opened the chat assistant'); }
}
fab.addEventListener('click', () => open(panel.hidden));
closeBtn.addEventListener('click', () => { open(false); fab.focus(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); fab.focus(); } });

let busy = false;
const history = []; // last turns, sent so follow-up questions make sense
async function ask(question) {
  question = question.trim();
  if (!question || busy) return;
  busy = true;
  input.value = '';
  bubble('me', question);
  const wait = bubble('bot', t('thinking'));
  wait.classList.add('vs-wait');
  const ctx = context();
  try {
    const r = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: lang(), station: ctx.id || undefined, line: ctx.line || undefined, history: history.slice(-6), question }),
      signal: AbortSignal.timeout(115000) // the server's Gemini retry budget is ~105 s
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.reply) throw new Error(data.error || 'upstream');
    wait.remove();
    const reply = data.reply;
    const actions = el('div', { class: 'vs-actions' },
      el('button', { type: 'button', class: 'vs-listen', onclick: () => speak(reply) }, '🔊 ' + t('listen')));
    if (data.destination) {
      const c = ctx.id && stationCoordinates[ctx.id];
      const url = 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', ...(c ? { origin: c.join(',') } : {}), destination: data.destination, travelmode: 'transit' });
      actions.append(el('a', { class: 'vs-listen', href: url, target: '_blank', rel: 'noopener noreferrer' }, '🗺 ' + t('maps')));
    }
    bubble('bot', reply, actions);
    history.push({ role: 'user', text: question }, { role: 'model', text: reply });
    let autoSpeak = true;
    try { autoSpeak = localStorage.getItem('vaatsathi-auto-speak') !== 'off'; } catch {}
    if (autoSpeak) speak(reply);
    logActivity('assistant', `Chat: ${question}`, { station: ctx.name, reply: reply.slice(0, 120) });
  } catch {
    wait.remove();
    bubble('bot', t('error')).classList.add('vs-err');
  } finally {
    busy = false;
  }
}
form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input.value); } });
new MutationObserver(() => { if (!panel.hidden) renderChrome(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
document.addEventListener('vaatsathi:station-confirmed', () => { if (!panel.hidden) renderChrome(); });
document.addEventListener('vaatsathi:station-auto', () => { if (!panel.hidden) renderChrome(); });

document.head.append(el('style', {}, `
.vs-chat-fab{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:60;width:62px;height:62px;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,var(--theme,#ff7eb6),#7c4dff);box-shadow:0 10px 30px #0007,0 0 0 4px color-mix(in srgb,var(--theme,#ff7eb6) 25%,transparent);transition:transform .2s}
.vs-chat-fab:hover{transform:scale(1.06)}
.vs-chat-fab::after{content:'';position:absolute;inset:-6px;border-radius:50%;border:2px solid var(--theme,#ff7eb6);opacity:.6;animation:vs-ping 2.4s ease-out infinite}
.vs-chat-fab.vs-open::after{display:none}
@keyframes vs-ping{0%{transform:scale(.9);opacity:.7}100%{transform:scale(1.35);opacity:0}}
@media (prefers-reduced-motion:reduce){.vs-chat-fab::after{animation:none}}
.vs-chat-panel{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:92px;z-index:61;width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 120px));display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:var(--bg,#0b0b12);color:var(--ink,#f5f5f7);border:1px solid var(--line,#2a2a3a);box-shadow:0 24px 60px #000a}
.vs-chat-panel[hidden]{display:none}
.vs-chat-head{display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem;padding:.9rem 1rem;background:linear-gradient(135deg,color-mix(in srgb,var(--theme,#ff7eb6) 22%,var(--panel,#14141f)),var(--panel,#14141f));border-bottom:1px solid var(--line,#2a2a3a)}
.vs-chat-head strong{font-size:1.05rem}
.vs-chat-where{margin:.2rem 0 0;font-size:.8rem;color:var(--muted,#a1a1b5)}
.vs-chat-close{min-width:44px;min-height:44px;border-radius:12px;border:1px solid var(--line,#2a2a3a);background:transparent;color:inherit;font-size:1.4rem;cursor:pointer}
.vs-chat-log{flex:1;overflow-y:auto;padding:1rem;display:flex;flex-direction:column;gap:.6rem}
.vs-msg{max-width:85%;padding:.6rem .8rem;border-radius:16px;line-height:1.45;font-size:.95rem}
.vs-bot{align-self:flex-start;background:var(--panel,#14141f);border:1px solid var(--line,#2a2a3a);border-bottom-left-radius:4px}
.vs-me{align-self:flex-end;background:var(--theme,#ff7eb6);color:#1a0b12;border-bottom-right-radius:4px;font-weight:600}
.vs-wait .vs-msg-text{color:var(--muted,#a1a1b5);animation:vs-blink 1.4s ease-in-out infinite}
@keyframes vs-blink{50%{opacity:.45}}
.vs-err{border-color:#ff8a8a!important;color:#ff8a8a}
.vs-actions{display:flex;gap:.4rem;flex-wrap:wrap}
.vs-listen{display:inline-flex;align-items:center;text-decoration:none;margin-top:.45rem;min-height:36px;padding:0 .7rem;border-radius:10px;border:1px solid var(--line,#2a2a3a);background:transparent;color:var(--theme,#ff7eb6);font-weight:700;cursor:pointer}
.vs-chat-chips{display:flex;gap:.4rem;overflow-x:auto;padding:0 1rem .5rem}
.vs-chip{flex:none;min-height:36px;padding:0 .75rem;border-radius:999px;border:1px solid var(--line,#2a2a3a);background:var(--panel,#14141f);color:inherit;font-size:.82rem;cursor:pointer;white-space:nowrap}
.vs-chip:hover{border-color:var(--theme,#ff7eb6)}
.vs-chat-hint{margin:0;padding:0 1rem .4rem;font-size:.75rem;color:var(--muted,#a1a1b5)}
.vs-chat-form{display:flex;gap:.5rem;padding:.75rem;border-top:1px solid var(--line,#2a2a3a);background:var(--panel,#14141f)}
.vs-chat-input{flex:1;resize:none;min-height:44px;max-height:120px;padding:.65rem .8rem;border-radius:12px;border:1px solid var(--line,#2a2a3a);background:var(--bg,#0b0b12);color:inherit;font:inherit}
.vs-chat-send{min-height:44px;padding:0 1rem;border:0;border-radius:12px;background:var(--theme,#ff7eb6);color:#1a0b12;font-weight:800;cursor:pointer}
@media (max-width:520px){.vs-chat-panel{right:8px;left:8px;width:auto;bottom:86px;height:calc(100vh - 110px)}}
`));
