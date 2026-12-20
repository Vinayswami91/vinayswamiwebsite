#!/usr/bin/env python3
"""sky_build.py · the one-flow sky behind every page (SPACE-2 landing, 3 Dec 2026).

His choice (3 Dec): "own paintings, one flow". ONE colour arc down the page that moves one way only
(night -> deep blue -> cloud gathers -> bright blue with first warmth -> teal and gold shore); his own
paintings are the texture along it; no painting is used twice on a page (LAWS.md, Law 9 of 3 Dec).

How it lands (robust by construction):
  * Plain HTML + CSS. No script is needed: the sky is a block in each page, laid out by the browser.
  * Pieces are placed in % of the page's own height, so it fits any width and any copy length.
    A size container query on the page's aspect picks how many pieces a page carries (short pages: fewer).
  * The first screen is held: the opening (Home: the hero, its own ground) fills 100lvh (100vh fallback)
    and the first hand-over starts below it. The hero fades into an exact copy of its own ground.
  * Pictures: AVIF with a JPEG fallback (no WebP since SITE-OPT-3, 13 Dec 2026: only a browser without AVIF picked it, and that one
    takes the JPEG), two sizes each (a page's own first-screen piece: the large size only, the one sky.css names), fetched at once at low priority (a 1-px blank for the other device); each piece sits on its own mean colour,
    so a slow connection shows the arc's colours, never a blank or a jump. Nothing changes layout.
  * The sky moves at 0.8 of the words only where the browser can do it in CSS (scroll-driven animation)
    and the visitor has not asked for less motion. Elsewhere it simply scrolls with the page.

Home on the PHONE has a painting of its own (HOME-MOBILE, 11 Dec 2026): see HOME_M below. Desktop Home and every other
page are as before.

Change the paintings or the order: edit FLOW below, then run (from the site folder):
    uv run --with pillow python3 -I tools/sky_build.py .
It rewrites assets/sky/*, assets/css/sky.css and the marked sky block in each page. Safe to re-run."""
import sys, os, re, json, random
from PIL import Image

SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
ART = os.path.join(SITE, 'assets/vinay-brand-assets')
OUT = os.path.join(SITE, 'assets/sky')
PAGES = ['index.html', 'about.html', 'alignment.html', 'approach.html', 'collaborate.html', 'connect.html',
         'group-interest.html', 'groupwork.html', 'offerings.html', 'start.html', 'training.html', 'privacy.html', '404.html']
OVER = 0.40          # share of a piece that hands over to the next (as in blend-flow.py)
GROUND = '#070D1A'   # the one page ground: canvas, footer, theme-color, Safari's bars (PHONE-BUGS, 11 Dec 2026)
BP = 768.98          # the site's own phone/desktop line (the hero switches picture here)

# (file, quarter turns) in arc order. Piece 0 is the opening's own picture (Home hero), shown as a CSS background.
FLOW = {
    'm': [('hero-home-mobile-v2.webp', 0),                 # night: the opening
          ('bg-light-secondary-mobile-q55.webp', 0),       # deep quiet blue
          ('bg-light-secondary-desktop.webp', 1),          # cloud gathers
          ('bg-light-primary-mobile-q55.webp', 0),         # blue and white cloud
          ('bg-light-primary-desktop.webp', 1),            # bright blue, first warmth
          ('bg-01-dark-primary-desktop.webp', 1),          # gold edge on dark
          ('bg-01-dark-primary-mobile-q55.webp', 0)],      # teal and gold shore: the end
    'd': [('hero-home-desktop-v3.webp', 0),
          ('bg-light-secondary-desktop.webp', 0),
          ('bg-light-secondary-mobile-q55.webp', 1),
          ('bg-light-primary-mobile-q55.webp', 1),
          ('bg-light-primary-desktop.webp', 0),
          ('bg-03-dark-secondary-desktop.webp', 0),
          ('bg-01-dark-primary-mobile-q55.webp', 1),
          ('bg-01-dark-primary-desktop.webp', 0)],
}
# ---- a sky of its own per page (PAGE-SKIES, 4 Dec 2026; his words: "a different flow and a universe for every different page
# based on naturally how long it is"; "the beginning doesn't have to be the same as home"). Home keeps FLOW above, untouched.
# Each list is the page's own colour path, written for the phone: (painting, turned on its side, flip: 1 mirrored, 2 upside down).
# The first entry is the page's own first screen. Desktop uses the same paintings with the turn swapped (a phone painting lies
# on its side there, a desktop one stands as painted). No painting is used twice on a page.
LSm, LSd = 'bg-light-secondary-mobile-q55.webp', 'bg-light-secondary-desktop.webp'
LPm, LPd = 'bg-light-primary-mobile-q55.webp', 'bg-light-primary-desktop.webp'
DPm, DPd = 'bg-01-dark-primary-mobile-q55.webp', 'bg-01-dark-primary-desktop.webp'
DSm, DSd = 'bg-03-dark-secondary-mobile-q55.webp', 'bg-03-dark-secondary-desktop.webp'
D2m, H1, H3 = 'bg-02-dark-secondary-mobile.webp', 'hero-home-desktop.webp', 'hero-home-desktop-v3.webp'
OWN = {
    'offerings':      [(LPd, 1, 0), (LPm, 0, 0), (DSd, 1, 0), (LSd, 1, 0), (H1, 1, 0), (D2m, 0, 0), (DPd, 1, 1), (DPm, 0, 0)],  # his key page, the fullest journey: from open sky down to warm ground
    'approach':       [(DSm, 0, 0), (DSd, 1, 1), (DPd, 1, 0), (LSd, 1, 0), (LPm, 0, 0), (LPd, 1, 0)],   # braced, then open: a closed vault widens into bright blue
    'training':       [(LSd, 1, 1), (DSd, 1, 0), (LSm, 0, 0), (D2m, 0, 0)],                             # sober and steady: quiet blue, thin gold rims
    'about':          [(DPm, 0, 2), (DPd, 1, 0), (D2m, 0, 0), (LPd, 1, 0)],                             # a dawn: warmth above, the turning point, the stag held in a gold rim, ends in light
    'groupwork':      [(H1, 1, 0), (D2m, 0, 0), (DPd, 1, 1), (DPm, 0, 0)],                              # in company: gold lights down to the shore
    'start':          [(LPm, 0, 0), (LPd, 1, 0), (DPm, 0, 0)],                                          # welcome: opens light, ends warm
    'alignment':      [(LSm, 0, 2), (LSd, 1, 0), (DSd, 1, 1)],                                          # clear: still blue, one soft cloud, a thin gold rim
    'collaborate':    [(DSd, 1, 0), (DPd, 1, 1), (DSm, 0, 1)],                                          # two edges meeting
    'group-interest': [(DSm, 0, 2), (H1, 1, 1)],                                                        # lands in the Group work lights
    'privacy':        [(H3, 1, 0), (DSm, 0, 1)],                                                        # plain
    'connect':        [(DPm, 0, 0), (DPd, 1, 0)],                                                       # one small warm thing
}
# Gold is spread evenly (his words, 4 Dec: "an even more even distribution of gold across all of the paintings ... just a smidge more"):
# no page goes more than one piece without a gold rim or a warm streak.
# Where a piece must sit under one part of a page, give its span as fractions of the page below the first screen.
# Story and Vision: the stag behind "My Vision" rests in the dark centre of one painting, framed by its gold rim (his words:
# "where the stag is in the background ... whatever background is there should look good with it").
AT = {'about': [(0, .42), (.24, .82), (.74, 1)]}
for p, v in OWN.items():
    assert len({f for f, _, _ in v}) == len(v), 'a painting is used twice: ' + p
    assert p not in AT or len(AT[p]) == len(v) - 1, 'spans do not match the pieces: ' + p
