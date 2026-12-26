// Pure functions: no DOM, no network. Tested by tests/logic.test.mjs.

export const MIN = 60_000;
export const HOUR = 60 * MIN;

export const TYPES = {
  pee: { label: 'Pee', past: 'Peed', potty: true },
  poop: { label: 'Poop', past: 'Pooped', potty: true },
  eat: { label: 'Food', past: 'Ate' },
  drink: { label: 'Water', past: 'Drank' },
  wake: { label: 'Woke up', past: 'Woke up' },
  play: { label: 'Played', past: 'Finished playing' },
  out: { label: 'Nothing', past: 'Went out, nothing happened' },
};

export const PLACES = {
  outside: { label: 'Outside', group: 'outside' },
  pen: { label: 'X-pen', group: 'contained' },
  crate: { label: 'Crate', group: 'contained' },
  house: { label: 'House', group: 'house' },
};

export const DEFAULT_SETTINGS = {
  birthday: '2026-09-28',
  people: [],
  wake: '06:30',
  bed: '22:00',
  meals: ['07:00', '12:00', '17:00'],
  holdDay: 3,
  holdNight: 5,
  blockStarts: { midday: '11:00', afternoon: '15:00', evening: '18:30' },
  week: {},
};

export const withDefaults = (s) => ({
  ...DEFAULT_SETTINGS,
  ...s,
  blockStarts: { ...DEFAULT_SETTINGS.blockStarts, ...(s?.blockStarts || {}) },
});

// ---------- time ----------
export const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const minOfDay = (ms) => {
  const d = new Date(ms);
  return d.getHours() * 60 + d.getMinutes();
};
// Built from calendar parts so daylight-saving days stay correct.
export const dayAt = (ms, addDays = 0, minutes = 0) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + addDays, 0, minutes).getTime();
};
export const dayKey = (ms) => {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const keyToMs = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
};
export const fmtTime = (ms) =>
  new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const fmtHHMM = (hhmm) => fmtTime(dayAt(Date.now(), 0, toMin(hhmm)));
