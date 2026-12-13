# vinayswaminathan.com — v3 (elevated build)

Static site. No framework, no bundler, no npm, no database.

- **Live host: Hostinger (LiteSpeed).** It publishes the whole of branch `main`
  of this repo into the web root about 20 seconds after a push, so every
  tracked file is public at `vinayswaminathan.com/<path>`.
- **GitHub Pages** was switched off for this repo on 13 Dec 2026 (the domain
  points at Hostinger, so it served nobody). `CNAME` and `.nojekyll` are left
  as they are.
- **Moved out, 13 Dec 2026:** 43 unused files (leftover sky pictures, old
  brand-asset art, icon originals) no longer sit in this repo. Where each one
  is kept is listed in `MOVED.md`, in Vinay's workspace outside this repo
  (`websites/vinayswaminathan/assets/Site files moved out 2026-12-13/`); each
  also stays in this repo's history at commit 9587024.
- **Moved out, 13 Dec 2026 (SITE-OPT-3):** 177 more files no page used: 39 old
  painted section transitions and repeating background tiles (the sky draws
  every page but 404, and the rules in `assets/css/site.css` that named them
  are gone), 114 WebP copies of sky pictures and 24 small sizes of first-screen
  sky pieces. `tools/sky_build.py` no longer writes them: sky pictures are AVIF
  with a JPEG fallback. Same `MOVED.md`; each also stays in this repo's history
  at commit eb72fdc.

    Thirteen pages. Eight are in the sitemap:
    index.html          Arrival, Why welcome?, 1:1 Offerings, Group Offerings,
                        Meet Vinay, How to start
    approach.html       The approach + FACE (Focus · Admit · Connect · Embody)
    offerings.html      1:1 offerings — anchors #body #mind #emotion #action #breath
    groupwork.html      Group Offerings
    about.html          About Vinay
    training.html       Training & background
    alignment.html      Alignment Call request (form)
    privacy.html        Privacy & Scope
    Five are noindex (reached by link only):
    start.html          Start Here
    connect.html        Say hello (form)
    collaborate.html    Collaboration enquiry (form)
    group-interest.html Group Experience interest (form)
    404.html            Page not found (absolute /assets paths)
    .htaccess           Two lines for the host: a wrong address shows 404.html with a real 404 status; .avif sky pictures are sent as pictures

    assets/css/site.css  One stylesheet
    assets/js/site.js    One script
    assets/css/kauyumari.css, assets/js/kauyumari.js
                         The Kauyumari doorway in the hero sigil, paused since
                         2026-10-15; loaded only when KAUYUMARI is true in site.js
    assets/fonts/        EB Garamond and Gillius ADF No2 (WOFF2, served);
                         the Gillius .otf files stay for the content tools
    assets/images/       Sigil + photography (web JPGs; full-size originals are
                         kept locally in assets/images/originals/, git-ignored)
    CNAME · .nojekyll    GitHub Pages / custom-domain config

## Design system

Deep navy ground, warm off-white text, two lights: the sigil's blue and brass.
Never flat black, never a cold white. Values live in the first `:root` of
`assets/css/site.css`; this list mirrors it (28 Nov 2026).

    ink-1 #0E1428 · ink-2 #151C34 · ink-3 #1B2448     (grounds: page, band, raised)
    text #F7F6F2 · muted #BAC3D8                        (one muted tone for running text)
    accent / emphasis-blue #5DB8F0                      (the sigil's cyan; retuned on light fields)
    accent-brass #C8A15A · line = brass at .22 · line-strong = brass at .7
    warn #E0955C
    glow: --glow-gold 219,192,117 · --glow-blue 93,184,240 (GLOW-SYSTEM.md)

Every repeated colour is written once as an `r,g,b` channel token and used as
`rgba(var(--x), a)`: `--brass-rgb`, `--ink-rgb`, `--text-rgb`, `--muted-rgb`,
`--night-rgb`, `--ground-rgb`, `--deep-blue-rgb`, `--glow-gold`, `--glow-blue`.
Never swap a raw sigil blue for `var(--accent)`: `--accent` is retuned per field.

All body text clears WCAG AA (7:1+) on every band; the accent clears AA as a
link colour on every band.

