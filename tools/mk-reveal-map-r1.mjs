// Home opening, the deer's reveal map for "one unbroken climb" (open-R1, Vinay's pick, 3 Dec 2026; MOTION-1 step 3).
// Run once, and again whenever the deer picture changes:
//   node tools/mk-reveal-map-r1.mjs [preview-dir]
// Reads assets/images/sigil.png and writes assets/images/sigil-reveal-r1.webp: one small grey picture, two halves.
//   left half  = WHEN each spot appears (0 = first, 250 = the end of the drawing; the score's 4.8 s)
//   right half = HOW it appears: 0 a line (quick), 255 a line that carries the bright tip,
//                about 64 colour (comes up softly over 0.6 s), about 128 the outer glow (deepens over 1.2 s)
// The score is rounds/r-2026-12-03-motion/build/scores.json key "R1" (design/REPLICATION.md, moves o1 to o10):
// it starts at the chin tip and climbs; colour follows each line about a second behind (the clip's own lag; the score said half); the glow deepens last.
// One deliberate change from the score: the antlers start when the face lines reach the brow (1.7 s, not 1.5 s),
// so the climb is never broken into two places. site.js plays the map (the "reveal map" part of the hw block).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'assets/images/sigil.png'), OUT = path.join(ROOT, 'assets/images/sigil-reveal-r1.webp'), TMP = path.join(process.env.TMPDIR || '/tmp', 'sigil-reveal-r1.png');
const PREV = process.argv[2] ? path.resolve(process.argv[2]) : null;
const W = 440, H = Math.round(W * 1132 / 1100), K = W / 1100, TOTAL = 4.8;
// the score, in seconds on the 5 s reference: [start, lasts, easing]
// 3 Dec, part 4 (the compare loop against open-R1.mp4, measured every 1/4 s): the clip's lines reach the brow by 1.1 s and are
// two thirds up the antlers by 2.0 s; the code was half a second behind. The clip's colour does not follow each line closely:
// the small coloured marks come up behind the lines, but the fills arrive together, bottom up, from 3.7 s, and the glow from 3.6 s.
// 3 Dec, loop p6 (Codex's breakdown of open-R1): separate paths in order: chin 0 to .3, muzzle .3 to .7, face contours .7 to 1.3,
// inner antler stems 1.1 to 2.1, eyes 2.0 to 2.4, brow ring 2.2 to 2.5, lateral branches 2.3 to 3.1, ears 2.7 to 3.3, tall extensions 3.0 to 3.6, beads 3.1 to 3.7.
const SCORE = { chin: [0, .15, 'out'], muzzle: [.3, .4, 'inout'], bridge: [.6, .75, 'linear'], nose: [1.6, .7, 'linear'], face: [1.3, .8, 'linear'], eyes: [2.0, .4, 'out'],
  sun: [2.2, 0, 'linear'], rays: [2.35, .5, 'out'], ear: [2.6, .45, 'out'], antler: [1.1, 1.0, 'inout'], stem: [1.1, 1.0, 'linear'], lat: [2.3, .8, 'inout'], ext: [3.0, .6, 'out'], goldline: [2.9, .5, 'inout'] };