export const fmtDur = (ms) => {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 60) return `${m} min`;
  if (m >= 48 * 60) return `${Math.floor(m / 1440)} days`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} hr ${m % 60} min` : `${h} hr`;
};

export function age(birthday, now) {
  const days = Math.round((dayAt(now) - keyToMs(birthday)) / (24 * HOUR));
  return { days, weeks: Math.floor(days / 7), extra: days % 7 };
}

// Night runs from bedtime to wake-up, normally across midnight.
export function isNight(ms, s) {
  const m = minOfDay(ms), bed = toMin(s.bed), wake = toMin(s.wake);
  return bed > wake ? m >= bed || m < wake : m >= bed && m < wake;
}
const nextWake = (ms, s) => {
  const t = dayAt(ms, 0, toMin(s.wake));
  return t > ms ? t : dayAt(ms, 1, toMin(s.wake));
};

// ---------- when does he next need to go out? ----------
const AFTER_MEAL = 15 * MIN;
const RETRY = 15 * MIN;

export function holdUntil(peeAt, s) {
  const day = peeAt + s.holdDay * HOUR;
  if (!isNight(day, s)) return day;
  // The limit lands while he's asleep: use the longer overnight limit, but never past wake-up.
  const night = Math.min(peeAt + s.holdNight * HOUR, nextWake(day, s));
  return Math.max(day, night);
}

export function nextPotty(events, s, now) {
  const past = events.filter((e) => e.at <= now + MIN).sort((a, b) => a.at - b.at);
  const last = (f) => past.findLast(f);
  const pee = last((e) => e.type === 'pee');
  const trip = last((e) => e.type === 'pee' || e.type === 'out' || (e.type === 'poop' && e.place === 'outside'));
  const cleared = trip ? trip.at : now - 12 * HOUR;
  const c = [];

  if (pee && now - pee.at < 14 * HOUR) c.push({ due: holdUntil(pee.at, s), why: 'hold', at: pee.at });
  if (trip?.type === 'out') c.push({ due: trip.at + RETRY, why: 'retry', at: trip.at });
  for (const e of past) {
    if (e.at <= cleared) continue;
    if (e.type === 'eat' || e.type === 'drink') c.push({ due: e.at + AFTER_MEAL, why: e.type, at: e.at });
    if (e.type === 'wake' || e.type === 'play') c.push({ due: e.at, why: e.type, at: e.at });
  }
  if (!c.length) return { due: null, why: 'unknown', lastPee: pee?.at ?? null };
  const best = c.reduce((a, b) => (b.due < a.due ? b : a));
  return { ...best, lastPee: pee?.at ?? null };
}

// ---------- turns ----------
export function blocks(s) {
  return [
    { id: 'morning', label: 'Morning', start: s.wake },
    { id: 'midday', label: 'Midday', start: s.blockStarts.midday },
    { id: 'afternoon', label: 'Afternoon', start: s.blockStarts.afternoon },
    { id: 'evening', label: 'Evening', start: s.blockStarts.evening },
    { id: 'overnight', label: 'Overnight', start: s.bed },
  ];
}

export function blockAt(s, ms) {
  const list = blocks(s).map((b) => ({ ...b, min: toMin(b.start) })).sort((a, b) => a.min - b.min);
  const m = minOfDay(ms);
  let i = list.findLastIndex((b) => b.min <= m);
  let offset = 0;
  if (i < 0) { i = list.length - 1; offset = -1; } // small hours belong to last night
  const nextFirst = i === list.length - 1;
  const next = list[(i + 1) % list.length];
  const start = dayAt(ms, offset, list[i].min);
  return {
    ...list[i],
    key: dayKey(start),
    from: start,
    to: dayAt(ms, offset + (nextFirst ? 1 : 0), next.min),
  };
}

// A one-day change wins over the weekly pattern; '' means deliberately nobody.
export function assigned(s, days, key, blockId) {
  const one = days?.[key]?.[blockId];
  if (one !== undefined) return one || null;
  return s.week?.[new Date(keyToMs(key)).getDay()]?.[blockId] || null;
}

export function onDuty(s, days, duty, now) {
  const b = blockAt(s, now);
  const taken = duty?.who && duty.at >= b.from && duty.at < b.to;
  return { block: b, who: taken ? duty.who : assigned(s, days, b.key, b.id), taken: !!taken };
}

// Gives empty daytime turns to whoever has the fewest. Overnight is left for people to decide.
export function fillWeek(s) {
  const ids = s.people.map((p) => p.id);
  if (!ids.length) return {};
  const slots = [];
  for (let d = 0; d < 7; d++) for (const b of blocks(s)) if (b.id !== 'overnight') slots.push([d, b.id]);
  const count = Object.fromEntries(ids.map((i) => [i, 0]));
  for (const [d, b] of slots) { const w = s.week?.[d]?.[b]; if (w in count) count[w]++; }
  const out = {};
  let prev = null;
  for (const [d, b] of slots) {
    const cur = s.week?.[d]?.[b];
    if (cur) { prev = cur; continue; }
    const pick = [...ids].sort((x, y) => count[x] - count[y] || (x === prev) - (y === prev))[0];
    count[pick]++;
    prev = pick;
    (out[d] ||= {})[b] = pick;
  }
  return out;
}

// ---------- today's routine ----------
export function plan(events, s, days, now) {
  // Before wake-up, still show the day that is about to start.
  const at = (hhmm) => dayAt(now, 0, toMin(hhmm));
  const wake = at(s.wake);
  let bed = at(s.bed);
  if (bed <= wake) bed = dayAt(now, 1, toMin(s.bed));
  const today = events.filter((e) => e.at >= wake - 3 * HOUR && e.at <= bed + 2 * HOUR);
  const went = (from, to) =>
    today.find((e) => e.at >= from && e.at <= to && (e.type === 'out' || (TYPES[e.type].potty && e.place === 'outside')));

  const names = s.meals.length === 3 ? ['Breakfast', 'Lunch', 'Dinner'] : s.meals.map((_, i) => `Meal ${i + 1}`);
  const meals = s.meals.map((m, i) => ({ id: `meal${i}`, label: names[i], at: at(m), done: null }));
  // Each feeding ticks off the closest unticked meal within three hours.
  for (const e of today.filter((e) => e.type === 'eat').sort((a, b) => a.at - b.at)) {
    const m = meals
      .filter((m) => !m.done && Math.abs(m.at - e.at) <= 3 * HOUR)
      .sort((a, b) => Math.abs(a.at - e.at) - Math.abs(b.at - e.at))[0];
    if (m) m.done = e;
  }
  const items = [
    { id: 'first', label: 'First potty trip', at: wake, done: went(wake - 1.5 * HOUR, wake + 1.5 * HOUR) || null },
    ...meals,
    { id: 'water', label: 'Water bowl up', at: bed - 2 * HOUR, info: true, done: null },
    { id: 'last', label: 'Last potty trip', at: bed - 15 * MIN, done: went(bed - 75 * MIN, bed + HOUR) || null },
  ];
  return items
    .map((i) => {
      const b = blockAt(s, i.at);
      return { ...i, who: assigned(s, days, b.key, b.id), late: !i.info && !i.done && now > i.at + 30 * MIN };
    })
    .sort((a, b) => a.at - b.at);
}

// ---------- trends ----------
export const potties = (events) => events.filter((e) => TYPES[e.type]?.potty);
export const inRange = (events, n, now) => events.filter((e) => e.at >= dayAt(now, -(n - 1)) && e.at <= now + MIN);

export function byPlace(events) {
  const out = { outside: { pee: 0, poop: 0 }, pen: { pee: 0, poop: 0 }, crate: { pee: 0, poop: 0 }, house: { pee: 0, poop: 0 } };
  for (const e of potties(events)) if (out[e.place]) out[e.place][e.type]++;
  return out;
}

export function byDay(events, n, now) {
  const rows = [];
  for (let i = n - 1; i >= 0; i--) {
    const at = dayAt(now, -i);
    rows.push({ key: dayKey(at), at, outside: 0, contained: 0, pen: 0, crate: 0, house: 0 });
  }
  const idx = Object.fromEntries(rows.map((r) => [r.key, r]));
  for (const e of potties(events)) {
    const r = idx[dayKey(e.at)];
    if (!r || !PLACES[e.place]) continue;
    r[PLACES[e.place].group]++;
    if (e.place === 'pen' || e.place === 'crate') r[e.place]++;
  }
  return rows;
}

export function summary(events, now) {
  const p = potties(events);
  const out = p.filter((e) => e.place === 'outside').length;
  const house = p.filter((e) => e.place === 'house').sort((a, b) => b.at - a.at)[0];
  const first = p.reduce((a, e) => Math.min(a, e.at), Infinity);
  const gaps = [];
  const sorted = [...events].sort((a, b) => a.at - b.at);
  sorted.forEach((e, i) => {
    if (e.type !== 'eat') return;
    const next = sorted.slice(i + 1).find((x) => x.type === 'poop' || x.type === 'eat');
    if (next?.type === 'poop' && next.at - e.at <= 6 * HOUR) gaps.push(next.at - e.at);
  });
  gaps.sort((a, b) => a - b);
  const mid = gaps.length >> 1;
  return {
    total: p.length,
    outsidePct: p.length ? Math.round((out / p.length) * 100) : null,
    streakDays: p.length ? Math.round((dayAt(now) - dayAt(house ? house.at : first)) / (24 * HOUR)) : null,
    hadHouse: !!house,
    mealToPoop: gaps.length >= 3 ? (gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2) : null,
  };
}
