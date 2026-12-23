#!/usr/bin/env python3
"""Keep the section menus in step with the pages.

    python3 tools/sections.py          check every page, change nothing
    python3 tools/sections.py --fix    rebuild the section menus

A page with a section menu (.subnav) lists every element inside <main> that
carries data-nav="Label", in page order. Optional data-nav-class adds a class
to that menu item. Every top-level section also needs one background class,
bg-1 to bg-4 (or a <div class="field bg-N"> around it): it sets the section's
spacing and text accents. The sky draws the background itself.
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def attr(attrs, name):
    m = re.search(r'\b%s="([^"]*)"' % name, attrs)
    return m.group(1) if m else None

def process(path, fix):
    s = open(path, encoding='utf-8').read()
    mm = re.search(r'<main\b[^>]*>', s)
    if not mm: return []
    main = s[mm.end():s.index('</main>')]
    notes, in_field = [], False
    for tag, attrs in re.findall(r'^<(section|div)\b([^>]*)>', main, re.M):
        cls = (attr(attrs, 'class') or '').split()
        has_bg = any(re.fullmatch(r'bg-[1-4]', c) for c in cls)
        if tag == 'div' and 'field' in cls: in_field = True
        elif tag == 'section' and has_bg: in_field = False
        elif tag == 'section' and not in_field:
            notes.append('section without bg-1 to bg-4 (id=%s)' % (attr(attrs, 'id') or '-'))
    nav = re.search(r'(<nav class="subnav"[^>]*>\s*<ul>\n)(.*?)(\s*</ul>)', s, re.S)
    if not nav: return notes
    lines = []
    for at in re.findall(r'<[a-z]+\b([^>]*\bdata-nav="[^"]*"[^>]*)>', main):
        i, label, c = attr(at, 'id'), attr(at, 'data-nav'), attr(at, 'data-nav-class')
        if not i: notes.append('data-nav without an id: %s' % label); continue
        lines.append('    <li%s><a data-section="%s" href="#%s">%s</a></li>' % (' class="%s"' % c if c else '', i, i, label))
    body = '\n'.join(lines)
    if nav.group(2) != body:
        notes.append('section menu differs from the data-nav labels' + (' (fixed)' if fix else ''))
        if fix: open(path, 'w', encoding='utf-8').write(s[:nav.start(2)] + body + s[nav.end(2):])
    return notes

def main():
    fix, bad = '--fix' in sys.argv, 0
    for path in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        for n in process(path, fix):
            bad += 1; print('%s: %s' % (os.path.basename(path), n))
    print('%d note(s) above.' % bad if bad else 'All section menus match their pages.')
    return 1 if bad and not fix else 0

if __name__ == '__main__':
    sys.exit(main())
