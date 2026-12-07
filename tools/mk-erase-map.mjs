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
const SRC = path.join(ROOT, 'assets/images/sigil.png'), OUT = path.join(ROOT, 'assets/images/sigil-erase.webp'), TMP = path.join(process.env.TMPDIR || '/tmp', 'sigil-erase.png');
const PREV = process.argv[2] ? path.resolve(process.argv[2]) : null;
const W = 440, H = Math.round(W * 1132 / 1100), K = W / 1100, TOTAL = 4.8;
// the score, in seconds on the 5 s reference: [start, lasts, easing]
// 3 Dec, part 4 (the compare loop against open-R1.mp4, measured every 1/4 s): the clip's lines reach the brow by 1.1 s and are
// two thirds up the antlers by 2.0 s; the code was half a second behind. The clip's colour does not follow each line closely:
// the small coloured marks come up behind the lines, but the fills arrive together, bottom up, from 3.7 s, and the glow from 3.6 s.
// 3 Dec, loop p6 (Codex's breakdown of open-R1): separate paths in order: chin 0 to .3, muzzle .3 to .7, face contours .7 to 1.3,
// inner antler stems 1.1 to 2.1, eyes 2.0 to 2.4, brow ring 2.2 to 2.5, lateral branches 2.3 to 3.1, ears 2.7 to 3.3, tall extensions 3.0 to 3.6, beads 3.1 to 3.7.
const SCORE = { chin: [0, .15, 'out'], muzzle: [.2, .5, 'inout'], nose: [1.6, .7, 'linear'], face: [.7, .6, 'linear'], eyes: [2.0, .4, 'out'],
  sun: [2.2, 0, 'linear'], rays: [2.5, .6, 'out'], ear: [2.6, .4, 'out'], antler: [1.1, 1.0, 'inout'], stem: [1.1, 1.9, 'linear'], lat: [2.5, .8, 'inout'], ext: [3.0, .6, 'out'], goldline: [3.1, .5, 'inout'] };
const FILL_AT = 3.4, FILL_SWEEP = .8;   // the dark fills come up bottom-up over most of a second (was .3 s: the flood)
const BEAD_AT = 3.1, BEAD_SWEEP = .5;
const TIP = { muzzle: 1, face: 1, stem: 1, antler: 0, lat: 0, ext: 0 };   // at most four bright tips at a time: two sides of one pair, or antlers and ears
const LAG = 1.0, LAG_FAR = .3, DOT_LAG = .2, GLOW_AT = 3.7, GLOW_SWEEP = .9;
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
  if (y < 600 - ax * .02 && (y < 560 || ax < 150)) { if (stemAt(ax, y)[0] < 48) return 'stem'; return y < (ax < 250 ? 300 : 270) ? 'ext' : 'lat'; }
  return 'face';
};
const P = new Array(N); let range = {};
for (const i of solid) { P[i] = part(i); }
// the antlers are drawn by geometry, not by the road (the road ran through the glow and left loose fragments ahead of the lines):
// stems and tall extensions climb by height, the lateral branches spread outward from the antler root.
const GEO = { stem: (ax, y) => stemAt(ax, y)[1], antler: (ax, y) => 600 - y, ext: (ax, y) => 300 - y, lat: (ax, y) => Math.hypot(ax - 150, y - 560) };
for (const i of solid) { const p = P[i]; if (GEO[p]) { const x = (i % W + .5) / K, y = (((i / W) | 0) + .5) / K; G[i] = GEO[p](Math.abs(x - 550), y); } }
range = {}; for (const i of solid) { const p = P[i]; (range[p] = range[p] || []).push(G[i]); }
for (const p in range) { const a = range[p].sort((x, y) => x - y); range[p] = [a[Math.floor(a.length * .02)], a[Math.floor(a.length * .98)]]; }
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const EASE = { linear: x => x, inout: x => x * x * (3 - 2 * x), out: x => 1 - (1 - x) * (1 - x) };
// ===== MOTION-1 part 7 (3 Dec 2026): the FLIGHT's erase map. Lines 1-95 are mk-reveal-map-r1.mjs (the same parts).
// Writes assets/images/sigil-erase.webp: left half = WHEN each spot is gone, in seconds of the flight clip (flight-3d.mp4),
// ES..EE mapped to 0..250; right half = HOW: 0 a line (quick), 64 a coloured fill, 128 glow, 160 the brow sun (dims over a second), 192 ornament (beads, rays: soft).
// Order from Codex's frame-by-frame of the clip (loop-p6/codex/break-up.md): beads and rays .9-1.4; tall extensions from the tips 1.2-1.55;
// stems tip to root 1.3-2.3; lateral branches outward-in 1.35-2.0; ears outer-in 1.85-2.35; cheeks and face 2.05-2.45; muzzle 2.15-2.4;
// the paired eye lines last, 2.5-2.75; the brow sun dims slowly to 2.0. site.js plays it forward going up, backward coming home.
// the dotted strands: small separate specks (their own components) go with the beads
const DOT = new Uint8Array(N); { const seen = new Int32Array(N).fill(-1), on = i => A[i] > .35 && L[i] > .25; let id = 0;
  for (let s0 = 0; s0 < N; s0++) { if (seen[s0] >= 0 || !on(s0)) continue; const st = [s0], comp = []; seen[s0] = id;
    while (st.length) { const i = st.pop(); comp.push(i); const x = i % W, y = (i / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (seen[j] < 0 && on(j)) { seen[j] = id; st.push(j); } } }
    if (comp.length < 40) for (const i of comp) { DOT[i] = 1; const x = i % W, y = (i / W) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H) DOT[ny * W + nx] = 1; } }
    id++; } }
