# Glow system (round 9, 28 Nov 2026)

One set of rules for every glow on the site. Every page uses only these tokens; no element keeps a speed of its own.
They live at the top of the "GLOW SYSTEM" block at the end of `assets/css/site.css`. Live demo of each row: the Jelly page "Glow system".

## Tokens

| Token | Value | What it is |
|---|---|---|
| `--glow-gold` | 219, 192, 117 | the glow of brass (the gold #C8A15A itself stays the colour of the words) |
| `--glow-blue` | 93, 184, 240 | the glow of the sigil's blue (#5DB8F0) |
| `--glow-curve` | cubic-bezier(.445, .05, .55, .95) | the breath's own ease, slow at both ends |
| `--glow-idle` | 5.5 s | one idle breath: half the deer's 11 s breath |
| `--glow-hover` | 2.75 s | one hover breath, twice the idle pace (a quarter of the deer's) |
| `--glow-halo` | 0.3 em | how far a steady halo reaches |
| `--glow-band` | pale band, 4.2 em wide, peak 74% white-gold | the shine that crosses gold words |

## The five kinds

| Kind | Colour | Effect | When it plays | Pace and ease | Repeats |
|---|---|---|---|---|---|
| 1. Highlighted gold word ("all of life", "change", "effort") | brass | shine: one pale band crosses the words | always, at rest; also a quick glint while the page scrolls | crosses in 2.75 s (the in-breath), rests 2.75 s; `--glow-curve` | every 5.5 s |
| 2. Highlighted blue word ("Space", "belong") | sigil blue | breath: a soft mist rises and falls around the words | always, at rest; brighter while the page scrolls | 5.5 s in and out; `--glow-curve` | every 5.5 s |
| 3. Section title or label ("Why now", "The Work") | brass | shine: one pale band | only as it scrolls into view, moving with the scroll | as fast as the scroll | once per pass |
| 4. Link or button with words (text, rule and arrow: "Explore Group Offerings", the menu, the footer) | turns brass | a steady gold halo on the words and the arrow for the whole hover, and the shine crossing the words | on hover | halo fades in 0.38 s and stays; shine crosses in 1.375 s, rests 1.375 s; `--glow-curve` | every 2.75 s while hovered |
| 5. Card (Group Offerings rows, the doorways, the three pathways) | the card's own colour: gold or blue | gold card: as row 4. Blue card: a steady blue halo on the title and arrow that breathes clearly, about half to full strength | on hover; the card's tint comes up too | one breath in 2.75 s; `--glow-curve` | every 2.75 s while hovered |

## The logic

- One clock, nested in the deer's breath (Vinay, 27 Nov: "Yes, match the breath"): the deer breathes on 11 s; everything at rest breathes on 5.5 s, two to each deer breath; everything under the pointer breathes on 2.75 s, four to each deer breath. A hover feels like attention without breaking the rhythm.
- Gold shines (a band of light passes); blue breathes (a mist swells and settles). Gold never takes a blue mist; blue never takes a sweep.
- Titles only shine when they arrive, so the page is calm at rest and only the highlighted words move.
- On hover, the arrow is part of the words: it takes the same colour and the same halo.
- The deer in the header keeps its own slower breath (11 s); it is the sigil, not a glow.
- Reduced motion: no movement anywhere; hovers keep their colour, and links keep a still halo.

## Round 10 additions (27 Nov)

- Blue breath peaks at 93% (was 100%), so blue words stay sharp.
- Icons follow their words: a gold icon brightens once per hover breath, in step with the shine, under a steady gold halo; a blue icon breathes blue.
- A blue word inside a card ("Space", "dom" of Freedom) breathes with the card on hover.
- Shadow Work: "Shadow" shines gold, "Work" breathes blue; its arrow runs gold into blue.
- Menu button: on hover its gold border glows (steady halo) and "Menu" shines.
- Header sigil ("Lit from within"): a soft copy of the deer behind it breathes on the deer's 11 s; the gold shine crosses it every idle breath (5.5 s), every hover breath (2.75 s) under the pointer.
- The header's lower line and the footer's upper line are one token, `--line-gold`: even gold edge to edge, soft only at the ends.

## Round 14 additions (28 Nov)

- `--line-gold` is now painted solid, in the colours the footer line shows on its own ground, so the header line looks the same as the footer line whatever lies behind the header's glass. The header line runs edge to edge on screens wider than 1440 px.
- The current page has no underline. It is lit from below: a soft pool of gold light under its name (`.nav__lit`), which glides to the new name when you change page (cross-page view transition; it rises in place where that is not supported; still under reduced motion).

## GLINT-PACE (5 Dec 2026): one pace for every gold light

Approved by Vinay on 5 Dec 2026 (Jelly, "Is this the right pace for the gold?": yes). These numbers are locked: change them only on his word.

His words: the gold under the pointer was "still glinting a little too fast. It should glint in the order that the eye should go", with one logic across the site, at a pace that does not distract. The block is the last one in `site.css` (after GLINT-QUIET and BLUE-CALM).

- One crossing takes a quarter of the deer's breath: `--glint-cross` 2.75 s (was 1.375 s), at rest and under the pointer alike.
- Under the pointer the light passes once per deer breath (`--glow-hover` 11 s, was 2.75 s), then rests. It starts with the pointer.
- Reading order: icon first, the words half a crossing later (`--glint-step`), the arrow last (`glow-arrow`). No icon: words, then arrow.
- The hover band is softer (peak .58, was .74). Blue under the pointer keeps its breath, on the same 11 s.
- At rest: unchanged rules (one at a time, each at most once in 18 s), now crossing at the same 2.75 s (`beacon.js` PEAK .16).
