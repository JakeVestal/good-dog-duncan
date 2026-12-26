import * as L from './logic.js';
import { createStore, newId } from './store.js';
import { esc, timeline, daily, places, growthLine } from './charts.js';

const { TYPES, PLACES, MIN, HOUR } = L;
const $ = (q) => document.querySelector(q);
const main = $('#main'), sheet = $('#sheet'), toastEl = $('#toast'), tipEl = $('#tip');

let st = { ready: false };
let store = null;
let view = ['today', 'turns', 'trends', 'duncan'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
let range = 7;
let meId = null;
try { meId = localStorage.getItem('duncan.me'); } catch {}
let draft = null; // what the open sheet is editing

const people = () => st.settings?.people || [];
const person = (id) => people().find((p) => p.id === id);
const nameOf = (id) => person(id)?.name || 'Someone';
const idx = (id) => people().findIndex((p) => p.id === id);
const chip = (id) => (person(id) ? `<span class="who w${idx(id)}">${esc(nameOf(id))}</span>` : '<span class="who none">Open</span>');
const dateLabel = (ms) => {
  const k = L.dayKey(ms), now = Date.now();
  if (k === L.dayKey(now)) return 'Today';
  if (k === L.dayKey(L.dayAt(now, -1))) return 'Yesterday';
  return new Date(ms).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
};
const longDay = (key) => new Date(L.keyToMs(key)).toLocaleDateString('en-US', { weekday: 'long' });
const localInput = (ms) => `${L.dayKey(ms)}T${new Date(ms).toTimeString().slice(0, 5)}`;

// ---------- Duncan's face ----------
const face = (mood) => {
  const eyes = mood === 'sleep'
    ? '<path d="M33 50q5 4 10 0M57 50q5 4 10 0" stroke="#f6efe8" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    : `<circle cx="38" cy="49" r="${mood === 'now' ? 5.4 : 4.4}" fill="#f6efe8"/><circle cx="62" cy="49" r="${mood === 'now' ? 5.4 : 4.4}" fill="#f6efe8"/><circle cx="38.6" cy="49.4" r="2.8" fill="#0d0b0a"/><circle cx="62.6" cy="49.4" r="2.8" fill="#0d0b0a"/>`;
  const lift = mood === 'now' ? -3 : 0;
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M22 26Q8 30 8 54q0 12 8 12 9 0 12-22zM78 26q14 4 14 28 0 12-8 12-9 0-12-22z" fill="#2b2421"/>
    <path d="M50 14c-22 0-32 14-32 33 0 22 12 41 32 41s32-19 32-41c0-19-10-33-32-33z" fill="#3a312c"/>
    <path d="M50 58c-13 0-21 6-21 15 0 9 9 15 21 15s21-6 21-15c0-9-8-15-21-15z" fill="#c67a3c"/>
    <ellipse cx="38" cy="${37 + lift}" rx="5.4" ry="3.8" fill="#c67a3c"/><ellipse cx="62" cy="${37 + lift}" rx="5.4" ry="3.8" fill="#c67a3c"/>
    ${eyes}<path d="M42 61h16q2 0 1 3-3 7-9 7t-9-7q-1-3 1-3z" fill="#0d0b0a"/>
    <path d="M50 71v5m-8 1q4 4 8-1 4 5 8 1" stroke="#0d0b0a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${mood === 'now' ? '<path d="M46 79h8v5q0 4-4 4t-4-4z" fill="#e88a8a"/>' : ''}</svg>`;
};

// ---------- views ----------
// The page can briefly report no width while hidden or rotating.
const chartWidth = () => Math.max(220, Math.min(main.clientWidth, 720) - 64);

function hero(now) {
  const s = st.settings, n = L.nextPotty(st.events, s, now), d = L.onDuty(s, st.days, st.duty, now);
  const why = {
    hold: () => (now - n.at < 2 * MIN ? 'He just peed' : `${L.fmtDur(now - n.at)} since his last pee`),
    eat: () => `He ate at ${L.fmtTime(n.at)}`,
    drink: () => `He drank at ${L.fmtTime(n.at)}`,
    wake: () => `He woke up at ${L.fmtTime(n.at)}`,
    play: () => `He finished playing at ${L.fmtTime(n.at)}`,
    retry: () => `Nothing happened at ${L.fmtTime(n.at)}, so try again`,
  }[n.why];
  let small, big, sub, mood = L.isNight(now, s) ? 'sleep' : 'calm';
  if (n.due == null) {
    [small, big, sub] = ['Next potty trip', 'Not sure yet', 'Log his next pee to start the clock.'];
  } else if (now >= n.due) {
    mood = 'now';
    const over = now - n.due;
    [small, big, sub] = [over >= 5 * MIN ? `Due ${L.fmtDur(over)} ago` : 'Potty time', 'Take him out', why()];
  } else {
    [small, big, sub] = ['Next potty trip in', L.fmtDur(n.due - now), `By ${L.fmtTime(n.due)}. ${why()}.`];
  }
  const mine = d.who && d.who === meId;
  return `<section class="hero ${mood === 'now' ? 'due' : ''}">
    <div class="hero-top"><div><p class="small">${small}</p><p class="big">${big}</p></div>${face(mood)}</div>
    <p class="sub">${sub}</p>
    <div class="duty"><p>${d.who ? `<b>${mine ? 'You have' : `${esc(nameOf(d.who))} has`} Duncan</b>` : '<b>Nobody has Duncan</b>'}<br><span>${d.block.label} turn, until ${L.fmtTime(d.block.to)}</span></p>
      ${mine ? '<button class="btn light" data-act="handoff">Hand off</button>' : '<button class="btn light" data-act="take">I’ve got him</button>'}</div>
  </section>`;
}

const ICON = {
  pee: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  poop: '<path d="M5 19.5a3 3 0 0 1 0-6h.6a2.8 2.8 0 0 1 1.9-4.6h1C10 8 11 6.5 10.5 4c3 .5 5 2.5 4.5 4.9h1.5a2.8 2.8 0 0 1 1.9 4.6h.6a3 3 0 0 1 0 6z"/>',
  eat: '<path d="M3 12h18l-2 7H5zM6 9.5a2 2 0 0 1 3-1.5 3 3 0 0 1 6 0 2 2 0 0 1 3 1.5"/>',
  drink: '<path d="M3 11h18l-2 8H5zM7 7q1.7-2 3.3 0t3.3 0 3.3 0"/>',
  wake: '<path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M4.5 9l2 2M19.5 9l-2 2"/>',
  play: '<circle cx="12" cy="12" r="8"/><path d="M5.5 7.5q5 4.5 0 9M18.5 7.5q-5 4.5 0 9"/>',
  out: '<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>',
};
const icon = (t) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[t]}</svg>`;

function today(now) {
  const s = st.settings;
  const btn = (t, label, act = 'quick') => `<button class="log" data-act="${act}" data-type="${t}">${icon(t)}<span>${label}</span></button>`;
  const plan = L.plan(st.events, s, st.days, now);
  const dayStart = Math.min(L.dayAt(now), now - 12 * HOUR);
  const recent = st.events.filter((e) => e.at >= dayStart).sort((a, b) => b.at - a.at);
  return `${hero(now)}
  <section><h2>Log it</h2>
    <div class="logs potty">${btn('pee', 'Pee', 'potty')}${btn('poop', 'Poop', 'potty')}<button class="log" data-act="potty" data-type="both"><span class="two">${icon('pee')}${icon('poop')}</span><span>Both</span></button></div>
    <div class="logs">${btn('eat', 'Food')}${btn('drink', 'Water')}${btn('wake', 'Woke up')}${btn('play', 'Done playing')}</div>
    <button class="btn wide" data-act="quick" data-type="out">Took him out, nothing happened</button>
  </section>
  <section><h2>Today’s routine</h2><ul class="plan">${plan.map((i) => `<li class="${i.done ? 'done' : i.late ? 'late' : ''}">
      <span class="tickbox" aria-hidden="true">${i.done ? '✓' : ''}</span>
      <span class="grow"><b>${i.label}</b><small>${i.done ? `Done at ${L.fmtTime(i.done.at)} by ${esc(nameOf(i.done.by))}` : `${L.fmtTime(i.at)}${i.late ? ', not logged' : ''}`}</small></span>
      ${i.done || i.info ? '' : chip(i.who)}</li>`).join('')}</ul></section>
  <section><h2>Recent</h2>${recent.length ? logList(recent) : '<p class="empty">Nothing logged yet today. Tap a button above the next time he eats, drinks or goes.</p>'}</section>`;
}

function logList(list) {
  let day = '';
  return `<ul class="feed">${list.map((e) => {
    const lab = dateLabel(e.at), head = lab !== day ? `<li class="dayhead">${lab}</li>` : '';
    day = lab;
    const t = TYPES[e.type] || { past: e.type };
    return `${head}<li><button class="row" data-act="edit" data-id="${esc(e.id)}"><time>${L.fmtTime(e.at)}</time>
      <span class="grow"><b>${t.past}</b>${e.place ? `<span class="place"><i class="sw g-${PLACES[e.place]?.group}"></i>${PLACES[e.place]?.label}</span>` : ''}${e.note ? `<small>${esc(e.note)}</small>` : ''}</span>
      <small>${esc(nameOf(e.by))}</small></button></li>`;
  }).join('')}</ul>`;
}

function turns(now) {
  const s = st.settings, bl = L.blocks(s), cur = L.blockAt(s, now);
  const first = L.keyToMs(cur.key);
  const keys = Array.from({ length: 7 }, (_, i) => L.dayKey(L.dayAt(first, i)));
  const count = Object.fromEntries(people().map((p) => [p.id, 0]));
  let open = 0;
  const rows = keys.map((k) => `<tr><th scope="row">${k === L.dayKey(now) ? 'Today' : new Date(L.keyToMs(k)).toLocaleDateString('en-US', { weekday: 'short' })}<small>${new Date(L.keyToMs(k)).getDate()}</small></th>${bl.map((b) => {
    const who = L.assigned(s, st.days, k, b.id);
    who in count ? count[who]++ : open++;
    const one = st.days[k]?.[b.id] !== undefined;
    return `<td><button class="cell ${person(who) ? `w${idx(who)}` : 'none'} ${k === cur.key && b.id === cur.id ? 'now' : ''}" data-act="cell" data-key="${k}" data-block="${b.id}"
      aria-label="${longDay(k)} ${b.label}: ${person(who) ? esc(nameOf(who)) : 'open'}${one ? ', this day only' : ''}">${person(who) ? esc(nameOf(who)) : '+'}${one ? '<i class="one"></i>' : ''}</button></td>`;
  }).join('')}</tr>`).join('');
  return `<h1>Whose turn</h1><p class="lede">Whoever has the turn watches him, takes him out and logs it. Tap a square to change it.</p>
  <section><table class="week"><thead><tr><td></td>${bl.map((b) => `<th scope="col">${b.label}<small>${L.fmtHHMM(b.start).replace(':00', '').replace(/\s?([AP])M/, (_, x) => x.toLowerCase())}</small></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
  <p class="hint"><i class="one still"></i> Changed for that day only</p>
  ${open ? '<button class="btn wide" data-act="fill">Fill open daytime turns evenly</button>' : ''}</section>
  <section><h2>Next 7 days</h2><ul class="tally">${people().map((p) => `<li>${chip(p.id)}<span>${count[p.id]} turn${count[p.id] === 1 ? '' : 's'}</span></li>`).join('')}${open ? `<li><span class="who none">Open</span><span>${open}</span></li>` : ''}</ul></section>`;
}

function trends(now) {
  const ev = L.inRange(st.events, range, now), sum = L.summary(ev, now), w = chartWidth();
  const tile = (label, val, sub) => `<div class="tile"><p>${label}</p><b>${val}</b><small>${sub}</small></div>`;
  return `<h1>How he’s doing</h1>
  <div class="seg" role="group" aria-label="Date range">${[7, 14, 30].map((n) => `<button data-act="range" data-n="${n}" aria-pressed="${n === range}">${n} days</button>`).join('')}</div>
  <div class="tiles">
    ${tile('Went outside', sum.outsidePct == null ? '–' : `${sum.outsidePct}%`, `of ${sum.total} logged`)}
    ${tile('Accident-free', sum.streakDays == null ? '–' : `${sum.streakDays} day${sum.streakDays === 1 ? '' : 's'}`, sum.hadHouse ? 'in the house' : 'no house accidents')}
    ${tile('Meal to poop', sum.mealToPoop == null ? '–' : L.fmtDur(sum.mealToPoop), sum.mealToPoop == null ? 'needs 3 meals logged' : 'typical wait')}
  </div>
  ${ev.length ? `<section class="card"><h2>Where he goes</h2>${places(ev)}</section>
  <section class="card"><h2>Potty by day</h2>${daily(ev, range, now, w)}</section>
  <section class="card"><h2>Daily rhythm</h2><p class="hint">Shaded hours are bedtime.</p>${timeline(ev, range, now, st.settings, w)}</section>`
    : '<p class="empty">Charts appear here once you’ve logged a few trips.</p>'}`;
}

const GUIDE = [
  ['When to take him out', ['First thing in the morning, the moment he wakes', 'Right after every nap', '15 to 20 minutes after eating or drinking', 'After play or training', 'Right before bed'], 'Use the same spot every time, on a leash. Keep to three meals a day instead of leaving food out.'],
  ['Crate and supervision', ['The crate should be just big enough to stand, turn around and lie down', 'Use a divider, and move it as he grows', 'Out of the crate, keep him in the same room, on a leash or in the x-pen', 'Sniffing, circling, whining or suddenly stopping play means go out now']],
  ['Rewarding him', ['Stand quietly and say “Go potty” while he goes', 'Treat within 2 to 3 seconds of finishing, before you walk inside', 'Keep it boring until he goes, then give him a few minutes of play']],
  ['When there’s an accident', ['Never scold, yell or rub his nose in it', 'Caught in the act: a gentle “Oops!”, then carry him outside to finish', 'Found later: clean it up quietly', 'Use an enzymatic cleaner so no scent is left behind']],
  ['Nights', ['Some 12-week puppies sleep 5 to 6 hours. Others need one quick trip', 'No lights, no play, straight back to the crate', 'Water up about 2 hours before bed']],
];

function duncan(now) {
  const s = st.settings, a = L.age(s.birthday, now), w = chartWidth();
  const g = [...st.growth].sort((x, y) => y.at - x.at);
  return `<div class="profile">${face('calm')}<div><h1>Duncan von Bubbles</h1><p class="lede">Rottweiler, ${a.weeks} weeks${a.extra ? ` and ${a.extra} day${a.extra === 1 ? '' : 's'}` : ''} old</p></div></div>
  <section class="card"><div class="cardhead"><h2>Growth</h2><button class="btn" data-act="growth">Add</button></div>
    ${g.length ? `${g.some((r) => r.weight != null) ? `<h3>Weight, pounds</h3>${growthLine(g, 'weight', 'lb', w)}` : ''}${g.some((r) => r.length != null) ? `<h3>Length, inches</h3>${growthLine(g, 'length', 'in', w)}` : ''}
      <details class="table" id="t-growth"><summary>All measurements</summary><ul class="feed">${g.map((r) => `<li><button class="row" data-act="growth" data-id="${esc(r.id)}"><span class="grow">${new Date(r.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span><b>${[r.weight != null && `${r.weight} lb`, r.length != null && `${r.length} in`].filter(Boolean).join(', ')}</b></button></li>`).join('')}</ul></details>`
    : '<p class="empty">Weigh him weekly to see the curve.</p>'}</section>
  <section><h2>How we’re doing this</h2>${GUIDE.map(([t, li, p], i) => `<details class="guide" id="g${i}"><summary>${t}</summary><ul>${li.map((x) => `<li>${x}</li>`).join('')}</ul>${p ? `<p>${p}</p>` : ''}</details>`).join('')}</section>
  <section><h2>Settings</h2><button class="btn wide" data-act="settings">Family, mealtimes and bedtime</button>
    <button class="btn wide" data-act="whoami">This phone is ${esc(person(meId)?.name || 'not set')}</button>
    ${store.mode === 'cloud' ? '<button class="btn wide" data-act="signout">Sign out</button>' : ''}</section>`;
}

// ---------- gates ----------
const loginView = () => `<div class="gate">${face('calm')}<h1>Good dog, Duncan</h1><p class="lede">Sign in with the family account. You only do this once on each phone.</p>
  <form id="login"><label>Email<input name="email" type="email" autocomplete="username" required></label>
  <label>Password<input name="pw" type="password" autocomplete="current-password" required></label>
  <p class="err" role="alert"></p><button class="btn primary wide">Sign in</button></form></div>`;
const setupView = () => `<div class="gate">${face('calm')}<h1>Who’s raising Duncan?</h1><p class="lede">These names show on turns and logs. You can change them later.</p>
  <form id="setup">${[1, 2, 3].map((i) => `<label>Person ${i}<input name="p${i}" maxlength="14" autocomplete="off" ${i === 1 ? 'required' : ''}></label>`).join('')}<button class="btn primary wide">Continue</button></form></div>`;
const whoView = () => `<div class="gate">${face('calm')}<h1>Whose phone is this?</h1><p class="lede">Anything logged here will carry this name.</p>${people().map((p) => `<button class="btn wide" data-act="iam" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>`;

let gate = null;
function render() {
  const now = Date.now();
  const g = !st.ready ? 'load' : !st.user ? 'login' : !people().length ? 'setup' : !person(meId) ? 'who' : null;
  $('#nav').hidden = !!g;
  const b = $('#banner');
  const msg = store?.mode === 'demo' ? 'Sample data. Nothing here is saved.' : store?.mode === 'local' ? 'This phone only. Sharing isn’t connected yet.'
    : st.pending && !navigator.onLine ? 'No signal. Your logs are saved here and will send later.' : '';
  b.textContent = msg;
  b.hidden = !msg || !!g;
  if (g) {
    if (g !== gate || g === 'who') main.innerHTML = { load: `<div class="gate">${face('sleep')}<p class="lede">Loading…</p></div>`, login: loginView(), setup: setupView(), who: whoView() }[g];
    gate = g;
    return;
  }
  gate = null;
  const open = [...main.querySelectorAll('details[open]')].map((d) => d.id);
  const f = document.activeElement?.closest?.('#main [data-act]');
  const refocus = f && Object.entries(f.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('');
  main.innerHTML = { today, turns, trends, duncan }[view](now);
  open.forEach((id) => { const d = id && document.getElementById(id); if (d) d.open = true; });
  if (refocus) main.querySelector(refocus)?.focus({ preventScroll: true });
  document.querySelectorAll('#nav a').forEach((a) => (a.hash === `#${view}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
}

