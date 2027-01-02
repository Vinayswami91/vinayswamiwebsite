# The lights

One set of rules for every glow. Every page uses only these tokens; nothing keeps a speed of its own.
**The pace is locked by Vinay (5 Dec 2026): change these numbers only on his word.**

## Tokens (`assets/css/site.css`)

| Token | Value | What it is |
|---|---|---|
| `--glow-gold` | 219,192,117 | the glow of brass (the words themselves stay #C8A15A) |
| `--glow-blue` | 93,184,240 | the glow of the sigil's blue |
| `--glow-curve` | cubic-bezier(.445,.05,.55,.95) | the breath: slow at both ends |
| `--glow-idle` | 5.5 s | one breath at rest, half the deer's 11 s |
| `--glow-hover` | 11 s | one pass under the pointer, the deer's whole breath |
| `--glow-fade` | 380 ms | how a halo arrives and leaves |
| `--glow-halo`, `--glow-room` | .3 em | how far a halo reaches, and the room kept for it |
| `--glow-band` | peak .58 | the band of light that crosses gold words under the pointer |
| `--glint-band` | peak .4 | the softer band at rest |
| `--glint-cross` | 2.75 s | one crossing, at rest and under the pointer |
| `--glint-step` | half a crossing | the wait between icon, words and arrow |
| `--glint-cycle` | 18 s | each gold word glints at most once in this time |
| `--line-gold` | solid brass, soft at the ends | the header's lower line and the footer's upper line |

At rest `assets/js/beacon.js` keeps the turns: one glint at a time, about 6.5 s apart (`GAP`, `JIT`), each word at most
once in 18 s (`EACH`).

## The five kinds

| Kind | At rest | Under the pointer |
|---|---|---|
| Gold word in a sentence | a band of light crosses, in turn with the others | |
| Blue word in a sentence | a soft mist breathes, 5.5 s | |
| Gold word or letter inside a button (FACE, the three doorways, "all of you") | the letters stay solid, so the same light comes as one soft lift with a halo, in turn with the others | |
| The FACE letters | a still halo, the same strength for gold and blue | the blue breathes |
| Section title or label | shines once as it scrolls into view | |
| Link or button | still | turns brass with a steady halo; the band crosses icon, then words, then arrow, once in 11 s |
| Card | still | gold card as a link; blue card holds a blue halo that breathes on 11 s |

## The logic

- One clock, the deer's 11 s breath. Everything else is a whole part of it.
- Gold shines (a band passes). Blue breathes (a mist swells and settles). Never the other way round.
- The eye leads: icon, words, arrow.
- The page is calm at rest; the arrow and icon always share their words' colour and halo.
- "Shadow Work": "Shadow" shines gold, "Work" breathes blue, and its arrow runs gold into blue.
- The current page is lit from below by a pool of gold under its name (`.nav__lit`), which glides to the new name.
- Reduced motion: no movement; colours and still halos stay.
