// Home flight (MOTION-1, 3 Dec 2026): the deer "thinned to pale line", for the moment it comes apart (flight-3d.mp4, 1.5 to 2.6 s).
// Run once, and again whenever the deer picture changes:   node tools/mk-sigil-lines.mjs
// Reads assets/images/sigil.webp, keeps only its bright outlines, in one pale blue-white, and writes assets/images/sigil-lines.webp.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const W = 480, H = Math.round(W * 1132 / 1100);
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(ROOT, 'assets/images/sigil.webp'), '-vf', `scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
const out = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) {
  const r = raw[i * 4] / 255, g = raw[i * 4 + 1] / 255, b = raw[i * 4 + 2] / 255, a = raw[i * 4 + 3] / 255, l = .299 * r + .587 * g + .114 * b;
  const t = Math.min(1, Math.max(0, (l - .5) / .28)), k = t * t * (3 - 2 * t) * a;
  out[i * 4] = 206; out[i * 4 + 1] = 230; out[i * 4 + 2] = 255; out[i * 4 + 3] = Math.round(255 * k);
}
const TMP = path.join(process.env.TMPDIR || '/tmp', 'sigil-lines.png');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', TMP], { input: out });
execFileSync('cwebp', ['-quiet', '-q', '82', '-alpha_q', '90', '-m', '6', TMP, '-o', path.join(ROOT, 'assets/images/sigil-lines.webp')]);
console.log('wrote assets/images/sigil-lines.webp');
