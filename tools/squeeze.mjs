// Makes the small copies the pages load (assets/min/) from the readable files (assets/css/, assets/js/),
// and gives each link its new ?v= only when that file changed. Run after any CSS or JavaScript change:
//   node tools/squeeze.mjs          write
//   node tools/squeeze.mjs --check  only say what is out of date
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), check = process.argv.includes('--check'), at = f => path.join(root, f);
const esbuild = (text, kind) => execFileSync('npx', ['--yes', 'esbuild@0.28.2', '--minify', '--loader=' + kind], { input: text, encoding: 'utf8', maxBuffer: 1e8, stdio: ['pipe', 'pipe', 'inherit'] });
// kauyumari first: site.js names those two files, so its own copy carries their stamps
const files = ['kauyumari.css', 'kauyumari.js', 'deer-night.css', 'deer-night.js', 'face-compact.css', 'sky.css', 'whole.css', 'site.css', 'beacon.js', 'whole.js', 'tree.js', 'site.js'];
const stamp = {}, stale = [];
const link = text => text.replace(/assets\/(?:css|js|min)\/([\w-]+\.(?:css|js))\?v=\w+/g, (all, f) => stamp[f] ? `assets/min/${f}?v=${stamp[f]}` : all);
const put = (f, text) => { if (fs.existsSync(at(f)) && fs.readFileSync(at(f), 'utf8') === text) return; stale.push(f); if (!check) fs.writeFileSync(at(f), text); };
if (!check) fs.mkdirSync(at('assets/min'), { recursive: true });
for (const f of files) {
  const kind = path.extname(f).slice(1), text = link(esbuild(fs.readFileSync(at(`assets/${kind}/${f}`), 'utf8'), kind));
  stamp[f] = createHash('sha1').update(text).digest('hex').slice(0, 8);
  put('assets/min/' + f, text);
}
for (const p of fs.readdirSync(root).filter(f => f.endsWith('.html'))) put(p, link(fs.readFileSync(at(p), 'utf8')));
console.log(stale.length ? (check ? 'OUT OF DATE: ' : 'updated: ') + stale.join(', ') : 'all up to date');
process.exit(check && stale.length ? 1 : 0);
