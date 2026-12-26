import { TYPES, PLACES, HOUR, dayAt, dayKey, minOfDay, fmtTime, toMin, byDay, byPlace } from './logic.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const dow = (ms) => new Date(ms).toLocaleDateString('en-US', { weekday: 'short' });
const md = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const GROUPS = [['outside', 'Outside'], ['contained', 'X-pen or crate'], ['house', 'In the house']];
const placeLegend = `<div class="legend">${GROUPS.map(([k, l]) => `<span><i class="sw g-${k}"></i>${l}</span>`).join('')}</div>`;
const table = (id, head, rows) => `<details class="table" id="${id}"><summary>Show as table</summary><div class="scroll"><table>
  <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
const hit = (x, y, w, h, tip) =>
  `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"/>`;
const topRound = (x, y, w, h, r) => {
  r = Math.min(r, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

// Shape says what happened, color says where.
function mark(type, cx, cy, cls) {
  if (type === 'pee') return `<circle class="mk ${cls}" cx="${cx}" cy="${cy}" r="5"/>`;
  if (type === 'poop') return `<rect class="mk ${cls}" x="${cx - 5}" y="${cy - 5}" width="10" height="10" rx="1" transform="rotate(45 ${cx} ${cy})"/>`;
  if (type === 'eat') return `<path class="mk intake" d="M${cx},${cy - 5}L${cx + 5.5},${cy + 4.5}H${cx - 5.5}Z"/>`;
  return `<path class="mk intake hollow" d="M${cx - 4},${cy - 4}H${cx + 4}L${cx + 2.5},${cy + 4}H${cx - 2.5}Z"/>`;
}
const key = (type, label) => `<span><svg width="14" height="14" aria-hidden="true">${mark(type, 7, 7, 'keyink')}</svg>${label}</span>`;

const LANE = { eat: 9, drink: 23, pee: 38, poop: 53 };

export function timeline(events, range, now, s, width) {
  // Skip the empty days before logging began.
  const first = Math.min(now, ...events.map((e) => e.at));
  const n = Math.min(range, Math.round((dayAt(now) - dayAt(first)) / (24 * HOUR)) + 1);
  const L = 44, R = 8, top = 20, rowH = 64, W = width - L - R;
  const H = top + n * rowH + 4;
  const x = (min) => L + (min / 1440) * W;
  const shown = events.filter((e) => ['pee', 'poop', 'eat', 'drink'].includes(e.type));
  const ticks = [[0, '12a'], [360, '6a'], [720, '12p'], [1080, '6p'], [1440, '12a']];
  let g = ticks.map(([m, t]) =>
    `<line class="grid" x1="${x(m)}" x2="${x(m)}" y1="${top}" y2="${H - 4}"/><text class="tick" x="${x(m)}" y="12" text-anchor="${m === 1440 ? 'end' : 'middle'}">${t}</text>`).join('');
  const bed = toMin(s.bed), wake = toMin(s.wake);
  const night = bed > wake ? [[0, wake], [bed, 1440]] : [[bed, wake]];
  let marks = '', hits = '';
  for (let i = 0; i < n; i++) {
    const at = dayAt(now, -i), y = top + i * rowH, k = dayKey(at);
    g += night.map(([a, b]) => `<rect class="night" x="${x(a)}" y="${y + 1}" width="${x(b) - x(a)}" height="${rowH - 2}"/>`).join('');
    g += `<text class="rowlab" x="0" y="${y + 20}">${i === 0 ? 'Today' : dow(at)}</text><text class="tick" x="0" y="${y + 34}">${md(at)}</text>`;
    for (const e of shown.filter((e) => dayKey(e.at) === k)) {
      const potty = TYPES[e.type].potty;
      const cx = x(minOfDay(e.at)), cy = y + LANE[e.type];
      marks += mark(e.type, cx, cy, potty ? `g-${PLACES[e.place]?.group}` : '');
      const tip = `${fmtTime(e.at)}: ${TYPES[e.type].label}${potty ? `, ${PLACES[e.place]?.label.toLowerCase()}` : ''}`;
      hits += hit(cx - 12, cy - 7, 24, 14, tip);
    }
  }
  const rows = [...shown].sort((a, b) => b.at - a.at).map((e) => [md(e.at), fmtTime(e.at), TYPES[e.type].label, PLACES[e.place]?.label || '–']);
  return `${placeLegend}<div class="legend">${key('pee', 'Pee')}${key('poop', 'Poop')}${key('eat', 'Food')}${key('drink', 'Water')}</div>
    <svg class="chart" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${g}${marks}${hits}</svg>
    ${table('t-timeline', ['Day', 'Time', 'What', 'Where'], rows)}`;
}

const niceMax = (v) => [4, 6, 8, 10, 12, 16, 20, 30, 40].find((m) => m >= v) || Math.ceil(v / 20) * 20;

export function daily(events, n, now, width) {
  const rows = byDay(events, n, now);
  const L = 24, top = 8, plot = 130, H = top + plot + 22, W = width - L;
  const max = niceMax(Math.max(1, ...rows.map((r) => r.outside + r.contained + r.house)));
  const band = W / n, bw = Math.min(24, band - (n > 14 ? 2 : 6));
  const y = (v) => top + plot - (v / max) * plot;
  let g = [0, max / 2, max].map((v) =>
    `<line class="${v ? 'grid' : 'axis'}" x1="${L}" x2="${width}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  let hits = '';
  const every = n > 14 ? 5 : n > 7 ? 2 : 1;
  rows.forEach((r, i) => {
    const x = L + i * band + (band - bw) / 2;
    const segs = GROUPS.map(([k]) => [k, r[k]]).filter(([, v]) => v);
    let base = 0;
    segs.forEach(([k, v], j) => {
      const gap = j ? 2 : 0;
      const y1 = y(base + v), h = y(base) - y1 - gap;
      g += j === segs.length - 1
        ? `<path class="g-${k}" d="${topRound(x, y1, bw, h, 4)}"/>`
        : `<rect class="g-${k}" x="${x}" y="${y1}" width="${bw}" height="${h}"/>`;
      base += v;
    });
    if ((n - 1 - i) % every === 0) g += `<text class="tick" x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">${n > 7 ? new Date(r.at).getDate() : dow(r.at)}</text>`;
    hits += hit(L + i * band, top, band, plot, `${dow(r.at)} ${md(r.at)}: ${r.outside} outside, ${r.pen} x-pen, ${r.crate} crate, ${r.house} in the house`);
  });
  return `${placeLegend}<svg class="chart" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${g}${hits}</svg>
    ${table('t-daily', ['Day', 'Outside', 'X-pen', 'Crate', 'House'], rows.map((r) => [md(r.at), r.outside, r.pen, r.crate, r.house]).reverse())}`;
}

export function places(events) {
  const p = byPlace(events);
  const max = Math.max(1, ...Object.values(p).map((v) => v.pee + v.poop));
  return `<div class="bars">${Object.entries(PLACES).map(([k, { label, group }]) => {
    const { pee, poop } = p[k], t = pee + poop;
    const tip = `${label}: ${plural(pee, 'pee')}, ${plural(poop, 'poop')}`;
    return `<div class="bar" tabindex="0" data-tip="${tip}" aria-label="${tip}" role="img"><span class="lab">${label}</span>
      <span class="track">${t ? `<i class="g-${group}" style="width:calc((100% - 40px) * ${t / max})"></i>` : ''}<b>${t}</b></span></div>`;
  }).join('')}</div>${table('t-places', ['Where', 'Pee', 'Poop'], Object.entries(PLACES).map(([k, v]) => [v.label, p[k].pee, p[k].poop]))}`;
}

export function growthLine(rows, field, unit, width) {
  const pts = rows.filter((r) => r[field] != null).sort((a, b) => a.at - b.at);
  if (!pts.length) return '';
  const L = 34, R = 56, top = 12, plot = 120, H = top + plot + 22, W = width - L - R;
  const vals = pts.map((p) => p[field]);
  const step = [1, 2, 5, 10, 20, 50].find((k) => (Math.max(...vals) - Math.min(...vals)) / k <= 3) || 100;
  const lo = Math.max(0, Math.floor(Math.min(...vals) / step) * step - (vals.length === 1 ? step : 0));
  const hi = Math.max(lo + step, Math.ceil(Math.max(...vals) / step) * step);
  const t0 = pts[0].at, t1 = Math.max(pts.at(-1).at, t0 + 24 * HOUR);
  const x = (t) => L + (pts.length === 1 ? W : ((t - t0) / (t1 - t0)) * W);
  const y = (v) => top + plot - ((v - lo) / (hi - lo)) * plot;
  let g = '';
  for (let v = lo; v <= hi; v += step) g += `<line class="grid" x1="${L}" x2="${L + W}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  g += `<path class="line" d="M${pts.map((p) => `${x(p.at)},${y(p[field])}`).join('L')}"/>`;
  g += pts.map((p) => `<circle class="mk dot" cx="${x(p.at)}" cy="${y(p[field])}" r="4"/>`).join('');
  g += `<text class="endlab" x="${x(pts.at(-1).at) + 10}" y="${y(vals.at(-1)) + 4}">${vals.at(-1)} ${unit}</text>`;
  if (pts.length > 1) g += `<text class="tick" x="${L}" y="${H - 4}">${md(t0)}</text>`;
  g += `<text class="tick" x="${L + W}" y="${H - 4}" text-anchor="end">${md(pts.at(-1).at)}</text>`;
  const hits = pts.map((p) => hit(x(p.at) - 12, y(p[field]) - 12, 24, 24, `${md(p.at)}: ${p[field]} ${unit}`)).join('');
  return `<svg class="chart" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${g}${hits}</svg>`;
}
