# vinayswaminathan.com — v3 (elevated build)

Static site. No framework, no bundler, no npm, no database.

- **GitHub Pages (review/testing):** push this folder to a repo, enable Pages.
  `.nojekyll` keeps `assets/` untouched; `CNAME` points the site at
  `vinayswaminathan.com` (harmless until the DNS is set).
- **Final host (cPanel):** upload the contents of this folder to `public_html/`.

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

Deep royal-blue ground, warm off-white light. Never flat black, never a cold
white. The warmth of the text against the cool ground is what keeps it
welcoming.

    ivory #151C34 · parchment #111830 · sand #0E1428  (grounds, mid → deep)
    stone #33406B                                     (raised lines and cues)
    ink #F4EFE3 · ink-soft #E4DDCC · muted #B7AF9C · muted-light #9B927D
    night #0A0F20 · night-2 #0C1224                   (deepest inset bands)
    accent #6C8CFF · accent-dim #4C6EF5 · accent-lift #A9BEFF   (royal blue)
    clay #E0955C · clay-text #E8A870   (warm secondary accent, used sparingly)

All body text clears WCAG AA (7:1+) on every band; the accent clears AA as a
link colour on every band.

EB Garamond for ceremonial/display type — hero, page and section titles, the
header name, the footer line. Gillius ADF No2 for body and UI (Regular 400,
Bold 600, Italic 400 — the condensed and bold-italic files are present but not
loaded). Both are self-hosted as WOFF2 from `assets/fonts/` (no Google Fonts
request since 2026-11-27); EB Garamond's Latin file and Gillius Regular are
preloaded on every page.

Four type tiers (`--t-display`, `--t-heading`, `--t-sub`, `--t-body`) plus
`--t-small`; spacing tokens `--s-1`…`--s-5` and `--section-y`. Hierarchy comes
from scale, space and typeface contrast, not weight.

Progressive disclosure uses one native `<details class="accordion">` pattern.
`site.js` animates open/close (height, opacity, 4px settle; reverses mid-way;
skipped under reduced motion); without JS the native toggle still works. A hash
link to an element inside a closed accordion opens it.

Motion uses one ease-out curve and three durations (`--motion-fast` 180ms,
`--motion-base` 260ms, `--motion-slow` 500ms). Reveals are one block per
section (12px rise). The mobile menu fades/unclips rather than toggling
`display`, so closing animates too.
Anchor offset is a single rule: `[id] { scroll-margin-top: … }` driven by
`--header-h` (+ `--subnav-h` on the Approach page).

Backgrounds are painted textures under a navy veil, one per field (see
`SECTIONS.md`). The sigil is neon artwork on transparency — it already glows,
so it gets only a soft blue pool (`.hero-sigil-wrap::before`) to seat it.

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

Pages link `assets/css/site.css?v=…` and `assets/js/site.js?v=…`. GitHub
Pages caches assets for 10 minutes, so bump the `v` value in every page
whenever CSS or JS changes, or visitors may keep the old file:

    V=$(date +%Y%m%d%H%M); sed -i '' -E "s#(site\.(css|js))(\?v=[0-9]+)?\"#\1?v=$V\"#" *.html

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