// ---------- toast ----------
let toastTimer, undoFn, editId;
function toast(html, { undo, edit, tone } = {}) {
  undoFn = undo; editId = edit;
  toastEl.className = tone || '';
  toastEl.innerHTML = `<p>${html}</p><div>${edit ? '<button data-act="toast-edit">Edit</button>' : ''}${undo ? '<button data-act="undo">Undo</button>' : ''}</div>`;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), 9000);
}

// ---------- logging ----------
function save(types, at, place, by) {
  const ids = types.map((type) => {
    const id = newId();
    store.put('events', id, { type, at, by, ...(place ? { place } : {}) });
    return id;
  });
  const undo = () => ids.forEach((id) => store.remove('events', id));
  const what = types.length > 1 ? 'Pee and poop' : TYPES[types[0]].label;
  let msg = `<b>${what} logged for ${L.fmtTime(at)}.</b>`, tone = '';
  if (place === 'outside') { msg += ' Good boy! Treat within 2 to 3 seconds, before you go back in.'; tone = 'good'; }
  if (place === 'house') msg += ' No scolding. Carry him out to finish, then use the enzymatic cleaner.';
  if (types[0] === 'out') msg = '<b>Logged.</b> Keep him close and try again in 15 minutes.';
  if (types[0] === 'eat') {
    const other = st.events.find((e) => e.type === 'eat' && !ids.includes(e.id) && Math.abs(e.at - at) < 2 * HOUR);
    msg += other ? ` Heads up: ${esc(nameOf(other.by))} also logged food at ${L.fmtTime(other.at)}.` : ' Potty trip in 15 minutes.';
  }
  if (types[0] === 'drink') msg += L.minOfDay(at) >= L.toMin(st.settings.bed) - 120 && !L.isNight(at, st.settings) ? ' Bedtime is close, so pick the bowl up now.' : ' Potty trip in 15 minutes.';
  if (types[0] === 'wake' || types[0] === 'play') msg += ' Take him out now.';
  toast(msg, { undo, edit: ids.length === 1 ? ids[0] : null, tone });
}