// p9 o19 (Fable + by eye): the clip grows two tall stems with tip lights by ~1.9 s on a narrow face; laterals 2.55-3.05, ears 2.75-3.05
const FILL_AT = 3.1, FILL_SWEEP = .8, FILL_LAG = .5;   // p10 o26: back to o14's bottom-up 3.1 (o25's 2.45 top-down: Fable 'cyan 1.2 s early')   // p10 o25: the clip colours the antler interiors from 2.5 s, the face by ~3.0 (top down), each behind its line   // p7: 3.4 left the code 15 points behind at 2.8-3.5 s   // the dark fills come up bottom-up over most of a second (was .3 s: the flood)
const BEAD_AT = 2.85, BEAD_SWEEP = .5;
const TIP = {};   // p10 o23: no shader tips; the tip lights are separate dots (sigil-tips-r1.json, drawn by site.js)   // p9 o19: laterals carry tip lights (the clip's 2.6-2.9 sparkle)   // at most four bright tips at a time: two sides of one pair, or antlers and ears
const LAG = 1.0, LAG_FAR = .3, DOT_LAG = .2, GLOW_AT = 4.05, GLOW_SWEEP = .9;
const C_LINE = 0, C_TIP = 255, C_COLOUR = 64, C_GLOW = 128;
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
// p10 o23 (the rebuild): the clip draws the deer's WHITE line art first (long connected white strokes); every other mark
// (cyan hatching, small dots, colour) waits until its line has passed. MAIN = this 440 px spot is mostly line art.
const DET_LAG = .7, DET_AT = 2.2, MIN_LINE = 600, TIP_PARTS = { bridge: 1, muzzle: 1, nose: 1, face: 1, stem: 1, lat: 1, ext: 1, ear: 1 };
const MAIN = new Uint8Array(N);
{ const MW = 1100, MH = 1132, MN = MW * MH, mr = execFileSync('ffmpeg', ['-v', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
  const wh = new Uint8Array(MN), keep = new Uint8Array(MN), seen = new Uint8Array(MN);
  for (let i = 0; i < MN; i++) { const r = mr[i * 4] / 255, g = mr[i * 4 + 1] / 255, b = mr[i * 4 + 2] / 255, a = mr[i * 4 + 3] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); wh[i] = a > .5 && .299 * r + .587 * g + .114 * b > .72 && (mx ? (mx - mn) / mx : 0) < .32 ? 1 : 0; }
  for (let s0 = 0; s0 < MN; s0++) { if (!wh[s0] || seen[s0]) continue; const comp = [s0]; seen[s0] = 1;
    for (let q = 0; q < comp.length; q++) { const i = comp[q], x = i % MW, y = (i / MW) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; const j = ny * MW + nx; if (wh[j] && !seen[j]) { seen[j] = 1; comp.push(j); } } }
    if (comp.length >= MIN_LINE) for (const i of comp) keep[i] = 1; }
  const cnt = new Float32Array(N), tot = new Float32Array(N);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = y * MW + x; let k = keep[i]; if (!k) for (let d = 0; d < 4 && !k; d++) { const nx = x + [1, -1, 0, 0][d], ny = y + [0, 0, 1, -1][d]; if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && keep[ny * MW + nx]) k = 1; }
    const j = Math.min(H - 1, Math.floor(y * H / MH)) * W + Math.min(W - 1, Math.floor(x * W / MW)); tot[j]++; cnt[j] += k; }
  for (let i = 0; i < N; i++) MAIN[i] = tot[i] && cnt[i] / tot[i] >= .3 ? 1 : 0; }
const heap = () => { const k = [], v = []; return {
  push(key, val) { let i = k.length; k.push(key); v.push(val); while (i) { const p = (i - 1) >> 1; if (k[p] <= k[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; } },
  pop() { const key = k[0], val = v[0], lk = k.pop(), lv = v.pop(); if (k.length) { k[0] = lk; v[0] = lv; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= k.length) break; if (c + 1 < k.length && k[c + 1] < k[c]) c++; if (k[i] <= k[c]) break; [k[c], k[i]] = [k[i], k[c]]; [v[c], v[i]] = [v[i], v[c]]; i = c; } } return [key, val]; },
  get size() { return k.length; } }; };