EB Garamond for ceremonial/display type — hero, page and section titles, the
header name, the footer line. Gillius ADF No2 for body and UI (Regular 400,
Bold 600, Italic 400 — the condensed and bold-italic files are present but not
loaded). Both are self-hosted as WOFF2 from `assets/fonts/` (no Google Fonts
request since 2026-11-27); EB Garamond's Latin file and Gillius Regular are
preloaded on every page.

Type tiers `--t-hero`, `--t-display`, `--t-heading`, `--t-lede`, `--t-body`,
`--t-small` (`--t-subtitle` and `--t-sub` are aliases of heading and lede); spacing tokens `--s-1`…`--s-5` and `--section-y`. Hierarchy comes
from scale, space and typeface contrast, not weight.

Progressive disclosure uses one native `<details class="accordion">` pattern.
`site.js` animates open/close (height, opacity, 4px settle; reverses mid-way;
skipped under reduced motion); without JS the native toggle still works. A hash
link to an element inside a closed accordion opens it.

Motion uses one ease-out curve (`--ease`) and four durations (`--motion-fast`
222ms, `--motion-base` 333ms, `--motion-text` 555ms, `--motion-image` 777ms);
the glows breathe on `--glow-idle` 5.5s (half the deer's 11 s breath) with
`--glow-curve`, and fade in `--glow-fade` 380ms. Reveals are one block per
section (`--rv-rise` 8px over `--rv-time` 380ms). The mobile menu fades/unclips rather than toggling
`display`, so closing animates too.
Anchor offset is a single rule: `[id] { scroll-margin-top: … }` driven by
`--header-h` (+ `--subnav-h` on the Approach page).

Backgrounds are painted textures under a navy veil, one per field (see
`SECTIONS.md`). The sigil is neon artwork on transparency — it already glows,
so it gets only a soft blue pool (`.hero-sigil-wrap::before`) to seat it.

**Deer rise 4C (28 Nov 2026).** On the homepage the hero deer rises into the
header on scroll and comes home at the very top (`site.js`, "Homepage: deer
rise 4C"; `site.css`, `.deer-flight` and the `html.d4c` rules). One progress
value drives everything; a turn mid-flight plans a new leg from the deer's
current place and speed, so fast swipes never snap. The study and its
reasoning: `refinements/2026-11-27-deer-rise/README.md` (study `?s=7`).
Stress test on the real page: `refinements/2026-11-27-combined/stress-4c-site.mjs`
(39 cases; Chromium and WebKit, desktop and phone).

## Two architectural rules

**Fail open.** CSS only hides content for motion once JavaScript has
confirmed the reveal engine is live (`html.motion-ready`). A 4s safety net
reveals everything regardless. With JS off, every page shows all of its
content; accordions remain native and openable, and the mobile menu sits in
the header flow.

## Accessibility

- `prefers-reduced-motion: reduce` removes transforms, opacity choreography
  and smooth scrolling; all animated content is legible without animation.
- FACE (Approach) is a tab selector built by `site.js` (real buttons, roving
  tabindex, Arrow/Home/End, `aria-selected`); without JS all four steps stay
  stacked and readable.
- Interior pages (Approach, 1:1 Offerings, Group Offerings, About, Training)
  share one section nav (`.subnav`) and one scroll-spy in `site.js`. From
  1100px it is a slim fixed index in the left gutter (the content column
  stays centred, inset equally to clear it); below that it is a horizontal bar under the header
  (50px + border = `--subnav-h`). Anchors land below the sticky bars.
- Emphasis: Gillius for explanation, EB Garamond (`.insight`) only for
  complete distilled sentences; `.scan-mark` is the single site-wide
  highlight (semibold over a translucent accent wash) for scanning phrases.
- Gillius ADF maps "oe" to "œ" through its required-ligature table; `body`
  sets `font-feature-settings: "rlig" 0` so "does" never reads "dœs".
- Mobile nav traps nothing, closes on Escape, returns focus to the toggle.
- All body text clears WCAG AA comfortably (7:1+ on every band); the royal-blue
  accent clears AA as a link colour on every band. Audited across the first seven pages.

## Two CSS traps worth remembering

1. `overflow: hidden` on any ancestor disables every `position: sticky`
   below it. `body` uses `overflow-x: clip` for this reason.
2. A base rule declared *after* its own media query silently overrides the
   sticky inside it. Declare base rules first.

## Contact pathways and Web3Forms

Three forms, one per relationship, all delivered by [Web3Forms](https://web3forms.com)
(no backend) to the same inbox:

| Page | Form | Email subject |
| --- | --- | --- |
| `alignment.html` | Alignment Call (1:1) | New Alignment Call Request - vinayswaminathan.com |
| `group-interest.html` | Group Experience interest | New Group Experience Interest - vinayswaminathan.com |
| `collaborate.html` | Collaboration enquiry | New Collaboration Enquiry - vinayswaminathan.com |

- The access key is the hidden `access_key` field in each form. The recipient
  address is bound to that key in the Web3Forms dashboard and never appears in
  this repo. Changing the inbox means changing it there.
- `site.js` (section 4b) handles every `form[data-web3]`: native validation,
  the `botcheck` honeypot, "Sending…", then a POST. The thank-you panel shows
  only when Web3Forms answers with HTTP OK **and** `success: true`; anything
  else restores the button, keeps what was typed and shows the error.
- The Alignment Call asks which weekdays usually work (several allowed, at
  least one) and a preferred time in India time; no dates are generated.
  Ticked boxes in a `fieldset[data-join="Label"]` are sent as one readable
  line, e.g. `Preferred days: Monday, Wednesday, Saturday`.
- Without JavaScript the form posts normally and Web3Forms shows its own
  confirmation page.
- `group-interest.html?experience=<key>&event=YYYY-MM-DD` preselects the
  experience (keys: `breath-of-becoming`, `conscious-dance`,
  `listening-temples`, `open`) and sends the session date with the enquiry.
  Visited directly, the form starts unselected.

**Upcoming group sessions** are a hand-edited list in `groupwork.html`
(`<ul class="sessions">`); a commented template sits just above it. With no
items, the Upcoming Sessions section and its index link stay hidden.

## Still to do before public launch

- Have the `privacy.html` wording reviewed.
- A purpose-made 1200×630 `social-card.jpg` and the matching `og:image` tags.

## Cache-busting

Pages link `assets/css/site.css?v=…`, `assets/js/site.js?v=…` and `assets/js/beacon.js?v=…`. The live
host (Hostinger, LiteSpeed) lets browsers keep assets for 7 days, so bump the `v` value in every page
whenever CSS or JS changes, or visitors may keep the old file:

    V=$(date +%Y%m%d%H%M); sed -i '' -E "s#(site\.(css|js)|beacon\.js)(\?v=[0-9]+)?\"#\1?v=$V\"#" *.html

## Photography

Two treatments, both keeping each photo's natural shape (nothing is cropped
or forced into one ratio). Each figure carries its ratio as `--ar` so space is
reserved before the image loads.

- **Editorial** (`.editorial` inside an `.editorial-host` size container):
  homepage portrait, 1:1 Healing simplified, About. Two columns once the
  container is 800px+ (so the desktop section index is accounted for); the
  edge facing the text fades into the navy via `mask-image`. Stacked, the
  DOM order is always text then photo, capped at 640px and 78vh.
- **Archive strips** (`.archive[data-archive]`): four horizontal strips on
  the Training page, one under each section: Certified Qualifications
  (`certified`), Extensive Practice & Study (`study`), Personal
  Transformation (`personal`) and Ongoing Practice (`ongoing`, the
  Stillness, Breath & Movement photos). Native scroll with snap: swipe, mouse-drag, or tap the
  arrows to glide to the next photo; a counter shows the position. Each strip
  sets its own photo height for the photos it holds (Stillness is the
  largest); within a strip every photo shares that height at its natural
  width, never cropped or stretched. Phones: one photo at a time, edge to
  edge. No autoplay, no looping.
  Image URLs in `training.html` carry `?v=2`; bump it if you ever replace a
  photo under an existing file name, so browsers fetch the new one.

  **Adding photos:** name them `training-<series>-<NN>.jpg` and drop them in
  `assets/images/`, numbering on from the last one with no gaps, e.g.
  `training-certified-05.jpg`, `training-study-02.jpg`,
  `training-personal-06.jpg`. They appear in the right strip automatically
  (no caption). For a caption and proper alt text, add a `<figure>` for the
  file to that strip in `training.html`, like the existing ones.