LAND = lambda f: Image.open(os.path.join(ART, f)).size[0] > Image.open(os.path.join(ART, f)).size[1]
own_turn = lambda k, f: (LAND(f) if k == 'm' else not LAND(f))
own_name = lambda k, f, flip: re.sub(r'(-q55)?\.webp$', '', f).replace('bg-', '').replace('-primary', 'p').replace('-secondary', 's').replace('-mobile', 'm').replace('-desktop', 'd') + ('-t' if own_turn(k, f) else '') + ('-f%d' % flip if flip else '')
def own_piece(k, f, turned, flip):
    """the picture for one piece at one breakpoint, and its file slug"""
    im = Image.open(os.path.join(ART, f)).convert('RGB')
    turn = own_turn(k, f)                                  # stand it the way this breakpoint needs
    if turn: im = im.rotate(90, expand=True)
    if flip == 1: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if flip == 2: im = im.transpose(Image.FLIP_TOP_BOTTOM)
    return im, own_name(k, f, flip)

SIZES = {'m': (720, 1080), 'd': (1280, 1920)}   # picture widths made per piece
NATURAL = {'m': 1920 / 1080, 'd': 1080 / 1920}  # piece height / width
SCREEN = {'m': 2.16, 'd': 0.62}                 # a typical screen's height / width, to count screens from the page's aspect

for k, v in FLOW.items():
    assert len({f for f, _ in v}) == len(v), 'a painting is used twice: ' + k

os.makedirs(OUT, exist_ok=True)

def mean_hex(im):
    r, g, b = im.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))
    return '#%02x%02x%02x' % (r, g, b)

colours = {}
for k, flow in FLOW.items():
    colours[k] = []
    for i, (f, turns) in enumerate(flow):
        im = Image.open(os.path.join(ART, f)).convert('RGB')
        if turns: im = im.rotate(90 * turns, expand=True)
        colours[k].append(mean_hex(im))
        if i == 0: continue            # the opening's own picture is used as it is (shared with the hero, one download)
        want = (1080, 1920) if k == 'm' else (1920, 1080)
        if im.size != want: im = im.resize(want, Image.LANCZOS)
        for w in SIZES[k]:
            h = round(w * want[1] / want[0]); s = im.resize((w, h), Image.LANCZOS) if w != want[0] else im
            base = os.path.join(OUT, '%s%d-%d' % (k, i, w))
            s.save(base + '.avif', quality=52, speed=4)
            s.save(base + '.jpg', quality=78, optimize=True, progressive=True)

own_col, own_slug = {}, {}
done = set()
# A page's first-screen piece is drawn by sky.css at the large size only; the small size is written only for a piece that some
# page uses lower down (its <picture> names both sizes). SITE-OPT-3: 36 small files nothing named were written on every run.
both_sizes = {(k, own_name(k, f, fl)) for flow in OWN.values() for k in ('m', 'd') for f, t, fl in flow[1:]}
for p, flow in OWN.items():
    for k in ('m', 'd'):
        own_col[p, k], own_slug[p, k] = [], []
        want = (1080, 1920) if k == 'm' else (1920, 1080)
        for f, t, fl in flow:
            im, slug = own_piece(k, f, t, fl)
            own_col[p, k].append(mean_hex(im)); own_slug[p, k].append(slug)
            if (k, slug) in done: continue
            done.add((k, slug))
            if im.size != want:      # cover, centred
                sc = max(want[0] / im.width, want[1] / im.height); im = im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)
                x, y = (im.width - want[0]) // 2, (im.height - want[1]) // 2; im = im.crop((x, y, x + want[0], y + want[1]))
            for w in (SIZES[k] if (k, slug) in both_sizes else SIZES[k][1:]):
                h = round(w * want[1] / want[0]); sm = im.resize((w, h), Image.LANCZOS) if w != want[0] else im
                base = os.path.join(OUT, 'o-%s-%s-%d' % (k, slug, w))
                sm.save(base + '.avif', quality=52, speed=4); sm.save(base + '.jpg', quality=78, optimize=True, progressive=True)

