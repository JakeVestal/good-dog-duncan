// Made-up data for ?demo=1. Kept in memory only.
import { MIN, HOUR, dayAt, dayKey } from './logic.js';

export function sample(now = Date.now()) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const events = {};
  let n = 0;
  const ids = ['p1', 'p2', 'p3'];
  const add = (at, type, place) => {
    if (at > now) return;
    const e = { at: Math.round(at), type, by: ids[Math.floor(rnd() * 3)] };
    if (place) e.place = place;
    events[`d${n++}`] = e;
  };
  for (let d = 13; d >= 0; d--) {
    const t = (h) => dayAt(now, -d, h * 60) + (rnd() - 0.5) * 24 * MIN;
    const spot = () => {
      const bad = 0.12 + d * 0.035, r = rnd();
      return r > bad ? 'outside' : r > bad * 0.6 ? 'pen' : r > bad * 0.42 ? 'crate' : 'house';
    };
    add(t(2.6), 'pee', spot());
    add(t(6.5), 'pee', spot());
    for (const m of [7, 12, 17]) {
      const at = t(m);
      add(at, 'eat');
      add(at + 5 * MIN, 'drink');
      add(at + 22 * MIN, 'pee', spot());
      add(at + (25 + rnd() * 25) * MIN, 'poop', spot());
    }
    for (const h of [9.6, 14.6, 19.4, 21.7]) add(t(h), 'pee', spot());
    add(t(14.4), 'drink');
  }
  const growth = {};
  [[35, 12.4, 19], [28, 14.9, 20.5], [21, 17.2, 21.5], [14, 20.1, 23], [7, 22.8, 24], [0, 25.6, 25.5]].forEach(([d, weight, length], i) => {
    growth[`g${i}`] = { at: dayAt(now, -d), weight, length };
  });
  const week = {};
  const order = ['p1', 'p2', 'p3'];
  for (let d = 0; d < 7; d++) {
    week[d] = { overnight: d % 2 ? 'p1' : 'p2' };
    ['morning', 'midday', 'afternoon', 'evening'].forEach((b, i) => { week[d][b] = order[(d + i) % 3]; });
  }
  return {
    events, growth,
    days: { [dayKey(now + 24 * HOUR)]: { midday: 'p3' } },
    meta: { settings: { people: [{ id: 'p1', name: 'Alex' }, { id: 'p2', name: 'Sam' }, { id: 'p3', name: 'Riley' }], week } },
  };
}