// ---------- sheets ----------
function openSheet(html, d) {
  draft = d;
  sheet.innerHTML = `<div class="sheet-in" tabindex="-1" autofocus>${html}</div>`;
  if (!sheet.open) sheet.showModal();
}
const closeSheet = () => sheet.close();
sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
const pick = (name, opts, val) => `<div class="pick" role="group">${opts.map(([v, l]) => `<button type="button" data-act="pick" data-name="${name}" data-v="${esc(v)}" aria-pressed="${String(v) === String(val)}">${esc(l)}</button>`).join('')}</div>`;
const whoPick = (val) => pick('by', people().map((p) => [p.id, p.name]), val);
const cancel = '<button type="button" class="btn wide" data-act="close">Cancel</button>';
const placeBtns = (sel) => `<div class="places">${Object.entries(PLACES).map(([k, p]) => `<button type="button" class="placebtn" data-act="place" data-v="${k}" ${sel ? `aria-pressed="${sel === k}"` : ''}><i class="sw g-${p.group}"></i>${p.label}</button>`).join('')}</div>`;

function pottySheet() {
  const d = draft;
  openSheet(`<h2>${{ pee: 'Where did he pee?', poop: 'Where did he poop?', both: 'Where did he go?' }[d.type]}</h2>
    <h3>When</h3>${pick('ago', [[0, 'Just now'], [5, '5 min ago'], [15, '15 min'], [30, '30 min'], [60, '1 hour']], d.ago)}
    <h3>Logged by</h3>${whoPick(d.by)}
    <h3>Tap a place to save</h3>${placeBtns()}${cancel}`, d);
}
function editSheet() {
  const d = draft, potty = TYPES[d.type]?.potty;
  openSheet(`<h2>Edit entry</h2><form id="edit">
    <h3>What</h3>${pick('type', Object.entries(TYPES).map(([k, t]) => [k, t.label]), d.type)}
    ${potty ? `<h3>Where</h3>${placeBtns(d.place || 'none')}` : ''}
    <h3>Logged by</h3>${whoPick(d.by)}
    <label>Time<input name="at" type="datetime-local" value="${localInput(d.at)}" max="${localInput(Date.now())}" required></label>
    <label>Note<input name="note" maxlength="140" value="${esc(d.note)}" placeholder="Optional"></label>
    <p class="err" role="alert"></p>
    <button class="btn primary wide">Save</button><button type="button" class="btn wide danger" data-act="delete">Delete</button>${cancel}</form>`, d);
}
const keepEditFields = () => {
  const f = $('#edit');
  if (f) { draft.note = f.note.value; if (f.at.value) draft.at = new Date(f.at.value).getTime(); }
};
function cellSheet() {
  const d = draft, b = L.blocks(st.settings).find((x) => x.id === d.block), day = longDay(d.key);
  openSheet(`<h2>${day} ${b.label.toLowerCase()}</h2>${pick('scope', [['day', 'Just this day'], ['week', `Every ${day}`]], d.scope)}
    <div class="stack">${people().map((p) => `<button class="btn wide" data-act="assign" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}
    <button class="btn wide" data-act="assign" data-id="">Leave open</button></div>${cancel}`, d);
}
function growthSheet(r) {
  openSheet(`<h2>${r ? 'Edit measurement' : 'Add a measurement'}</h2><form id="growth">
    <label>Date<input name="at" type="date" value="${L.dayKey(r?.at || Date.now())}" max="${L.dayKey(Date.now())}" required></label>
    <label>Weight (lb)<input name="weight" type="number" inputmode="decimal" step="0.1" min="1" max="200" value="${r?.weight ?? ''}"></label>
    <label>Length (in)<input name="length" type="number" inputmode="decimal" step="0.1" min="1" max="80" value="${r?.length ?? ''}"></label>
    <p class="err" role="alert"></p><button class="btn primary wide">Save</button>${r ? '<button type="button" class="btn wide danger" data-act="delete-growth">Delete</button>' : ''}${cancel}</form>`, { id: r?.id });
}
function settingsSheet() {
  const s = st.settings, time = (n, l, v) => `<label>${l}<input name="${n}" type="time" value="${v}" required></label>`;
  const num = (n, l, v) => `<label>${l}<input name="${n}" type="number" inputmode="decimal" min="1" max="12" step="0.5" value="${v}" required></label>`;
  const names = [...s.people, ...Array(Math.max(0, 3 - s.people.length)).fill({ name: '' })];
  openSheet(`<h2>Settings</h2><p class="hint">These apply to everyone.</p><form id="settings">
    <h3>Family</h3>${names.map((p, i) => `<label>Person ${i + 1}<input name="p${i}" maxlength="14" value="${esc(p.name)}" ${p.id ? 'required' : ''}></label>`).join('')}
    <h3>His day</h3><div class="grid2">${time('wake', 'Wakes up', s.wake)}${time('bed', 'Bedtime', s.bed)}${s.meals.map((m, i) => time(`m${i}`, ['Breakfast', 'Lunch', 'Dinner'][i] || `Meal ${i + 1}`, m)).join('')}</div>
    <h3>Longest wait between pees, in hours</h3><div class="grid2">${num('holdDay', 'Daytime', s.holdDay)}${num('holdNight', 'Overnight', s.holdNight)}</div>
    <h3>When turns start</h3><p class="hint">Morning starts when he wakes. Overnight starts at bedtime.</p><div class="grid2">${time('midday', 'Midday', s.blockStarts.midday)}${time('afternoon', 'Afternoon', s.blockStarts.afternoon)}${time('evening', 'Evening', s.blockStarts.evening)}</div>
    <p class="err" role="alert"></p><button class="btn primary wide">Save</button>${cancel}</form>`, {});
}

const patchSettings = (data) => store.patch('meta', 'settings', data);
const setDuty = (who) => store.put('meta', 'duty', { who, at: Date.now(), by: meId });
const setMe = (id) => { meId = id; try { localStorage.setItem('duncan.me', id); } catch {} };

const actions = {
  quick: (t) => save([t.type], Date.now(), null, meId),
  potty: (t) => { draft = { type: t.type, ago: 0, by: meId }; pottySheet(); },
  place: (t) => {
    if (draft.id) { keepEditFields(); draft.place = t.v; return editSheet(); }
    const d = draft;
    closeSheet();
    save(d.type === 'both' ? ['pee', 'poop'] : [d.type], Date.now() - d.ago * MIN, t.v, d.by);
  },
  pick: (t) => {
    if ('id' in draft && $('#edit')) keepEditFields();
    draft[t.name] = t.v;
    draft.block ? cellSheet() : $('#edit') ? editSheet() : pottySheet();
  },
  edit: (t) => { const e = st.events.find((x) => x.id === t.id); if (e) { draft = { ...e }; editSheet(); } },
  delete: () => {
    const { id } = draft, e = st.events.find((x) => x.id === id);
    closeSheet();
    store.remove('events', id);
    if (e) { const { id: _, ...data } = e; toast('<b>Entry deleted.</b>', { undo: () => store.put('events', id, data) }); }
  },
  undo: () => { toastEl.hidden = true; undoFn?.(); },
  'toast-edit': () => { toastEl.hidden = true; actions.edit({ id: editId }); },
  close: closeSheet,
  take: () => { setDuty(meId); toast('<b>You’ve got Duncan.</b> Everyone else can see that.'); },
  handoff: () => openSheet(`<h2>Hand Duncan to</h2><div class="stack">${people().filter((p) => p.id !== meId).map((p) => `<button class="btn wide" data-act="give" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>${cancel}`, {}),
  give: (t) => { closeSheet(); setDuty(t.id); toast(`<b>${esc(nameOf(t.id))} has Duncan now.</b> The app doesn’t send alerts, so tell them too.`); },
  cell: (t) => { draft = { key: t.key, block: t.block, scope: 'day' }; cellSheet(); },
  assign: (t) => {
    const { key, block, scope } = draft;
    closeSheet();
    if (scope === 'day') return store.patch('days', key, { [block]: t.id });
    patchSettings({ week: { [new Date(L.keyToMs(key)).getDay()]: { [block]: t.id } } });
    // Otherwise an earlier one-day change would hide the new weekly choice.
    if (st.days[key]?.[block] !== undefined) store.patch('days', key, { [block]: t.id });
  },
  fill: () => { patchSettings({ week: L.fillWeek(st.settings) }); toast('<b>Weekly turns filled.</b> Tap any square to swap.'); },
  range: (t) => { range = Number(t.n); render(); },
  growth: (t) => growthSheet(st.growth.find((g) => g.id === t.id)),
  'delete-growth': () => { const id = draft.id; closeSheet(); store.remove('growth', id); },
  settings: settingsSheet,
  whoami: () => openSheet(`<h2>Whose phone is this?</h2><div class="stack">${people().map((p) => `<button class="btn wide" data-act="iam" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>${cancel}`, {}),
  iam: (t) => { setMe(t.id); if (sheet.open) closeSheet(); render(); },
  signout: () => store.signOut(),
};

const personId = () => `p${newId().slice(0, 8)}`;
const forms = {
  async login(f, err) {
    try { await store.signIn(f.email.value.trim(), f.pw.value); } catch (e) {
      err(/network/.test(e.code) ? 'No connection. Check your signal and try again.'
        : /too-many/.test(e.code) ? 'Too many tries. Wait a few minutes, then try again.'
        : /credential|password|user-not-found/.test(e.code) ? 'That email and password don’t match.' : `Couldn’t sign in (${e.code}).`);
    }
  },
  setup(f) {
    const list = [f.p1, f.p2, f.p3].map((i) => i.value.trim()).filter(Boolean).map((name) => ({ id: personId(), name }));
    if (list.length) patchSettings({ people: list });
  },
  edit(f, err) {
    keepEditFields();
    const d = draft, potty = TYPES[d.type].potty;
    if (potty && !d.place) return err('Pick where he went.');
    if (d.at > Date.now() + MIN) return err('That time is in the future.');
    store.put('events', d.id, { type: d.type, at: d.at, by: d.by, ...(potty ? { place: d.place } : {}), ...(d.note?.trim() ? { note: d.note.trim() } : {}) });
    closeSheet();
  },
  growth(f, err) {
    const n = (i) => (i.value === '' ? null : Number(i.value));
    const weight = n(f.weight), length = n(f.length);
    if (weight == null && length == null) return err('Enter a weight, a length, or both.');
    store.put('growth', draft.id || newId(), { at: L.keyToMs(f.at.value), by: meId, ...(weight != null && { weight }), ...(length != null && { length }) });
    closeSheet();
  },
  settings(f, err) {
    const s = st.settings, v = (n) => f.elements[n].value;
    const list = [];
    for (let i = 0; f.elements[`p${i}`]; i++) { const name = v(`p${i}`).trim(); if (name) list.push({ id: s.people[i]?.id || personId(), name }); else if (s.people[i]) return err('Names can’t be blank.'); }
    const order = [v('wake'), v('midday'), v('afternoon'), v('evening')];
    if (order.some((t, i) => i && t <= order[i - 1])) return err('Turns need to start in order: wake-up, midday, afternoon, evening.');
    // Bedtime may be past midnight, but not in the middle of the day.
    if (v('bed') >= v('wake') && v('bed') <= v('evening')) return err('Bedtime needs to come after the evening turn starts.');
    patchSettings({
      people: list, wake: v('wake'), bed: v('bed'), meals: s.meals.map((_, i) => v(`m${i}`)),
      holdDay: Number(v('holdDay')), holdNight: Number(v('holdNight')),
      blockStarts: { midday: v('midday'), afternoon: v('afternoon'), evening: v('evening') },
    });
    closeSheet();
  },
};

// ---------- events ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) actions[b.dataset.act]?.(b.dataset);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, show = (m) => { f.querySelector('.err').textContent = m; };
  forms[f.id]?.(f, show);
});
addEventListener('hashchange', () => {
  const v = location.hash.slice(1);
  if (['today', 'turns', 'trends', 'duncan'].includes(v)) { view = v; render(); scrollTo(0, 0); }
});

function showTip(el) {
  if (!el) { tipEl.hidden = true; return; }
  tipEl.textContent = el.dataset.tip;
  tipEl.hidden = false;
  const r = el.getBoundingClientRect(), t = tipEl.getBoundingClientRect();
  tipEl.style.left = `${Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2))}px`;
  tipEl.style.top = `${r.top - t.height - 6 < 8 ? r.bottom + 6 : r.top - t.height - 6}px`;
}
for (const n of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(n, (e) => showTip(e.target.closest?.('[data-tip]')));
addEventListener('scroll', () => showTip(null), { passive: true });

let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; render(); } });
for (const n of ['online', 'offline']) addEventListener(n, render);
const tick = () => { if (!document.hidden && !gate && (view === 'today' || view === 'turns')) render(); };
setInterval(tick, 20_000);
// Phones freeze the page in the background, so the clock is stale on return. After
// a long sleep, reload so the 31-day window moves too.
const loadedAt = Date.now();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (Date.now() - loadedAt > 24 * HOUR && navigator.onLine && !sheet.open && !st.pending) location.reload();
  else tick();
});

render();
createStore((s) => { st = s; render(); }, (e) => {
  console.error(e);
  toast(e.code === 'permission-denied' ? '<b>This account isn’t allowed in.</b> Its User UID needs to be in firestore.rules.' : `<b>Sync problem.</b> ${esc(e.message)}`);
}).then((s) => { store = s; render(); }).catch((e) => {
  console.error(e);
  main.innerHTML = '<div class="gate"><h1>Couldn’t start</h1><p class="lede">Check your connection, then reload.</p></div>';
});

if ('serviceWorker' in navigator && !new URLSearchParams(location.search).has('nosw')) navigator.serviceWorker.register('./sw.js');