# the wandering hand-over: a soft edge that is not level (as blend-flow.py), one per join, stretched by the browser
def join_mask(seed, w=256, h=96, cells=2.5, fade=0.85):
    rnd = random.Random(seed)
    def row():
        pts = [rnd.random() for _ in range(int(cells * 4) + 2)]
        out = []
        for x in range(w):
            t = x / (w - 1) * (len(pts) - 1); a = int(t); f = t - a; f = f * f * (3 - 2 * f)
            out.append(pts[a] * (1 - f) + pts[min(a + 1, len(pts) - 1)] * f)
        return out
    n1, n2 = row(), row(); nz = [0.7 * a + 0.3 * b for a, b in zip(n1, n2)]
    lo, hi = min(nz), max(nz); nz = [(v - lo) / (hi - lo) for v in nz]
    im = Image.new('LA', (w, h))
    px = im.load()
    for y in range(h):
        t = y / (h - 1)
        for x in range(w):
            j = (t - (1 - fade) * nz[x]) / fade; j = min(1, max(0, j)); j = j * j * (3 - 2 * j)
            px[x, y] = (255, round(255 * j))
    return im
for s in range(1, 8): join_mask(s).save(os.path.join(OUT, 'join-%d.png' % s), optimize=True)

# ---- Home on the phone: ONE painting at its natural width (HOME-MOBILE, 11 Dec 2026; his yes on Jelly `home-mobile`: "own").
# Why: the flow above gives the phone six pieces for a page that needs about nine, so each is stretched and the browser cuts 30% off
# its sides, which is where his paintings keep their rims and gold ("too plain"; "textures must come in earlier").
# Here his paintings are joined once, each at its full width, into one tall painting; it keeps its own shape on every phone and
# drifts so that its end meets the page's end. Light grows ONE way (Law 9): the richest dark painting leads, then teal and gold
# shores, gold beads, blue cloud, bright cloud, and the brightest blue with its gold streak at the end.
# The first light shows inside the first screen once the opening is done; a soft clearing travels with each block of words
# in place of the page-wide veil. Phones that cannot drift the sky in CSS get a few lines of script (below); visitors who ask for
# less motion keep the flow above, untouched.
HOME_M = ['hero-home-desktop.webp', 'bg-01-dark-primary-mobile.webp', 'bg-02-dark-secondary-mobile.webp',
          'bg-light-secondary-desktop.webp', 'bg-light-primary-mobile.webp', 'bg-light-primary-desktop.webp']
