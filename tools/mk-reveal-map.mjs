// Home opening, the deer's "reveal map" (OPEN-1, 2 Dec 2026). Run once, and again whenever the deer picture changes:
//   node tools/mk-reveal-map.mjs [preview-dir]
// Reads assets/images/sigil.png and writes assets/images/sigil-reveal.webp: one small grey picture in which each
// spot's shade says WHEN that part of the deer appears (0 = first, at the brow; 250 = last). The shade is the
// distance travelled along the deer's own lines from the light at the brow, so the drawing runs down the face and
// up the antlers; the dark fill and inner ornament follow the bright outline, and the gold and violet beads come last.
// site.js plays it (the "reveal map" part of the hw block). Needs ffmpeg and cwebp on this machine; nothing on the site needs it.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'assets/images/sigil.png'), OUT = path.join(ROOT, 'assets/images/sigil-reveal.webp'), TMP = path.join(process.env.TMPDIR || '/tmp', 'sigil-reveal.png');
const PREV = process.argv[2] ? path.resolve(process.argv[2]) : null;
const W = 440, H = Math.round(W * 1132 / 1100), BX = .5, BY = .5364;   // the brow's light: 50% across, 53.64% down
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', SRC, '-vf', `scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
const N = W * H, A = new Float32Array(N), L = new Float32Array(N), BEAD = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  const r = raw[i * 4] / 255, g = raw[i * 4 + 1] / 255, b = raw[i * 4 + 2] / 255, a = raw[i * 4 + 3] / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d > 0) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
  A[i] = a; L[i] = .299 * r + .587 * g + .114 * b;
  const sat = mx ? d / mx : 0;
  BEAD[i] = a > .4 && sat > .4 && mx > .45 && ((h >= 18 && h <= 62) || (h >= 268 && h <= 345)) ? 1 : 0;   // gold; violet and magenta
}
// a tiny binary heap
const heap = () => { const k = [], v = []; return {
  push(key, val) { let i = k.length; k.push(key); v.push(val); while (i) { const p = (i - 1) >> 1; if (k[p] <= k[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; } },
  pop() { const key = k[0], val = v[0], lk = k.pop(), lv = v.pop(); if (k.length) { k[0] = lk; v[0] = lv; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= k.length) break; if (c + 1 < k.length && k[c + 1] < k[c]) c++; if (k[i] <= k[c]) break; [k[c], k[i]] = [k[i], k[c]]; [v[c], v[i]] = [v[i], v[c]]; i = c; } } return [key, val]; },
  get size() { return k.length; } }; };
const flood = (dist, seeds, cost) => {
  const hp = heap(); seeds.forEach(i => hp.push(dist[i], i));
  while (hp.size) {
    const [d, i] = hp.pop(); if (d > dist[i]) continue;
    const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx, nd = Math.fround(d + cost(j, i) * (dx && dy ? 1.4142 : 1));
      if (nd < dist[j]) { dist[j] = nd; hp.push(nd, j); }
    }
  }
};
// 1. the road: along the deer's lines from the brow. Bright line is the fast road, any painted part a slower one,
//    empty space a slow crossing (so the loose beads above the antlers are still reached, late).
const SOLID = .35, G = new Float32Array(N).fill(Infinity), seeds = [];
const bx = BX * W, by = BY * H, r0 = W * .012;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + .5 - bx, y + .5 - by) <= r0) { G[y * W + x] = 0; seeds.push(y * W + x); }
flood(G, seeds, j => A[j] > SOLID ? (L[j] > .6 ? 1 : 3.5) : 7);
let gs = []; for (let i = 0; i < N; i++) if (A[i] > SOLID) gs.push(G[i]); gs.sort((a, b) => a - b);
const gMax = gs[Math.floor(gs.length * .997)];
// 2. the order: bright outline first, dark fill and inner ornament behind it, the beads last
const T = new Float32Array(N).fill(Infinity), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const solid = [];
for (let i = 0; i < N; i++) if (A[i] > SOLID) {
  const g = Math.min(1, G[i] / gMax), w = ss(.42, .7, L[i]);
  T[i] = BEAD[i] ? .7 + .3 * g : (.42 + .4 * g) * (1 - w) + .58 * g * w;
  solid.push(i);
}
// 3. the glow around each line arrives just after its line
flood(T, solid, j => A[j] > SOLID ? Infinity : .0035);   // painted parts keep their own moment
// 4. soften a little (kinder to the eye and to the file size), then write
const S = new Float32Array(N);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (A[j] > .004) { const k = dx || dy ? 1 : 2; s += T[j] * k; n += k; } }
  S[y * W + x] = n ? s / n : 1;
}
const out = Buffer.alloc(N);
for (let i = 0; i < N; i++) out[i] = A[i] > .004 ? Math.round(Math.min(1, S[i]) * 250) : 255;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W}x${H}`, '-i', '-', '-frames:v', '1', '-compression_level', '100', '-pred', 'mixed', TMP], { input: out });
execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', TMP, '-o', OUT]);   // about 18 KB; small errors in a timing map cannot be seen
console.log('map', OUT, fs.statSync(OUT).size, 'bytes', `${W}x${H}`);
if (PREV) {
  // a strip of the deer as the map would show it at nine moments, on the site's dark ground (a check for the eye)
  fs.mkdirSync(PREV, { recursive: true });
  const P = [.04, .12, .22, .34, .46, .58, .72, .86, 1.08], strip = Buffer.alloc(W * P.length * H * 3);
  P.forEach((p, k) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, m = out[i] / 250, vis = ss(m, m + .03, p), tip = vis * (1 - ss(0, .09, p - m)), a = A[i] * vis, o = ((y * W * P.length) + k * W + x) * 3;
    [6, 19, 31].forEach((bg, c) => { const v = raw[i * 4 + c] * (1 + 1.1 * tip) + [150, 190, 255][c] * tip * .5; strip[o + c] = Math.min(255, bg * (1 - a) + v * a); });
  } });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * P.length}x${H}`, '-i', '-', '-frames:v', '1', path.join(PREV, 'map-strip.png')], { input: strip });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', TMP, '-vf', 'scale=iw*2:ih*2:flags=neighbor', path.join(PREV, 'map-big.png')]);
  console.log('preview', PREV);
}
