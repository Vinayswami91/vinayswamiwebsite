#!/usr/bin/env python3
"""One source for FACE and the Shadow Work wording (Vinay, 11 Dec 2026: a change in one place lands everywhere).

Usage (from the site root):
    python3 tools/shared.py          check: every marked spot matches shared/content.json, "we" tone holds
    python3 tools/shared.py --fix    rewrite every marked spot (the section tag itself, with its background number, lives in the page: sections.py owns it) from shared/content.json

Edit shared/content.json, run --fix. Spots are marked in the pages:
    <!--shared:NAME--> ... <!--/shared:NAME-->
Names: face-full (approach.html), face-section (index.html), shadow-panel (offerings.html),
       shadow-tagline (index.html, offerings.html), llms-shadow (llms.txt: the line starting "Shadow Work (honesty with", no marker).
Nothing outside a marker is touched. Fails if the Shadow Work wording says "you"."""
import json, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
C = json.loads((ROOT / 'shared/content.json').read_text(encoding='utf-8'))
F, S = C['face'], C['shadow_work']

def face_full():
    btn = ''.join(f'<button type="button" class="face__btn face__btn--{s["c"]}" id="face-btn-{s["k"]}" aria-expanded="false" aria-controls="face-{s["k"]}"><span aria-hidden="true">{s["w"][0]}</span><span class="visually-hidden">{s["w"]}</span><span class="face__tip" aria-hidden="true">{s["w"]}</span></button>\n            ' for s in F).rstrip()
    pan = ''.join(f'''            <div class="face__panel" id="face-{s["k"]}">
              <h3>{s["h3"]}</h3>
              <p>{s["long"]}</p>
              <p class="face__line insight insight--sm">{s["line"]}</p>
            </div>
''' for s in F)
    return f'''      <div class="face" data-face>
        <p class="face__hint" hidden>Choose a letter to explore</p>
        <div class="face__layout">
          <div class="face__rail" role="group" aria-label="The four steps of FACE" hidden>
            {btn}
          </div>
          <div class="face__panels">
{pan}          </div>
        </div>
      </div>'''

def face_section():
    X = C["face_section"]
    btn = ''.join(f'<button type="button" class="face__btn face__btn--{s["c"]}" id="face-btn-{s["k"]}" aria-expanded="false" aria-controls="face-{s["k"]}"><span aria-hidden="true">{s["w"][0]}</span><span class="visually-hidden">{s["w"]}</span><span class="face__tip" aria-hidden="true">{s["w"]}</span></button>' for s in F)
    pan = '\n'.join(f'<div class="face__panel" id="face-{s["k"]}"><h3>{s["h3"]}</h3><p>{s["short"]}</p></div>' for s in F)
    return f'''  <div data-reveal class="wrap stack stack--lg">
    <h2 id="face-title" class="marker">{X["title"]}</h2>
    <p class="statement">{X["statement"]}</p>
    <p class="lede lede--wide">{X["lede"]}</p>
    <div class="face face--compact" data-face><p class="face__hint" hidden>Choose a letter</p><div class="face__layout">
    <div class="face__rail" role="group" aria-label="The four steps of FACE" hidden>{btn}</div>
    <div class="face__panels">
{pan}
    </div></div></div>
    <nav class="quiet-links" aria-label="FACE">
      <a class="text-cta" href="approach.html#face">{X["link"]} <span aria-hidden="true">&rarr;</span></a>
    </nav>
  </div>'''

def shadow_panel():
    return f'''        <p class="pathway__lead">{S["lead"]}</p>
        <p class="pathway__body">{S["body"]}</p>'''

def shadow_tagline():
    return S["tagline"]

def llms():
    return f'Shadow Work ({S["llms"]})'

SPOTS = [('face-full', 'approach.html', face_full), ('face-section', 'index.html', face_section),
         ('shadow-panel', 'offerings.html', shadow_panel), ('shadow-tagline', 'index.html', shadow_tagline),
         ('shadow-tagline', 'offerings.html', shadow_tagline), ('llms-shadow', 'llms.txt', llms)]

WAITING = set()

def run(fix):
    bad = []
    for name, page, fn in SPOTS:
        p = ROOT / page; t = p.read_text(encoding='utf-8')
        if page == 'llms.txt':
            rx = re.compile(r'Shadow Work \(honesty with [^)]*\)')
            if not rx.search(t): bad.append(f'{page}: shadow line not found'); continue
            new = rx.sub(lambda m: fn(), t, 1)
        else:
            rx = re.compile(r'(<!--shared:%s-->\n?)(.*?)(\n?<!--/shared:%s-->)' % (name, name), re.S)
            if not rx.search(t):
                if name not in WAITING: bad.append(f'{page}: no marker {name}')
                continue
            new = rx.sub(lambda m: m.group(1) + fn() + m.group(3), t, 1)
        if new != t:
            if fix: p.write_text(new, encoding='utf-8'); print('rewrote', name, 'in', page)
            else: bad.append(f'{page}: {name} differs from shared/content.json')
    for k, v in S.items():
        if re.search(r"\byou(r|rs|rself)?\b", re.sub(r'<[^>]+>', '', v), re.I): bad.append(f'shadow_work.{k} says "you": keep the we tone')
    return bad

if __name__ == '__main__':
    bad = run('--fix' in sys.argv)
    for b in bad: print('!', b)
    if not bad: print('Shared wording matches everywhere.')
    sys.exit(1 if bad else 0)