// flood: shortest road from the seeds; `carry` (optional) is copied along the road from the seed it came from
const flood = (dist, seeds, cost, carry) => {
  const hp = heap(); seeds.forEach(i => hp.push(dist[i], i));
  while (hp.size) {
    const [d, i] = hp.pop(); if (d > dist[i]) continue;
    const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx, nd = Math.fround(d + cost(j, i) * (dx && dy ? 1.4142 : 1));
      if (nd < dist[j]) { dist[j] = nd; if (carry) carry[j] = carry[i]; hp.push(nd, j); }
    }
  }
};
const SOLID = .35, solid = []; let chinY = 0;
for (let i = 0; i < N; i++) if (A[i] > SOLID) { solid.push(i); chinY = Math.max(chinY, (i / W) | 0); }
// 1. the road: along the deer's own lines from the chin tip, the same on both sides
const G = new Float32Array(N).fill(Infinity), seeds = [];
for (const i of solid) { const x = i % W, y = (i / W) | 0; if (y >= chinY - 3 && Math.abs(x + .5 - W / 2) < W * .03) { G[i] = 0; seeds.push(i); } }
flood(G, seeds, j => A[j] > SOLID ? (L[j] > .6 ? 1 : 3.5) : 7);
for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) { const i = y * W + x, j = y * W + (W - 1 - x), m = Math.min(G[i], G[j]); G[i] = m; G[j] = m; }
// 2. the parts (tools: rounds/r-2026-12-03-motion/build/parts.py, on the 1100 px master)
// o7: the two inner antler stems, hand-drawn (right half as (|x-550|, y) on the 1100 px master), timed by arc length 1.1 to 2.1 s
const STEM = [[90,520],[103,467],[150,367],[197,287],[230,220],[243,133],[217,67],[183,7]];
const stemLen = [0]; for (let k = 1; k < STEM.length; k++) stemLen.push(stemLen[k-1] + Math.hypot(STEM[k][0]-STEM[k-1][0], STEM[k][1]-STEM[k-1][1]));
const stemAt = (ax, y) => { let best = 1e9, arc = 0; for (let k = 1; k < STEM.length; k++) { const [x0,y0] = STEM[k-1], [x1,y1] = STEM[k], dx = x1-x0, dy = y1-y0, l2 = dx*dx+dy*dy, u = cl0(((ax-x0)*dx+(y-y0)*dy)/l2), d = Math.hypot(ax-(x0+u*dx), y-(y0+u*dy)); if (d < best) { best = d; arc = stemLen[k-1] + u*Math.sqrt(l2); } } return [best, arc]; };
function cl0(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
const part = i => {
  const x = (i % W + .5) / K, y = (((i / W) | 0) + .5) / K, ax = Math.abs(x - 550), r = Math.hypot(x - 550, y - 608);
  if (r < 54) return 'sun';
  if (r < 110) return 'rays';
  if (ax < 34 && y < 545 && y > 250) return 'goldline';
  if (Math.hypot(ax - 98, y - 742) < 50) return 'eyes';
  if (y >= 1062) return 'chin';
  if (y >= 930 && ax < 120) return 'muzzle';
  if (ax < 46 && y >= 690 && y < 930) return 'nose';
  const xl = 550 - ax;
  if (xl < 418 && xl > 150 && ax > 195 && y > 488 && y < 712 && y > 488 + (xl - 170) * .16) return 'ear';
  if (y < 600 - ax * .02 && (y < 560 || ax < 150)) { { const sd = stemAt(ax, y)[0]; if (sd < 48 || (sd < 70 && y < 380)) return 'stem'; }   /* p9 o20: 48, and 70 above y 380 (the hand path drifts from the tall stem there; o19's 30 cut the stems apart) */ return y < (ax < 250 ? 300 : 270) ? 'ext' : 'lat'; }
  if (ax < 200 && y > 470) return 'bridge';   // p10 o24: the clip raises the face as two lines up the nose first (.6-1.25 s); the rest of the face after
  return 'face';
};
const P = new Array(N); let range = {};
for (const i of solid) { P[i] = part(i); }
// the antlers are drawn by geometry, not by the road (the road ran through the glow and left loose fragments ahead of the lines):
// stems and tall extensions climb by height, the lateral branches spread outward from the antler root.
const STEM_CUT = 230;   // p10 o24: the stems grow to about y 230 by 2.1 s; their tall tops wait for the extensions (3.0-3.6 s)
const GEO = { stem: (ax, y) => stemAt(ax, y)[1], antler: (ax, y) => 600 - y, ext: (ax, y) => 300 - y, lat: (ax, y) => Math.hypot(ax - 150, y - 560) };
for (const i of solid) { const p = P[i]; if (GEO[p]) { const x = (i % W + .5) / K, y = (((i / W) | 0) + .5) / K; G[i] = GEO[p](Math.abs(x - 550), y); } }
range = {}; for (const i of solid) { const p = P[i]; (range[p] = range[p] || []).push(G[i]); }
for (const p in range) { const a = range[p].sort((x, y) => x - y); range[p] = [a[Math.floor(a.length * .02)], a[Math.floor(a.length * .98)]]; }
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const EASE = { linear: x => x, inout: x => x * x * (3 - 2 * x), out: x => 1 - (1 - x) * (1 - x) };
if (process.env.DEBUG_PARTS) { const col = { bridge: [255,200,200], chin: [255,255,255], muzzle: [255,0,0], nose: [0,255,0], face: [60,60,255], eyes: [255,255,0], sun: [255,0,255], rays: [0,255,255], ear: [255,128,0], antler: [200,200,200], lat: [160,0,255], ext: [0,255,128], goldline: [255,100,100], stem: [255,255,255] }; const buf = Buffer.alloc(N * 3); for (const i of solid) { const c = col[P[i]]; buf[i*3] = c[0]; buf[i*3+1] = c[1]; buf[i*3+2] = c[2]; } execFileSync('ffmpeg', ['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',`${W}x${H}`,'-i','-',process.env.DEBUG_PARTS], { input: buf }); }
// 3. when, and how, each painted spot appears
const T = new Float32Array(N).fill(Infinity), C = new Float32Array(N);
for (const i of solid) {
  const p = P[i], [t0, dur, ease] = SCORE[p], x = (i % W + .5) / K, y = (((i / W) | 0) + .5) / K;
  let prog = cl((G[i] - range[p][0]) / Math.max(1e-6, range[p][1] - range[p][0]));
  if (p === 'rays') prog = cl((Math.hypot(x - 550, y - 608) - 54) / 56);
  if (p === 'goldline') prog = cl((545 - y) / 295);
  let line = t0 + dur * EASE[ease](prog);
  if (p === 'stem') { const a = G[i], aC = stemAt(226, STEM_CUT)[1], a0 = range.stem[0], a1 = Math.max(aC + 1, range.stem[1]); line = a <= aC ? 1.3 + .9 * cl((a - a0) / (aC - a0)) : 3.0 + .6 * cl((a - aC) / (a1 - aC)); }
  const colour = BEAD[i] ? 1 : 1 - ss(.42, .7, L[i]);          // 1 = a coloured mark or dark fill, 0 = a bright line
  if (p === 'rays' && !BEAD[i]) {   // o7: the brow ring: pale rim lines go round 2.2 to 2.5 s; dark interior comes up with the late fills, never a dark hole
    const ang = (Math.atan2(y - 608, Math.abs(x - 550)) + Math.PI / 2) / Math.PI;
    if (colour <= .5) { T[i] = 2.2 + .3 * ang; C[i] = C_LINE; } else { T[i] = FILL_AT + FILL_SWEEP * (1 - y / 1132); C[i] = C_COLOUR; }
    continue;
  }
  if (p === 'sun' || p === 'rays' || p === 'goldline') { T[i] = line; C[i] = C_COLOUR; continue; }   // they only ever come up as colour, in place: never a gold line growing, never a burst
  const lag = p === 'chin' ? .12 : (p === 'stem' || p === 'antler' || p === 'lat' || p === 'ext' || p === 'ear') ? LAG_FAR : LAG;                        // the chin diamond takes its colour at once
  const dot = p === 'eyes' && Math.hypot(Math.abs(x - 550) - 98, y - 742) < 13 ? DOT_LAG : 0;
  T[i] = colour > .5 && !BEAD[i] && p !== 'chin' ? Math.max(line + FILL_LAG, FILL_AT + FILL_SWEEP * (1 - y / 1132)) : line + lag * colour + dot;   // fills: together, bottom up; marks: behind their line
  if (BEAD[i] && (p === 'stem' || p === 'lat' || p === 'ext')) T[i] = Math.max(T[i], BEAD_AT + BEAD_SWEEP * (1 - y / 600));   // beads and fine decoration 3.1 to 3.7
  if (!MAIN[i] && p !== 'chin' && !(colour > .5 && !BEAD[i])) T[i] = Math.max(T[i], line + DET_LAG, DET_AT);   // o23: fine detail waits for its line
  C[i] = colour > .5 ? C_COLOUR : TIP[p] ? C_TIP : C_LINE;
}
if (process.env.DEBUG_T) { const at = +process.env.DEBUG_T, buf = Buffer.alloc(N * 3); for (const i of solid) { const on = T[i] <= at; buf[i*3] = on ? 255 : MAIN[i] ? 0 : 50; buf[i*3+1] = on ? 255 : MAIN[i] ? 120 : 50; buf[i*3+2] = on ? 255 : MAIN[i] ? 0 : 50; } execFileSync('ffmpeg', ['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',`${W}x${H}`,'-i','-',process.env.DEBUG_OUT], { input: buf }); }
// 4. the glow: a hair of it comes with its line; the rest deepens at the end, evenly
const D = new Float32Array(N).fill(Infinity), near = new Float32Array(N);
for (const i of solid) { D[i] = 0; near[i] = T[i]; }
flood(D, solid, () => 1, near);
let maxD = 1; for (let i = 0; i < N; i++) if (!(A[i] > SOLID) && D[i] < 1e8 && D[i] > maxD && D[i] < 60) maxD = D[i];
for (let i = 0; i < N; i++) if (!(A[i] > SOLID)) {
  if (D[i] <= 2.2) { T[i] = near[i] + .04; C[i] = C_LINE; }
  else { T[i] = Math.max(near[i] + .3, GLOW_AT + GLOW_SWEEP * Math.min(1, D[i] / maxD)); C[i] = C_GLOW; }   // the glow deepens outward, over most of a second
}
// 5. soften the times a little, then write both halves side by side
const out = Buffer.alloc(N * 2).fill(255);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x; if (!(A[i] > .004)) { out[y * W * 2 + W + x] = 0; continue; }
  let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (A[j] > .004 && Math.abs(T[j] - T[i]) < .5) { const k = dx || dy ? 1 : 2; s += T[j] * k; n += k; } }
  out[y * W * 2 + x] = Math.round(cl(Math.min(s / n, TOTAL - (C[i] === C_GLOW ? .7 : C[i] === C_COLOUR ? .5 : .15)) / TOTAL) * 250);
  out[y * W * 2 + W + x] = C[i];
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W * 2}x${H}`, '-i', '-', '-frames:v', '1', TMP], { input: out });
execFileSync('cwebp', ['-quiet', '-q', '86', '-m', '6', TMP, '-o', OUT]);
// 6. o23: the tip lights. At each moment, the newest line-art spots of each growing part, gathered into small clusters:
// one bright dot per growing end (centroid of the spots drawn in the last .08 s). site.js draws them; positions are 0..1 of the box.
{ const FPS = 25, END = 3.8, frames = [];
  for (let f = 0; f <= END * FPS; f++) { const t = f / FPS, cs = [];
    for (let i = 0; i < N; i++) { if (!MAIN[i] || !TIP_PARTS[P[i]]) continue; const sec = out[(((i / W) | 0) * W * 2) + (i % W)] / 250 * TOTAL; if (sec > t || sec <= t - .08) continue;
      const x = i % W, y = (i / W) | 0, w = 1 + (sec - t + .08) / .08; let c = cs.find(c => Math.hypot(c.x / c.w - x, c.y / c.w - y) < 12);
      if (!c) { c = { x: 0, y: 0, w: 0, n: 0 }; cs.push(c); } c.x += x * w; c.y += y * w; c.w += w; c.n++; }
    frames.push(cs.filter(c => c.n >= 3).sort((a, b) => b.n - a.n).slice(0, 8).map(c => [+(c.x / c.w / W).toFixed(4), +(c.y / c.w / H).toFixed(4), +Math.min(1, c.n / 10).toFixed(2)])); }
  fs.writeFileSync(path.join(ROOT, 'assets/images/sigil-tips-r1.json'), JSON.stringify({ fps: FPS, total: TOTAL, f: frames }));
  console.log('tips', frames.reduce((a, f) => a + f.length, 0), 'dots over', frames.length, 'frames; per frame', frames.filter((_, k) => k % 12 === 0).map(f => f.length).join(' '));
  globalThis.TIPS = frames; }
console.log('map', OUT, fs.statSync(OUT).size, 'bytes', `${W * 2}x${H}`, 'chin tip at', ((chinY + .5) / H).toFixed(4), 'of the height');
if (PREV) {
  // the deer as the map shows it at ten moments (seconds on the reference), on the site's dark ground
  fs.mkdirSync(PREV, { recursive: true });
  const at = [.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.4, 4.8], strip = Buffer.alloc(W * at.length * H * 3);
  at.forEach((sec, k) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, m = out[y * W * 2 + x] / 250, c = out[y * W * 2 + W + x] / 255, p = sec / TOTAL;
    const tipF = ss(.7, .9, c), soft = (1 - tipF) * Math.min(1, c * 2), w = .03 + .22 * soft, vis = ss(m, m + w, p), tip = tipF * vis * (1 - ss(0, .07, p - m)), a = A[i] * vis, o = ((y * W * at.length) + k * W + x) * 3;
    [6, 19, 31].forEach((bg, ch) => { const v = raw[i * 4 + ch] * (1 + .6 * tip) + [140, 190, 255][ch] * tip * .35; strip[o + ch] = Math.min(255, bg * (1 - a) + v * a); });
  }
  const fr = globalThis.TIPS[Math.round(sec * 25)] || [];
  for (const [u, v, am] of fr) { const cx = u * W, cy = v * H; for (let y = Math.floor(cy - 9); y <= cy + 9; y++) for (let x = Math.floor(cx - 9); x <= cx + 9; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const d = Math.hypot(x - cx, y - cy), g = am * (Math.exp(-d * d / 2.2) + .5 * Math.exp(-d * d / 22)), o = ((y * W * at.length) + k * W + x) * 3; [255, 255, 255].forEach((_, ch) => { strip[o + ch] = Math.min(255, strip[o + ch] + g * [235, 245, 255][ch]); }); } }
  });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * at.length}x${H}`, '-i', '-', '-frames:v', '1', path.join(PREV, 'map-r1-strip.png')], { input: strip });
  console.log('preview', PREV);
}
