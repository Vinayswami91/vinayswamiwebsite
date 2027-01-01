# vinayswaminathan.com

A static site: HTML, CSS and JavaScript. No framework, no build step, no database.

**Live host: Hostinger (LiteSpeed).** It publishes the whole of branch `main` into the web root about 20 seconds
after a push. Browsers may keep pictures, CSS and JavaScript for 7 days (see "After changing a file").

## What is here

    In the sitemap
    index.html          Home
    approach.html       How I Work, with the Wheel of Life and FACE
    offerings.html      One to one: anchors #body #breath #emotion #mind #action
    groupwork.html      Groups, with the upcoming sessions list
    about.html          Story
    training.html       My Experience
    alignment.html      Request an Alignment Call (form)
    privacy.html        Privacy & Scope
    Reached by link only (noindex)
    start.html          Start Here
    connect.html        Say hello (form)
    collaborate.html    Collaborate (form)
    group-interest.html Express interest (form)
    404.html            Page not found (its paths start with / so it works at any address)

    llms.txt · robots.txt · sitemap.xml    What AI assistants and search engines read
    .htaccess           The host's rules: the 404 page, one address per page, working files kept private, picture types

    assets/css/site.css       Everything on every page
    assets/css/sky.css        The sky behind every page (written by tools/sky_build.py: edit the script)
    assets/css/whole.css      Home: The whole person
    assets/css/face-compact.css   FACE on How I Work
    assets/js/site.js         Menu, backgrounds, reveals, the deer's flight, accordions, forms
    assets/js/beacon.js       Home opening and the gold and blue lights at rest
    assets/js/whole.js        Home: The whole person
    assets/css/deer-night.css, assets/js/deer-night.js, assets/deer/
                              The night with the deer: opens when someone touches the hero sigil on Home.
                              The first two seconds (the forehead sun lights, night, light on the deer's lines) live in site.js, `touch`, and hide the loading. Nothing here is loaded before that touch. Changed a film or picture? Raise V in deer-night.js.
    assets/css/kauyumari.css, assets/js/kauyumari.js, assets/kauyumari/
                              The earlier doorway (paused 15 Oct 2026). No page loads it.
    assets/images/social-card.jpg   The picture shown when a page is shared (1200 x 630)
    assets/video/             The Home opening's clip; the drawn opening is its backup on slow connections
    assets/fonts/             EB Garamond and Gillius ADF No2. The .woff2 files are served;
                              the .otf files stay for the content tools
    assets/vinay-brand-assets/  Paintings. Some are used only by the content tools

    shared/content.json + tools/shared.py   Words and links that repeat on every page
    tools/sections.py         Keeps the section menus in step with the pages (SECTIONS.md)
    tools/check_llms.py       Checks llms.txt against the pages
    tools/sky_build.py        Draws the skies
    tools/squeeze.mjs         Makes the small code files the pages load
    tools/sigil_sizes.py, cut_sigil.py, mk-flow-maps.mjs, mk-sigil-lines.mjs   Make the sigil's pictures

Kept outside this repo, in `websites/vinayswaminathan/assets/`: files no page used (`Site files moved out 2026-12-13`
and `2026-12-23`, each with a `MOVED.md`), and the code with all its history notes
(`Site code with all notes 2026-12-23`).

## After changing a file

Changed CSS or JavaScript? Edit the readable file in `assets/css/` or `assets/js/`, then run this. It makes the small
copies the pages load (`assets/min/`, never edit those) and renews their links, so returning visitors get the new ones:

    node tools/squeeze.mjs

Changed a picture under the same name? Give it a new `?v=` where it is used.

Then check:

    python3 tools/shared.py      # repeated words and links still match
    python3 tools/sections.py    # section menus still match
    python3 tools/check_llms.py  # llms.txt still matches

Changed the Home opening or its background? The rule and its check are in the project's `CLAUDE.md`.

## Design

Deep navy ground, warm off-white text, two lights: the sigil's blue and brass. Never flat black, never a cold white.
The values live in the first `:root` of `assets/css/site.css`.

    ink-1 #0E1428 · ink-2 #151C34 · ink-3 #1B2448    grounds: page, band, raised
    text #F7F6F2 · muted #BAC3D8
    accent #5DB8F0 (the sigil's blue; lighter on .bg-2 and .bg-4) · accent-brass #C8A15A
    line = brass at .22 · line-strong = brass at .7 · warn #E0955C

- A colour used at several strengths has an `r,g,b` token: `rgba(var(--brass-rgb), .22)`.
- EB Garamond: hero, page and section titles, the header name, the footer line, `.insight` lines.
  Gillius ADF No2: body and interface.
- Sizes `--t-hero` to `--t-small`; spaces `--s-1` to `--s-5` and `--section-y`.
- Text sizes and gold follow what each section says; no format is stamped on every section (Vinay, 1 Jan 2027: "too mechanical, and it needs to be more intuitive and easy to read"). The eye gets one clear path: one gold thing per thought beside the small gold label, and sizes never go big, small, big. Same fonts and the same scale: `--t-display`, `--t-heading`, `.lede`, body. Two that show it: "Why welcome life?" on Home and "What really matters" on My Experience go small, small, large. This replaces the one size rule for every section of 30 and 31 Dec 2026.
- Buttons and links: a pill (`.btn`) when the visitor asks for or sends something (it opens or sends a form); an underlined line with an arrow (`.text-cta`) when they go somewhere to read more. The same words always look the same. A link inside a sentence stays underlined in the sentence; a whole row or picture can be a link.
- Motion: `--ease`, with `--motion-fast` 222 ms, `--motion-base` 333 ms, `--motion-text` 555 ms, `--motion-image` 777 ms.
  Sections reveal as one block (`--rv-rise` 8 px over `--rv-time` 380 ms). The lights follow `GLOW-SYSTEM.md`.
- Every page stands on one continuous sky (`sky.css`). The Home opening and the page-not-found page carry their own painting.

**The deer.** On Home the hero deer rises into the header on scroll and comes home at the top (`site.js`, "Homepage: deer
rise 4C"; `site.css`, `.deer-flight` and `html.d4c`). One progress value drives everything. A turn mid-flight plans a new
leg from the deer's current place and speed, so fast swipes never snap.

## Rules to keep

1. **Fail open.** CSS hides content for motion only once JavaScript is ready (`html.motion-ready`), and a 4 s safety net
   shows everything regardless. With JavaScript off, every page shows all its content, accordions open and forms send.
2. **Reduced motion.** `prefers-reduced-motion: reduce` removes movement; nothing is lost.
3. `overflow: hidden` on an ancestor stops `position: sticky` below it, so `body` uses `overflow-x: clip`.
4. A base rule written after its own media query silently wins over it. Base rules first.
5. Gillius turns "oe" into "œ"; `body` sets `font-feature-settings: "rlig" 0` so "does" reads as "does".

Accordions are native `<details class="accordion">`; a link to something inside a closed one opens it. FACE is a tab
selector with arrow keys; without JavaScript its four steps stay stacked. Longer pages share one section menu (`.subnav`):
a list in the left margin from 1100 px, a bar under the header below that.

## Forms

Four forms, sent by [Web3Forms](https://web3forms.com) to one inbox. The receiving address is set in the Web3Forms
dashboard, never here; the `access_key` in each form is a public key.

| Page | Email subject |
| --- | --- |
| `alignment.html` | New Alignment Call Request - vinayswaminathan.com |
| `group-interest.html` | New Group Offering Interest - vinayswaminathan.com |
| `collaborate.html` | New Collaboration Enquiry - vinayswaminathan.com |
| `connect.html` | New Message (Say hello) - vinayswaminathan.com |

- `site.js` handles every `form[data-web3]`: checks, the `botcheck` trap for bots, "Sending…", then the POST. The thank-you
  shows only when Web3Forms answers OK **and** `success: true`; otherwise what was typed stays and the error shows.
- Ticked boxes in a `fieldset[data-join="Label"]` arrive as one line: `Preferred days: Monday, Wednesday`.
- `group-interest.html?experience=<key>&event=YYYY-MM-DD` preselects the experience (`breath-of-becoming`,
  `conscious-dance`, `listening-temples`, `open`) and sends the date.

**Upcoming sessions** are a list edited by hand in `groupwork.html` (`<ul class="sessions">`, template just above it).
With no items, the section and its menu link stay hidden.

## Photographs

`.editorial` inside an `.editorial-host`: text then photo when stacked, two columns from 800 px of container width.
Each figure carries its shape as `--ar`, so its space is held before it loads.
