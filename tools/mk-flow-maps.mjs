// MOTION-1 part 12 (5 Dec 2026): one "flow map" for both homepage moves, replacing the part-by-part reveal and erase maps.
// Vinay, 5 Dec: the drawing went "cut, cut, cut" (point-by-point, not the logic of what draws in between), and the scroll
// break-up was slow, unlit and opened a gap in the forehead. The old maps were lossy WebP (noisy times = flicker) and the
// tip lights a 25 fps list (steps on a 60 fps screen). Here each spot's moment is its distance ALONG THE INK from one
// source, so every frame between two moments is the same stroke grown a little further: continuous by construction.
//   R = the opening: distance along the lines from the chin tip (0 = the chin, 1 = the farthest antler tip)
//   G = the flight: distance along the lines from the brow centre (0 = the brow, 1 = the farthest tip); site.js erases
//       from 1 down to 0, so the deer goes from the outside in and the brow is always the last to go (no hole there).
//   B = the seven lines of jewels (part 21c): 255 inside them, 0 elsewhere; both moves hide and show them by this mark.
// Written lossless (PNG), so the times carry no compression noise.
//   node tools/mk-flow-maps.mjs [preview-dir]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'assets/images/sigil.png'), OUT = path.join(ROOT, 'assets/images/sigil-flow.png');
const PREV = process.argv[2] ? path.resolve(process.argv[2]) : null;
const W = 440, H = Math.round(W * 1132 / 1100), N = W * H;
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', SRC, '-vf', `scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
const A = new Float32Array(N), L = new Float32Array(N); for (let i = 0; i < N; i++) { A[i] = raw[i * 4 + 3] / 255; L[i] = A[i] ? (.299 * raw[i * 4] + .587 * raw[i * 4 + 1] + .114 * raw[i * 4 + 2]) / 255 / Math.max(A[i], .01) : 0; }
const LN = Float32Array.from(L, (l, i) => A[i] > .3 && l > .42 ? 1 : 0);   // the bright line art
// cost of one pixel step: cheap along the solid ink, dearer through the soft glow, dear across empty space (so a gap is
// bridged only where no line leads there, e.g. the separate beads, and they follow just after the line beside them)
const cost = (i) => LN[i] ? 1 : A[i] > .06 ? 5 : 9;   // lines lead; the dark fill and soft glow follow their nearest line
const heap = () => { let cap = 1 << 20, k = new Float64Array(cap), v = new Int32Array(cap), n = 0; return {
  push(key, val) { if (n === cap) { cap *= 2; const k2 = new Float64Array(cap), v2 = new Int32Array(cap); k2.set(k); v2.set(v); k = k2; v = v2; }
    let i = n++; while (i) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; },
  pop() { const key = k[0], val = v[0]; n--; if (n) { const lk = k[n], lv = v[n]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (lk <= k[c]) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; } return [key, val]; },
  get size() { return n; } }; };
const geo = (seeds, cost) => {
  const D = new Float64Array(N).fill(1e9), h = heap();
  for (const i of seeds) { D[i] = 0; h.push(0, i); }
  while (h.size) { const [d, i] = h.pop(); if (d > D[i]) continue; const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx, nd = d + (dx && dy ? 1.4142 : 1) * .5 * (cost(i) + cost(j)); if (nd < D[j]) { D[j] = nd; h.push(nd, j); } } }
  let mx = 0; for (let i = 0; i < N; i++) if (A[i] > .004 && D[i] > mx) mx = D[i];
  const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = Math.min(1, D[i] / mx);
  // a light blur inside the ink only: the 8-neighbour fronts lose their facets
  const s = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let t = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (A[j] > .004 && Math.abs(o[j] - o[i]) < .03) { const k = dx || dy ? 1 : 2; t += o[j] * k; n += k; } }
    s[i] = n ? t / n : o[i]; }
  return s;
};
let chinY = 0; for (let i = 0; i < N; i++) if (A[i] > .35) chinY = Math.max(chinY, (i / W) | 0);
const chin = [], brow = [], BX = W / 2, BY = H * .5364, BR = W * .022;
for (let i = 0; i < N; i++) { const x = i % W, y = (i / W) | 0;
  if (A[i] > .35 && y >= chinY - 3 && Math.abs(x + .5 - W / 2) < W * .03) chin.push(i);
  if (Math.hypot(x + .5 - BX, y + .5 - BY) < BR) brow.push(i); }
// p22d (8 Dec, his note: "the earlier line-by-line drawing ... not a band from bottom to top"): the opening's R now travels along the
// bright LINES only (a step off a line costs 8, a gap 14), so each stroke traces itself from the chin; the fill and glow then take the
// moment of their nearest line (+ a hair) and the shader brings them in behind it. G (the flight) keeps its own road, untouched (L19).
// the white strokes only (near-white, unsaturated, solid): LN counts most of the blue body as line, which made the road a straight band
const WL = new Uint8Array(N); for (let i = 0; i < N; i++) { const a = A[i]; if (a < .5) continue; const r = raw[i * 4] / a, g = raw[i * 4 + 1] / a, b = raw[i * 4 + 2] / a, mx = Math.max(r, g, b), mn = Math.min(r, g, b); WL[i] = mx > 175 && (mx - mn) / mx < .38 ? 1 : 0; }
const costR = (i) => WL[i] ? 1 : A[i] > .06 ? 10 : 16;
const Rl = geo(chin, costR), G = geo(brow, cost), R = new Float32Array(N);
{ const D = new Float64Array(N).fill(1e9), h = heap(); for (let i = 0; i < N; i++) if (WL[i]) { D[i] = Rl[i]; h.push(D[i], i); }
  while (h.size) { const [d, i] = h.pop(); if (d > D[i]) continue; const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx, nd = d + .0015; if (nd < D[j]) { D[j] = nd; h.push(nd, j); } } }
  let mL = 0; for (let i = 0; i < N; i++) if (WL[i] && D[i] < 1e8) mL = Math.max(mL, D[i]);   // 1 = the last stroke's end (the faint outer glow no longer stretches the scale)
  for (let i = 0; i < N; i++) R[i] = Math.min(1, D[i] < 1e8 ? D[i] / mL : 1); }