const ES = .4, EE = 3.0, E = new Float32Array(N).fill(-1), KIND = new Uint8Array(N);
for (const i of solid) {
  const p = P[i], x = (i % W + .5) / K, y = (((i / W) | 0) + .5) / K, ax = Math.abs(x - 550);
  const prog = cl((G[i] - range[p][0]) / Math.max(1e-6, range[p][1] - range[p][0]));
  const colour = BEAD[i] ? 1 : 1 - ss(.42, .7, L[i]);
  let e, k = 0;
  if (p === 'sun') { e = .95; k = 160; }   // p11 f41: back to .95 (f40's 1.8 left a crisp dark disc in the brow: both judges called it a hole)
  else if (p === 'rays') { e = .8 + .3 * cl((Math.hypot(x - 550, y - 608) - 54) / 56); k = 192; }
  else if (p === 'goldline') { e = 1.5 + .8 * cl(y / 560); k = 192; }   // p11 f40: on the antlers' one edge (was 1.0-1.4, ahead of it: a gap above the brow)
  else if (p === 'ext' || p === 'lat' || (p === 'stem' && prog >= .18)) e = 1.5 + .8 * cl(y / 560);   // f39: f38's 1.2-2.0 ran ~.4 s early (the crisp edge loses the soft tail's linger)   // p10 f38 (the rebuild): ONE edge moves down every antler, tips 1.2 s to ear level 2.0 s, so they shorten as crisp stubs (was per branch: filaments)
  else if (p === 'stem') e = 2.55 + .2 * (1 - prog / .18);   // p11 f40: +.1   // p8 f28: was 1.25 + .75 (the crown went ~.2 s early)   // the two stem roots above the eyes stay with them
   // p8 f28: was 1.55 + .6
  else if (p === 'ear') e = 2.15 + .3 * (1 - cl((ax - 195) / 205));   // f41: between f39 and f40   // p11 f40: both judges: the remnant goes ~.2 s early (was 2.0-2.4)
  else if (p === 'eyes') { const re = Math.hypot(ax - 98, y - 742); e = re < 24 ? 2.3 : y > 748 ? 2.4 + .1 * cl((re - 24) / 26) : 2.75 - .15 * cl((re - 24) / 26); }   // f41: +.1 on f39   // p11 f40: +.2-.25   // p8 f30: the lower arcs go early, so no closed loops are left   // the eyeball goes first; the wedge lines round it last
  else if (p === 'nose') e = 2.4 + .15 * cl((930 - y) / 240);
  else if (p === 'muzzle') e = 2.2 + .25 * cl((1062 - y) / 132);
  else if (p === 'chin') e = 2.2;
  else e = 2.3 + .3 * (1 - cl(ax / 420));   // f41   // p11 f40: face outline gone 2.4-2.7 (was 2.2-2.5)   // p10 f38: face and cheek strokes gone by 2.3, leaving the eye arcs as the last remnant   // p8 f30: was 2.0 + .35; the angular brow and cheek strokes stay with the eyes                      // face and cheeks, outside in
  if ((BEAD[i] || DOT[i]) && y < 640 && p !== 'sun') { e = Math.min(e, .7 + .5 * cl(y / 640)); k = 192; }   // beads and fine decoration, top first
  else if (colour > .5 && k === 0) { e = Math.min(e, BEAD[i] ? 1.9 : 2.4); k = 64; }   // f41: fills stay with their lines (f40: fills gone 2.2, bare white outline after: a snap)            // coloured fills dim out with the crown and are gone by 2.4
  E[i] = e; KIND[i] = k;
}
// the glow goes a little ahead of its own line
const Dg = new Float32Array(N).fill(Infinity), nearE = new Float32Array(N);
for (const i of solid) { Dg[i] = 0; nearE[i] = E[i]; }
flood(Dg, solid, () => 1, nearE);
let maxDg = 1; for (let i = 0; i < N; i++) if (!(A[i] > SOLID) && Dg[i] < 60 && Dg[i] > maxDg) maxDg = Dg[i];
for (let i = 0; i < N; i++) if (!(A[i] > SOLID)) { E[i] = nearE[i] - (Dg[i] <= 2.2 ? .03 : .25 + .5 * Math.min(1, Dg[i] / maxDg)); KIND[i] = Dg[i] <= 2.2 ? KIND[i] || 0 : 128; }
const outE = Buffer.alloc(N * 2).fill(255);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x; if (!(A[i] > .004)) { outE[y * W * 2 + x] = 0; outE[y * W * 2 + W + x] = 0; continue; }
  let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (A[j] > .004 && Math.abs(E[j] - E[i]) < .3) { const kk = dx || dy ? 1 : 2; s += E[j] * kk; n += kk; } }
  outE[y * W * 2 + x] = Math.round(cl((s / n - ES) / (EE - ES)) * 250);
  outE[y * W * 2 + W + x] = KIND[i];
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W * 2}x${H}`, '-i', '-', '-frames:v', '1', TMP], { input: outE });
execFileSync('cwebp', ['-quiet', '-q', '90', '-m', '6', TMP, '-o', OUT]);
console.log('erase map', OUT, fs.statSync(OUT).size, 'bytes');
if (PREV) {
  fs.mkdirSync(PREV, { recursive: true });
  const at = [.6, 1.0, 1.3, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8], strip = Buffer.alloc(W * at.length * H * 3);
  const WID = { 0: .22, 64: .5, 128: .5, 160: 1.1, 192: .4 };
  at.forEach((sec, kq) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, e = ES + outE[y * W * 2 + x] / 250 * (EE - ES), w = WID[outE[y * W * 2 + W + x]] ?? .22, a = A[i] * (1 - ss(e - w, e, sec)), o = ((y * W * at.length) + kq * W + x) * 3;
    [6, 19, 31].forEach((bg, ch) => { strip[o + ch] = Math.min(255, bg * (1 - a) + raw[i * 4 + ch] * a); });
  } });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * at.length}x${H}`, '-i', '-', '-frames:v', '1', path.join(PREV, 'erase-strip.png')], { input: strip });
  console.log('preview', PREV);
}
