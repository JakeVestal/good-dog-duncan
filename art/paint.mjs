// Repaints scenes.mjs as layered brush strokes, coarse to fine, and saves the site's art and icons.
// Needs Chrome and playwright-core:  npm i --no-save playwright-core && node art/paint.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { scenes } from './scenes.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const out = (p) => fileURLToPath(new URL(`../docs/${p}`, import.meta.url));

async function paint({ svg, w, h, focus }) {
  let s = 99;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const mk = () => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const cv = mk(), c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#b98a4e'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
  for (const [R, thr, len, onlyFocus] of [[26, 0, 7, 0], [12, 26, 8, 0], [6, 24, 8, 0], [3, 24, 7, 0], [1.6, 16, 7, 1]]) {
    const rc = mk().getContext('2d', { willReadFrequently: true });
    rc.filter = `blur(${R * 0.45}px)`; rc.drawImage(img, 0, 0);
    const ref = rc.getImageData(0, 0, w, h).data, cur = c.getImageData(0, 0, w, h).data;
    const at = (d, x, y) => { const i = (Math.min(h - 1, Math.max(0, y | 0)) * w + Math.min(w - 1, Math.max(0, x | 0))) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const lum = (x, y) => { const p = at(ref, x, y); return p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11; };
    const diff = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const pts = [], step = Math.max(2, R * 0.95);
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      const px = x + (rnd() - 0.5) * step, py = y + (rnd() - 0.5) * step;
      const inFocus = Math.hypot(px - focus[0], py - focus[1]) < focus[2];
      if (onlyFocus && !inFocus) continue;
      if (diff(at(ref, px, py), at(cur, px, py)) > (inFocus ? thr * 0.6 : thr) || !thr) pts.push([px, py]);
    }
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    for (const [x0, y0] of pts) {
      const col = at(ref, x0, y0), line = [[x0, y0]];
      let x = x0, y = y0, dx = 0, dy = 0;
      for (let k = 0; k < len; k++) {
        const gx = lum(x + 2, y) - lum(x - 2, y), gy = lum(x, y + 2) - lum(x, y - 2), m = Math.hypot(gx, gy);
        let nx = m > 1.5 ? -gy / m : dx || 0.85, ny = m > 1.5 ? gx / m : dy || 0.5; // stroke along the form
        if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
        dx = dx * 0.4 + nx * 0.6; dy = dy * 0.4 + ny * 0.6;
        x += dx * R; y += dy * R;
        if (k > 1 && diff(at(ref, x, y), col) > 34) break;
        line.push([x, y]);
      }
      const j = (rnd() - 0.5) * (R > 2 ? 20 : 6), warm = (rnd() - 0.5) * (R > 2 ? 10 : 2);
      const hairs = R > 5 ? 5 : R > 2 ? 2 : 1;
      for (let b = 0; b < hairs; b++) { // separate bristles give each stroke a ridge
        const o = hairs === 1 ? 0 : ((b + 0.5) / hairs - 0.5) * R * 1.5, v = j + (hairs > 1 ? (rnd() - 0.5) * 16 : 0);
        c.strokeStyle = `rgba(${col[0] + v + warm | 0},${col[1] + v | 0},${col[2] + v - warm | 0},.92)`;
        c.lineWidth = hairs === 1 ? R * 1.7 : (R * 2.3) / hairs * 1.35;
        c.beginPath();
        line.forEach(([px, py], i) => (i ? c.lineTo(px - dy * o, py + dx * o) : c.moveTo(px - dy * o, py + dx * o)));
        c.stroke();
      }
    }
  }
  return cv.toDataURL('image/png');
}

const b = await chromium.launch({ channel: 'chrome' });
const page = await b.newPage();
const shrink = (src, w, h, type, q, pad = 0) => page.evaluate(async ([src, w, h, type, q, pad]) => {
  const i = new Image(); i.src = src; await i.decode();
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.fillStyle = '#e6c47a'; x.fillRect(0, 0, w, h);
  x.drawImage(i, w * pad, h * pad, w * (1 - 2 * pad), h * (1 - 2 * pad));
  return c.toDataURL(type, q).split(',')[1];
}, [src, w, h, type, q, pad]);
const save = async (p, ...a) => writeFileSync(out(p), Buffer.from(await shrink(...a), 'base64'));
for (const [name, sc] of Object.entries(scenes)) {
  const src = await page.evaluate(paint, sc);
  if (name === 'portrait') {
    await save('art/portrait.webp', src, 320, 320, 'image/webp', 0.85);
    for (const n of [180, 192, 512]) await save(`icons/icon-${n}.png`, src, n, n, 'image/png');
    await save('icons/icon-maskable.png', src, 512, 512, 'image/png', 1, 0.09);
  } else await save(`art/${name}.webp`, src, sc.w, sc.h, 'image/webp', 0.8);
}
await b.close();