// B = the seven LINES OF JEWELS (MOTION-1 part 21c, 7 Dec 2026; his words: "three lines on the left side of the horns, three lines on
// the right side of the horns, and one line which is above the sun. Let all of this be hidden, and let it be revealed only in the
// final wave"). They float between the antlers, so they are marked by PLACE, not by colour (the old colour test let the teal ones draw
// early with the lines and held the deer's own warm colours back as a "second layer"). Each line is a chain of points [x, y, radius]
// in the art's own pixels (1100 x 1132), lower end last; the right three are the left three mirrored. 255 = jewel line, 0 = the deer.
const JL = { outer: [[270, 13, 8], [259, 18, 8], [248, 24, 9], [238, 30, 9], [228, 38, 10], [216, 47, 10], [204, 58, 11], [192, 70, 11], [182, 84, 12], [173, 100, 12], [163, 117, 13], [151.5, 150, 29], [144, 198, 27], [138, 240, 19], [137, 255, 9], [136.5, 262, 7]],
  middle: [[325, 38, 8], [313, 48, 8], [301, 60, 9], [290, 69, 9], [275, 82, 10], [265, 94, 10], [256, 104, 10], [249, 115, 11], [242, 129, 11], [236, 138, 11], [230, 151, 12], [225, 169, 12], [218, 208, 28], [216, 242, 10], [216, 268, 10], [216, 298, 28], [216, 338, 19], [218, 362, 9], [221, 373, 8], [225, 385, 8], [228, 396, 7]],
  inner: [[362, 115, 6], [362, 129, 7], [361.5, 143, 8], [361, 160, 9], [361, 177, 10], [361, 198, 19], [361, 238, 27], [360, 276, 17], [360, 292, 7], [360, 310, 6]] };
const JC = [[550, 300, 6], [550, 321, 8], [550, 341.5, 10], [550, 367.5, 12], [550, 392, 14], [550, 422, 23], [550, 462, 23], [550, 499, 19], [550, 511, 6]];
const JLINES = [JC, ...Object.values(JL).flatMap(l => [l, l.map(([x, y, r]) => [1100 - x, y, r])])], KS = W / 1100, J = new Float32Array(N);
for (const ln of JLINES) for (let s = 0; s + 1 < ln.length; s++) { const [x0, y0, r0] = ln[s].map(v => v * KS), [x1, y1, r1] = ln[s + 1].map(v => v * KS), dx = x1 - x0, dy = y1 - y0, rm = Math.max(r0, r1) + 2;
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - rm)); y <= Math.min(H - 1, Math.ceil(Math.max(y0, y1) + rm)); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - rm)); x <= Math.min(W - 1, Math.ceil(Math.max(x0, x1) + rm)); x++) {
    const t = Math.min(1, Math.max(0, ((x + .5 - x0) * dx + (y + .5 - y0) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x + .5 - x0 - t * dx, y + .5 - y0 - t * dy) - (r0 + t * (r1 - r0));
    J[y * W + x] = Math.max(J[y * W + x], Math.min(1, Math.max(0, .5 - d / 1.6))); } }
const rgb = Buffer.alloc(N * 3);
for (let i = 0; i < N; i++) { rgb[i * 3] = Math.round(R[i] * 255); rgb[i * 3 + 1] = Math.round(G[i] * 255); rgb[i * 3 + 2] = Math.round(J[i] * 255); }
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-frames:v', '1', '-compression_level', '9', OUT], { input: rgb });
console.log('flow map', OUT, fs.statSync(OUT).size, 'bytes', `${W}x${H}`, 'chin seeds', chin.length, 'brow seeds', brow.length);
if (PREV) {   // what each move shows at a few moments: white = drawn / still there
  fs.mkdirSync(PREV, { recursive: true });
  for (const [name, F, inv] of [['open', R, false], ['flight', G, true]]) for (const f of [.15, .3, .5, .7, .9]) {
    const LW = inv ? LN : WL, b = Buffer.alloc(N); for (let i = 0; i < N; i++) if (A[i] > .06) b[i] = (inv ? F[i] < 1 - f : F[i] < f) ? (LW[i] ? 255 : 150) : (LW[i] ? 70 : 30);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W}x${H}`, '-i', '-', path.join(PREV, `${name}-${f}.png`)], { input: b }); }
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...['.15', '.3', '.5', '.7', '.9'].flatMap(f => ['-i', path.join(PREV, `open-${+f}.png`)]), ...['.15', '.3', '.5', '.7', '.9'].flatMap(f => ['-i', path.join(PREV, `flight-${+f}.png`)]),
    '-filter_complex', '[0][1][2][3][4]hstack=inputs=5[a];[5][6][7][8][9]hstack=inputs=5[b];[a][b]vstack', path.join(PREV, 'flow-strip.png')]);
  console.log('preview', path.join(PREV, 'flow-strip.png'));
}