HOME_JOIN = (420, 760)   # px (at 1080 wide) the first painting shares with the opening, and each later one with its neighbour
HOME_SKIP = 120          # the painting starts this far into its first join, so its first rim is near its top
HOME_TOP = 1.0           # where the painting begins, as a share of the first screen: the hero fills the whole first screen (Vinay, 11 Dec 2026)
HOME_TILE = 1440         # tile height at 1080 wide
HOME_POOL = 0.16          # strength of the light shade behind the words (was 0.56 with no veil: the gaps between sections lit up; SITE-SWEEP-B)
HOME_VEIL = 0.46          # one even veil over the whole painting (SITE-SWEEP-B, 13 Dec 2026)
HOME_GROUND = '#06131f'  # the hero's ground on the phone, as the opening check measures it (rgb 6, 19, 31)
assert FLOW['m'][0][0] not in HOME_M and len(set(HOME_M)) == len(HOME_M), 'a painting is used twice: Home phone'
def home_m_build():
    W = 1080
    def load(f):
        im = Image.open(os.path.join(ART, f)).convert('RGB')
        if im.width > im.height: im = im.rotate(90, expand=True)
        return im if im.width == W else im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    out = load(FLOW['m'][0][0]); y0 = out.height - HOME_JOIN[0] + HOME_SKIP
    for i, f in enumerate(HOME_M):
        a = load(f); ov = HOME_JOIN[0 if i == 0 else 1]; cut = out.height - ov
        mask = join_mask(700 + i, fade=0.8).getchannel('A').resize((W, ov), Image.BICUBIC)
        mix = Image.composite(a.crop((0, 0, W, ov)), out.crop((0, cut, W, out.height)), mask)
        new = Image.new('RGB', (W, cut + a.height)); new.paste(out.crop((0, 0, W, cut)), (0, 0)); new.paste(mix, (0, cut)); new.paste(a.crop((0, ov, W, a.height)), (0, out.height)); out = new
    body = out.crop((0, y0, W, out.height)); H = body.height; tiles = []
    for i in range(-(-H // HOME_TILE)):
        a, b = i * HOME_TILE, min(H, (i + 1) * HOME_TILE + 2)      # 2 px shared, so no hairline shows between tiles
        t = body.crop((0, a, W, b))
        for w in SIZES['m']:
            sm = t if w == W else t.resize((w, round(t.height * w / W)), Image.LANCZOS); base = os.path.join(OUT, 'hm%d-%d' % (i, w))
            sm.save(base + '.avif', quality=52, speed=4); sm.save(base + '.jpg', quality=78, optimize=True, progressive=True)
        tiles.append((100 * a / H, 100 * (b - a) / H, mean_hex(t)))
    return tiles, H / W
home_tiles, home_aspect = home_m_build()

# ---------- CSS ----------
css = ['/* sky.css · the one-flow sky (written by tools/sky_build.py; edit the script, not this file) */',
       ':root { --sky-scr: 100vh; --sky-f: clamp(140px, 24vh, 300px); }',
       '@supports (height: 100lvh) { :root { --sky-scr: 100lvh; --sky-f: clamp(140px, 24lvh, 300px); } }',
       'html.has-sky { background-color: %s; }' % GROUND,
       'html.has-sky body { position: relative; background: transparent; }',
       '.sky { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; container: sky / size; }',
       '.sky__in { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }',
       '.sky__in > * { position: absolute; left: 0; width: 100%; display: block; margin: 0; }',
       '.sky__in img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 50%; }',
       '.sky__p0 { top: 0; height: calc(var(--sky-scr) + var(--sky-f)); background-repeat: no-repeat; background-size: 100% 100%, cover; background-position: 0 0, 50% 50%; }',
       '.sky__veil { top: var(--sky-scr); height: calc(100% - var(--sky-scr)); -webkit-mask-image: linear-gradient(transparent, #000 var(--sky-f)); mask-image: linear-gradient(transparent, #000 var(--sky-f)); }',
       # the sections give their own ground to the sky; the Home hero keeps its own (the opening rule)
       'html.has-sky main :is(.bg-1, .bg-2, .bg-3, .bg-4):not(.home-hero) { background: none !important; box-shadow: none !important; }',
       'html.has-sky main :is(.bg-1, .bg-2, .bg-3, .bg-4):not(.home-hero)::before, html.has-sky main :is(.bg-1, .bg-2, .bg-3, .bg-4):not(.home-hero)::after { background-image: none !important; opacity: 0 !important; }',
       'html.has-sky .home-hero::after { background-image: none !important; opacity: 0 !important; }',
       # and site.js reads these to fetch each section's old painting: empty them so nothing unused is downloaded
       'html.has-sky main :is(.bg-1, .bg-2, .bg-3, .bg-4):not(.home-hero) { --img: none !important; --t-in: none !important; --t-out: none !important; --tile: none !important; }',
       'html.has-sky .home-hero { --t-out: none !important; }',
       # the opening fills the whole first screen; its last stretch (below the fold) melts into a copy of its own ground
       'html.has-sky .home-hero { --band: var(--sky-f); min-height: calc(100vh + var(--sky-f)); min-height: calc(var(--sky-scr) + var(--sky-f));',
       '  -webkit-mask-image: linear-gradient(#000 calc(100% - var(--sky-f)), transparent); mask-image: linear-gradient(#000 calc(100% - var(--sky-f)), transparent); }',
       '@supports (height: 100svh) { html.has-sky .home-hero { padding-bottom: calc(clamp(4rem, 12vw, 6rem) + var(--sky-f) + 100lvh - 100svh); } }',
       ]

def block(k, media):
    flow = FLOW[k]; N = len(flow); R = N - 1      # R pieces after the opening
    c = colours[k]; out = []
    veil = ('linear-gradient(90deg, rgba(8,16,32,.34), rgba(8,16,32,.58) 24%, rgba(8,16,32,.58) 76%, rgba(8,16,32,.34))' if k == 'm'
            else 'linear-gradient(90deg, rgba(10,16,32,.06), rgba(10,16,32,.50) calc(50% - 620px), rgba(10,16,32,.50) calc(50% + 620px), rgba(10,16,32,.06))')
    # piece 0 = the hero's own ground (picture + its veil), so the hero melts into itself; the page veil begins below the first screen
    hero_veil = 'linear-gradient(rgba(10,16,32,.64), rgba(10,16,32,.64))' if k == 'm' else veil   # the hero's own veil (site.css)
    out.append('.sky .%s { display: none; }' % ('d' if k == 'm' else 'm'))
    out.append('.sky__p0 { background-color: %s; background-image: %s, url("../vinay-brand-assets/%s"); }' % (c[0], hero_veil, flow[0][0]))
    out.append('.sky__veil { background: %s; }' % veil)
    out.append('.sky__in { background: linear-gradient(%s); }' % ', '.join(c))
    for i in range(1, N):
        out.append('.sky .%s%d { background-color: %s; -webkit-mask-image: url("../sky/join-%d.png"), linear-gradient(#000, #000); mask-image: url("../sky/join-%d.png"), linear-gradient(#000, #000);'
                   ' -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: 0 0, 0 100%%; mask-position: 0 0, 0 100%%; }' % (k, i, c[i], i, i))
    # layouts for n = 2..R pieces after the opening; fewer on short pages
    def layout(n):
        idx = [round(1 + j * (R - 1) / (n - 1)) for j in range(n)]
        rules = ['.sky .%s { --sky-ph: calc((100%% - var(--sky-scr)) / %.4f); }' % (k, 1 + (n - 1) * (1 - OVER))]
        shown = set(idx)
        for i in range(1, N):
            if i not in shown: rules.append('.sky .%s%d { display: none; }' % (k, i)); continue
            j = idx.index(i)
            # mask sizes are in the piece's own box (100% = this piece), never the page's
            zone = 'var(--sky-f)' if j == 0 else '%d%%' % round(OVER * 100)
            rest = 'calc(100%% - %s)' % zone
            # the first piece fades in right below the fold, over the same stretch as the hero's own fade
            rules.append('.sky .%s%d { display: block; top: calc(var(--sky-scr) + var(--sky-ph) * %.4f); height: var(--sky-ph);'
                         ' -webkit-mask-size: 100%% %s, 100%% %s; mask-size: 100%% %s, 100%% %s; }'
                         % (k, i, j * (1 - OVER), zone, rest, zone, rest))
        return rules
    out += layout(R)                               # default: the whole arc (also where size queries are not known)
    # how many pieces fit: a piece wants about its own natural height; count screens from the page's aspect (width / height)
    for n in range(R - 1, 1, -1):   # tall to short: the shortest matching page's rule comes last and wins
        # n pieces while the page below the first screen is shorter than n + 0.5 pieces at about their natural height
        rest = NATURAL[k] * (1 + (n + 0.5 - 1) * (1 - OVER)) * 1.15
        ar = 1 / (rest + SCREEN[k])
        out.append('@container sky (min-aspect-ratio: %d / 10000) {' % round(ar * 10000))
        out += ['  ' + r for r in layout(n)]
        out.append('}')
    return ['@media %s {' % media] + ['  ' + r for r in out] + ['}']

css += block('m', '(max-width: %spx)' % BP)
css += block('d', '(min-width: 769px)')
# ---- pages with a sky of their own: generic by count (n pieces after the opening), plus each page's own opening and colours
VEIL = {'m': 'linear-gradient(90deg, rgba(8,16,32,.34), rgba(8,16,32,.58) 24%, rgba(8,16,32,.58) 76%, rgba(8,16,32,.34))',
        'd': 'linear-gradient(90deg, rgba(10,16,32,.06), rgba(10,16,32,.50) calc(50% - 620px), rgba(10,16,32,.50) calc(50% + 620px), rgba(10,16,32,.06))'}
css += ['/* a sky of its own per page */',
        '.sky--own .sky__veil { top: 0; height: 100%; -webkit-mask-image: none; mask-image: none; }',    # the page's own veil from the very top: the opening is part of the painting
        '.sky--own .sky__p0 { background-size: cover; background-position: 50% 50%; }',
        '.sky--own picture { display: block; height: var(--sky-ph); -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: 0 0, 0 100%; mask-position: 0 0, 0 100%; }',
        # sweep, 5 Dec: a soft dark pool behind the first words (label and heading sat on bright cloud at tablet width), and a deeper backing for the side list on wide screens
        '.sky--own::after { content: ""; position: absolute; left: 0; top: 0; width: 100%; height: 460px; pointer-events: none; background: radial-gradient(ellipse 58% 50% at 30% 46%, rgba(6,14,26,.7), rgba(6,14,26,.46) 50%, rgba(6,14,26,0)); }',
        '@media (min-width: 1100px) { html.has-sky .subnav { background: rgba(8,16,32,.5); } }']
for j in range(7):
    zone = 'var(--sky-f)' if j == 0 else '%d%%' % round(OVER * 100)
    css.append('.sky--own .s%d { top: calc(var(--sky-scr) + var(--sky-ph) * %.4f); -webkit-mask-image: url("../sky/join-%d.png"), linear-gradient(#000, #000); mask-image: url("../sky/join-%d.png"), linear-gradient(#000, #000);'
               ' -webkit-mask-size: 100%% %s, 100%% calc(100%% - %s); mask-size: 100%% %s, 100%% calc(100%% - %s); }' % (j + 1, j * (1 - OVER), j + 1, j + 1, zone, zone, zone, zone))
for n in range(1, 8):
    css.append('.sky.sky--n%d picture { --sky-ph: calc((100%% - var(--sky-scr)) / %.4f); }' % (n, 1 + (n - 1) * (1 - OVER)))
for k, media in (('m', '(max-width: %spx)' % BP), ('d', '(min-width: 769px)')):
    css.append('@media %s {' % media)
    css.append('  .sky--own .%s { display: none; }' % ('d' if k == 'm' else 'm'))
    css.append('  .sky--own .sky__veil { background: %s; }' % VEIL[k])
    for p in OWN:
        c, sl = own_col[p, k], own_slug[p, k]; w = SIZES[k][1]; b = '../sky/o-%s-%s-%d' % (k, sl[0], w)
        css.append('  .sky--%s .sky__in { background: linear-gradient(%s); }' % (p, ', '.join(c)))
        css.append('  .sky--%s .sky__p0 { background-color: %s; background-image: url("%s.jpg"); background-image: image-set(url("%s.avif") type("image/avif"), url("%s.jpg") type("image/jpeg")); }' % (p, c[0], b, b, b))
        for q, (a0, a1) in enumerate(AT.get(p, [])):
            css.append('  .sky.sky--%s .s%d { top: calc(var(--sky-scr) + (100%% - var(--sky-scr)) * %.4f); height: calc((100%% - var(--sky-scr)) * %.4f); }' % (p, q + 1, a0, a1 - a0))
    css.append('}')
# ---- Home on the phone: the one painting (HOME_M above)
def home_rules(sel, drift):
    # SITE-SWEEP-B (13 Dec 2026). Two of his phone bugs had one root each:
    # 1. Glitch: the whole sky (opening + painting, ~3,600 px tall) drifted as ONE moving layer. iPhone Safari draws a layer that
    #    tall in tiles and drops or delays some on a quick scroll: hard straight edges and flat dark patches flash in the painting.
    #    Now each piece of the painting (one tile, about half a screen tall) drifts on its own, by the same amount: small layers
    #    iOS keeps fully drawn. The picture and the motion are unchanged.
    # 2. Bright bands: the painting had no page-wide dimming here, only a dark clearing behind each block of words, so the gaps
    #    between sections lit up ("a small section that is fully bright"). Now one even veil dims the whole painting, and the
    #    clearing behind words is a light touch with soft, wide edges, so the light stays the same as you scroll.
    band = 'linear-gradient(#000 calc(100% - var(--sky-f)), transparent)'
    pool = ('linear-gradient(transparent, #000 140px, #000 calc(100% - 140px), transparent), '
            'linear-gradient(90deg, rgba(0,0,0,.35), #000 30px, #000 calc(100% - 30px), rgba(0,0,0,.35))')
    wrap = '%s main > .section > :is(.wrap, .wrap--narrow)' % sel
    fade = 'linear-gradient(transparent, #000 70vh)'   # the painting comes in slowly below the first screen (his notes, 11 Dec)
    hmh = 'calc(100cqw * var(--hm-a))'
    rules = [
        '%s { --hm-top: %s; --hm-a: %.4f; --hm-pool: %s; --hm-veil: %s; }' % (sel, HOME_TOP, home_aspect, HOME_POOL, HOME_VEIL),
        '%s .sky picture.m { display: none; }' % sel,
        '%s .sky__in { height: 100%%; background: %s; }' % (sel, HOME_GROUND),
        # the drifting pieces: the opening's copy and each tile of the painting, each its own small layer
        '%s :is(.sky__p0, .sky__hm > picture) { %s }' % (sel, drift),
        '%s .sky__hm { display: block; top: calc(var(--sky-scr) * var(--hm-top)); height: %s; transition: opacity 2600ms ease 300ms; }' % (sel, hmh),
        # the slow fade-in of the painting, now drawn on the first two tiles (it spans 70vh from the painting's top)
        '%s .sky__hm > :is(.hm0, .hm1) { -webkit-mask-image: %s; mask-image: %s; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;'
        ' -webkit-mask-size: 100%% %s; mask-size: 100%% %s; }' % (sel, fade, fade, hmh, hmh),
        '%s .sky__hm > .hm1 { -webkit-mask-position: 0 calc(-1 * %s * %.6f); mask-position: 0 calc(-1 * %s * %.6f); }' % (sel, hmh, home_tiles[1][0] / 100 if len(home_tiles) > 1 else 0, hmh, home_tiles[1][0] / 100 if len(home_tiles) > 1 else 0),
        '%s.bc.bc-op:not(.bc-opened):not(.bc-away) .sky__hm { opacity: 0; }' % sel,
        '%s .sky__p0 { -webkit-mask-image: %s; mask-image: %s; }' % (sel, band, band),
        # one even veil over the painting, drawn INSIDE each tile (part 2, 13 Dec 2026). As a separate still layer it could lag a moving
        # tile on a quick scroll: one frame showed the painting at full brightness with a hard edge. Inside the tile they move and draw
        # as one; the tile's own fallback colour is dimmed the same way. The fade-in mask on the first two tiles covers it too.
        '%s .sky__veil { display: none; }' % sel,
        '%s .sky__hm > picture::after { content: ""; position: absolute; inset: 0; background: rgba(5, 12, 27, var(--hm-veil)); }' % sel,
        # a light shade behind each block of words, with wide soft edges
        '%s { position: relative; }' % wrap,
        '%s::before { content: ""; position: absolute; left: -16px; right: -16px; top: -140px; bottom: -140px; z-index: -1; pointer-events: none;'
        ' background: rgba(5, 12, 27, var(--hm-pool)); -webkit-mask-image: %s; mask-image: %s; -webkit-mask-composite: source-in; mask-composite: intersect; }' % (wrap, pool, pool),
    ]
    return rules
css += ['/* Home on the phone: one painting at its natural width (HOME_M in tools/sky_build.py) */',
        '.sky__hm { display: none; }',
        '.sky__hm picture { position: absolute; left: 0; width: 100%; display: block; }']
css += ['.sky__hm .hm%d { top: %.4f%%; height: %.4f%%; }' % (i, a, h) for i, (a, h, c) in enumerate(home_tiles)]
css += ['@keyframes sky-hm-drift { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, calc(100cqh - var(--sky-scr) * var(--hm-top) - 100cqw * var(--hm-a)), 0); } }',
        '@supports (animation-timeline: scroll()) {',
        '  @media (max-width: %spx) and (prefers-reduced-motion: no-preference) {' % BP]
css += ['    ' + r for r in home_rules('html.sky-home', 'animation: sky-hm-drift linear both; animation-timeline: scroll(root block);')]
css += ['  }', '}',
        # phones that cannot drift the sky in CSS: the few lines of script in the Home sky block set .sky-js and move it
        '@media (max-width: %spx) {' % BP]
css += ['  ' + r for r in home_rules('html.sky-home.sky-js', 'animation: none; transform: translate3d(0, var(--hm-y, 0px), 0);')]
css += ['}']
# the sky moves at 0.8 of the words: CSS only, where supported, and never for people who ask for less motion
css += ['@supports (animation-timeline: scroll()) {',
        # desktop only (SITE-SWEEP-B, 13 Dec 2026): on a phone this moved the whole page-tall sky as one layer, which iPhone Safari
        # draws in tiles and drops on a quick scroll (the glitch). Phone pieces are placed in % of the page, so they fill it standing still.
        '  @media (min-width: 769px) and (prefers-reduced-motion: no-preference) {',
        '    .sky__in { height: calc(80% + 20vh); animation: sky-drift linear both; animation-timeline: scroll(root block); }',
        '    @keyframes sky-drift { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, calc(25% - 25vh), 0); } }',
        '  }',
        '}',
        '/* Home: the sky holds still while the first screen leaves (the hero carries its own copy of the same picture, so the two move as one piece), then eases into the same drift and ends where it always did (Vinay, 20 Dec 2026) */',
        '@supports (animation-timeline: scroll()) {',
        '  @media (min-width: 769px) and (prefers-reduced-motion: no-preference) {',
        '    html.sky-home .sky__in { animation-name: sky-drift-held; animation-range-start: var(--sky-scr); }',
        '    @keyframes sky-drift-held { 0% { transform: translate3d(0, 0, 0); animation-timing-function: cubic-bezier(.33, 0, .67, .33); } 15% { transform: translate3d(0, calc((25% - 25vh) * .0811), 0); animation-timing-function: linear; } 100% { transform: translate3d(0, calc(25% - 25vh), 0); } }',
        '  }',
        '  @media (max-width: %spx) and (prefers-reduced-motion: no-preference) {' % BP,
        '    html.sky-home :is(.sky__p0, .sky__hm > picture) { animation-name: sky-hm-drift-held; animation-range-start: var(--sky-scr); }',
        '    @keyframes sky-hm-drift-held { 0% { transform: translate3d(0, 0, 0); animation-timing-function: cubic-bezier(.33, 0, .67, .33); } 15% { transform: translate3d(0, calc((100cqh - var(--sky-scr) * var(--hm-top) - 100cqw * var(--hm-a)) * .0811), 0); animation-timing-function: linear; } 100% { transform: translate3d(0, calc(100cqh - var(--sky-scr) * var(--hm-top) - 100cqw * var(--hm-a)), 0); } }',
        '  }',
        '}',
        '@media print { .sky { display: none; } }']
open(os.path.join(SITE, 'assets/css/sky.css'), 'w').write('\n'.join(css) + '\n')

# ---------- markup ----------
BLANK_SRC = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
BLANK = {'m': '<source media="(min-width: 769px)" srcset="%s">' % BLANK_SRC, 'd': '<source media="(max-width: 768.98px)" srcset="%s">' % BLANK_SRC}
EAGER = 'fetchpriority="low" decoding="async"'
def pic(k, i, lazy=False):
    a, b = SIZES[k]; src = lambda ext: 'assets/sky/%s%d-%d.%s %dw, assets/sky/%s%d-%d.%s %dw' % (k, i, a, ext, a, k, i, b, ext, b)
    sizes = '(max-width: 768.98px) 150vw, 120vw'
    if lazy:   # Home's m pieces are never shown (the phone has its own painting): lazy + hidden = never fetched
        return ('<picture class="%s %s%d"><source type="image/avif" srcset="%s" sizes="%s">'
                '<img src="assets/sky/%s%d-%d.jpg" srcset="%s" sizes="%s" alt="" loading="lazy" decoding="async"></picture>'
                % (k, k, i, src('avif'), sizes, k, i, a, src('jpg'), sizes))
    return ('<picture class="%s %s%d">%s<source type="image/avif" srcset="%s" sizes="%s">'
            '<img src="assets/sky/%s%d-%d.jpg" srcset="%s" sizes="%s" alt="" %s></picture>'
            % (k, k, i, BLANK[k], src('avif'), sizes, k, i, a, src('jpg'), sizes, EAGER))
parts = ['<div class="sky__p0"></div>'] + [pic(k, i) for k in ('m', 'd') for i in range(1, len(FLOW[k]))] + ['<div class="sky__veil"></div>']
def sky_block(parts):
    return ('<!-- sky:start (tools/sky_build.py) --><div class="sky" aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;z-index:-1;pointer-events:none">'
            '<div class="sky__in">' + ''.join(parts) + '</div></div><!-- sky:end -->')
home_parts = ['<div class="sky__p0"></div>'] + [pic(k, i, lazy=(k == 'm')) for k in ('m', 'd') for i in range(1, len(FLOW[k]))] + ['<div class="sky__veil"></div>']
BLOCK = ('<!-- sky:start (tools/sky_build.py) --><div class="sky" aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;z-index:-1;pointer-events:none">'
         '<div class="sky__in">' + ''.join(parts) + '</div></div><!-- sky:end -->')
# SITE-SWEEP-B part 2: the Home phone painting's six tiles are fetched at normal priority (they are small, ~40 KB each), so they
# are in hand before a quick scroll reaches them. ('sync' decoding was tried: it stalled the page on a quick scroll.)
HM_LOAD = 'decoding="async"'
HD_1620 = (0, 1, 2, 5)
def hm_pic(i, col):
    # Phone sky, sharper (Vinay, 20 Dec 2026): the 1080 and 1620 files in assets/hd/ are saved again from the originals
    # (rounds/site-evolution-2026-12-19/aesthetic-1/hd); hm3 and hm4 stay at 1080. This script does not make them.
    a, b = SIZES['m']; src = lambda ext: 'assets/sky/hm%d-%d.%s %dw, assets/hd/hd-hm%d-%d.%s %dw' % (i, a, ext, a, i, b, ext, b) + (', assets/hd/hd-hm%d-1620.%s 1620w' % (i, ext) if i in HD_1620 else '')
    return ('<picture class="hm hm%d" style="background-color:%s">%s<source type="image/avif" srcset="%s" sizes="100vw">'
            '<img src="assets/sky/hm%d-%d.jpg" srcset="%s" sizes="100vw" alt="" %s></picture>' % (i, col, BLANK['m'], src('avif'), i, a, src('jpg'), HM_LOAD))
# phones without scroll-driven animation (Safari before 26): the same drift, set by hand (held through the first screen, as in the CSS). Never for visitors who ask for less motion.
HOME_JS = ("<script>(function(){var h=document.documentElement,w=window;try{if((w.CSS&&CSS.supports&&CSS.supports('animation-timeline: scroll()'))||!w.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches)return;"
           "var s=document.querySelector('.sky'),e=s&&s.querySelector('.sky__in'),m=matchMedia('(max-width: %spx)');if(!e)return;h.classList.add('sky-js');"
           "var hm=s.querySelector('.sky__hm'),q=0,f=function(){q=0;if(!m.matches){s.style.removeProperty('--hm-y');return;}var v=w.innerHeight,d=h.scrollHeight-v,t=d>v?Math.min(1,Math.max(0,(w.pageYOffset-v)/(d-v))):0;t=t<.15?t*t*3.6044:Math.min(1,.0811+(t-.15)*1.08106);"
           "s.style.setProperty('--hm-y',((s.offsetHeight-hm.offsetTop-hm.offsetHeight)*t).toFixed(1)+'px');},g=function(){if(!q)q=requestAnimationFrame(f);};"
           "w.addEventListener('scroll',g,{passive:true});w.addEventListener('resize',g);w.addEventListener('load',g);f();}catch(x){}})();</script>" % BP)
HOME_BLOCK = sky_block(home_parts).replace('<div class="sky__veil"></div>', '<div class="sky__hm">' + ''.join(hm_pic(i, c) for i, (a, h, c) in enumerate(home_tiles)) + '</div><div class="sky__veil"></div>').replace('<!-- sky:end -->', HOME_JS + '<!-- sky:end -->')
assert 'sky__hm' in HOME_BLOCK and 'sky-js' in HOME_BLOCK
LINK = '<link rel="stylesheet" href="assets/css/sky.css?v=%s">'
def own_block(p):
    out = ['<div class="sky__p0"></div>']
    for k in ('m', 'd'):
        a_, b_ = SIZES[k]; sizes = '(max-width: 768.98px) 150vw, 120vw'
        for j, sl in enumerate(own_slug[p, k][1:]):
            src = lambda ext: 'assets/sky/o-%s-%s-%d.%s %dw, assets/sky/o-%s-%s-%d.%s %dw' % (k, sl, a_, ext, a_, k, sl, b_, ext, b_)
            out.append('<picture class="%s s%d" style="background-color:%s">%s<source type="image/avif" srcset="%s" sizes="%s">'
                       '<img src="assets/sky/o-%s-%s-%d.jpg" srcset="%s" sizes="%s" alt="" %s></picture>'
                       % (k, j + 1, own_col[p, k][j + 1], BLANK[k], src('avif'), sizes, k, sl, a_, src('jpg'), sizes, EAGER))
    out.append('<div class="sky__veil"></div>')
    return ('<!-- sky:start (tools/sky_build.py) --><div class="sky sky--own sky--%s sky--n%d" aria-hidden="true" style="position:absolute;left:0;top:0;width:100%%;height:100%%;overflow:hidden;z-index:-1;pointer-events:none">'
            '<div class="sky__in">' % (p, len(OWN[p]) - 1) + ''.join(out) + '</div></div><!-- sky:end -->')
import hashlib
ver = hashlib.sha1(open(os.path.join(SITE, 'assets/css/sky.css'), 'rb').read()).hexdigest()[:8]
for p in PAGES:
    fp = os.path.join(SITE, p)
    if not os.path.exists(fp): continue
    s = open(fp).read()
    if not re.search(r'<link rel="stylesheet" href="assets/css/site\.css', s): print('skipped (no site.css link):', p); continue
    s = re.sub(r'\n?<!-- sky:start.*?<!-- sky:end -->', '', s, flags=re.S)
    # the first screen is now the opening's own picture (sky piece 0): preload that, not the old first-section painting
    s = re.sub(r'(<link rel="preload" as="image" href="assets/vinay-brand-assets/)bg-01-dark-primary-(desktop|mobile)(?:-tile)?(?:-q55)?\.webp"',
               lambda m: m.group(1) + ((FLOW['d'] if m.group(2) == 'desktop' else FLOW['m'])[0][0] + '"'), s)
    s = re.sub(r'<link rel="stylesheet" href="assets/css/sky\.css[^"]*">\n?', '', s)
    s = re.sub(r'(<link rel="stylesheet" href="assets/css/site\.css[^"]*">)', lambda m: m.group(1) + '\n' + LINK % ver, s, count=1)
    s = re.sub(r'<html([^>]*)>', lambda m: m.group(0) if 'has-sky' in m.group(0) else (
        re.sub(r'class="', 'class="has-sky ', m.group(0), count=1) if 'class="' in m.group(0) else '<html class="has-sky"' + m.group(1) + '>'), s, count=1)
    name = p[:-5]
    s = re.sub(r'(<html[^>]*class="[^"]*?)\s*\bsky-[a-z-]+', r'\1', s, count=1)
    if name in OWN:
        s = re.sub(r'<html([^>]*)class="', lambda m: '<html' + m.group(1) + 'class="sky-%s ' % name, s, count=1)
        # the first screen is this page's own opening: preload that picture, not Home's
        # SITE-OPT-1 (13 Dec): the page draws this picture as AVIF (sky.css image-set), so the AVIF is what is asked for early; the WebP asked for here before was fetched and never shown
        s = re.sub(r'(<link rel="preload" as="image" (?:type="image/avif" )?href=")assets/[^"]+(" media="\(min-width: 769px\)")', lambda m: '<link rel="preload" as="image" type="image/avif" href="' + 'assets/sky/o-d-%s-%d.avif' % (own_slug[name, 'd'][0], SIZES['d'][1]) + m.group(2), s)
        s = re.sub(r'(<link rel="preload" as="image" (?:type="image/avif" )?href=")assets/[^"]+(" media="\(max-width: 768.98px\)")', lambda m: '<link rel="preload" as="image" type="image/avif" href="' + 'assets/sky/o-m-%s-%d.avif' % (own_slug[name, 'm'][0], SIZES['m'][1]) + m.group(2), s)
    if name == 'index': s = re.sub(r'<html([^>]*)class="', lambda m: '<html' + m.group(1) + 'class="sky-home ', s, count=1)
    s = re.sub(r'<html([^>]*)class="([^"]*)"', lambda m: '<html%sclass="%s"' % (m.group(1), ' '.join(m.group(2).split())), s, count=1)   # one space between classes, however often this runs
    s = re.sub(r'(<body[^>]*>)', lambda m: m.group(1) + '\n' + (own_block(name) if name in OWN else HOME_BLOCK if name == 'index' else BLOCK), s, count=1)
    assert 'sky:start' in s and 'sky.css' in s, p
    open(fp, 'w').write(s)
print('sky built:', {k: len(v) for k, v in FLOW.items()}, 'home phone tiles', len(home_tiles), 'aspect %.4f' % home_aspect, 'own pages', len(OWN), 'colours', json.dumps(colours), 'css v', ver)
