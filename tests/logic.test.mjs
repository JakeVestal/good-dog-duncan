import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../docs/js/logic.js';

const s = L.withDefaults({ people: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] });
const T = (h, m = 0, d = 10) => new Date(2027, 0, d, h, m).getTime();
const ev = (type, at, place) => ({ type, at, place });

test('age on 26 Dec 2026 is 12 weeks 5 days', () => {
  assert.deepEqual(L.age('2026-09-28', new Date(2026, 11, 26, 9).getTime()), { days: 89, weeks: 12, extra: 5 });
});

test('no history means no countdown', () => assert.equal(L.nextPotty([], s, T(9)).due, null));

test('daytime limit counts from the last pee, wherever it was', () => {
  for (const p of ['outside', 'house']) assert.equal(L.nextPotty([ev('pee', T(9), p)], s, T(10)).due, T(12));
});

test('a meal pulls the trip forward to 15 minutes after it', () => {
  const r = L.nextPotty([ev('pee', T(6, 30), 'outside'), ev('eat', T(7))], s, T(7, 5));
  assert.deepEqual([r.due, r.why], [T(7, 15), 'eat']);
});

test('going out after the meal clears it', () => {
  const r = L.nextPotty([ev('eat', T(7)), ev('pee', T(7, 20), 'outside')], s, T(7, 30));
  assert.deepEqual([r.due, r.why], [T(10, 20), 'hold']);
});

test('waking up or finishing play means now', () => {
  for (const w of ['wake', 'play']) assert.equal(L.nextPotty([ev('pee', T(9), 'outside'), ev(w, T(10))], s, T(10, 1)).due, T(10));
});

test('an empty trip means try again in 15 minutes', () => {
  const r = L.nextPotty([ev('pee', T(9), 'outside'), ev('eat', T(10)), ev('out', T(10, 20))], s, T(10, 21));
  assert.deepEqual([r.due, r.why], [T(10, 35), 'retry']);
});

test('poop outside clears the meal but not the bladder limit', () => {
  const r = L.nextPotty([ev('pee', T(9), 'outside'), ev('eat', T(10)), ev('poop', T(10, 20), 'outside')], s, T(10, 30));
  assert.deepEqual([r.due, r.why], [T(12), 'hold']);
});

test('overnight uses the longer limit and never passes wake-up', () => {
  assert.equal(L.holdUntil(T(21, 45), s), T(2, 45, 11));
  assert.equal(L.holdUntil(T(2, 45, 11), s), T(6, 30, 11));
});

test('turn blocks cover the day, and 2 AM belongs to the night before', () => {
  assert.equal(L.blockAt(s, T(6, 30)).id, 'morning');
  assert.equal(L.blockAt(s, T(6, 29)).id, 'overnight');
  const b = L.blockAt(s, T(2, 0, 11));
  assert.deepEqual([b.id, b.key, b.from, b.to], ['overnight', '2027-01-10', T(22), T(6, 30, 11)]);
  const e = L.blockAt(s, T(23));
  assert.deepEqual([e.from, e.to], [T(22), T(6, 30, 11)]);
});

test('one-day change beats weekly pattern, and taking over lasts only for that block', () => {
  const w = { ...s, week: { 0: { morning: 'a', midday: 'b' } } }; // 10 Jan 2027 is a Sunday
  assert.equal(L.assigned(w, {}, '2027-01-10', 'morning'), 'a');
  assert.equal(L.assigned(w, { '2027-01-10': { morning: 'c' } }, '2027-01-10', 'morning'), 'c');
  assert.equal(L.assigned(w, { '2027-01-10': { morning: '' } }, '2027-01-10', 'morning'), null);
  const duty = { who: 'c', at: T(8) };
  assert.equal(L.onDuty(w, {}, duty, T(9)).who, 'c');
  assert.equal(L.onDuty(w, {}, duty, T(11, 30)).who, 'b');
});

test('filling the week is even, keeps existing turns and skips overnight', () => {
  const w = { ...s, week: { 1: { morning: 'a' } } };
  const out = L.fillWeek(w);
  assert.equal(out[1].morning, undefined);
  const all = Object.values(out).flatMap((d) => { assert.equal(d.overnight, undefined); return Object.values(d); }).concat('a');
  const n = ['a', 'b', 'c'].map((p) => all.filter((x) => x === p).length);
  assert.equal(all.length, 28);
  assert.ok(Math.max(...n) - Math.min(...n) <= 1);
});

test('feedings tick off the nearest meal once each', () => {
  const p = L.plan([ev('eat', T(7, 20)), ev('eat', T(11, 40))], s, {}, T(13));
  const by = Object.fromEntries(p.map((i) => [i.id, i]));
  assert.ok(by.meal0.done && by.meal1.done && !by.meal2.done);
  assert.equal(by.first.late, true);
  assert.equal(by.water.at, T(20));
});

test('summary and daily counts', () => {
  const e = [ev('pee', T(8, 0, 8), 'house'), ev('pee', T(9), 'outside'), ev('poop', T(10), 'pen'), ev('pee', T(11), 'outside')];
  const r = L.summary(e, T(12));
  assert.deepEqual([r.outsidePct, r.streakDays, r.hadHouse, r.mealToPoop], [50, 2, true, null]);
  const d = L.byDay(e, 3, T(12));
  assert.deepEqual(d.map((x) => [x.outside, x.contained, x.house]), [[0, 0, 1], [0, 0, 0], [2, 1, 0]]);
  assert.equal(L.byPlace(e).pen.poop, 1);
});

test('meal-to-poop is a median and skips meals with no poop before the next one', () => {
  const e = [];
  [20, 30, 60].forEach((m, i) => e.push(ev('eat', T(7, 0, 5 + i)), ev('poop', T(7, m, 5 + i), 'outside')));
  e.push(ev('eat', T(7, 0, 8)), ev('eat', T(12, 0, 8)));
  assert.equal(L.summary(e, T(12)).mealToPoop, 30 * L.MIN);
});
