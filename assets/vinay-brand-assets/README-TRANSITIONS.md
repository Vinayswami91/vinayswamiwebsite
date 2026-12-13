# Vinay Swaminathan — Section Transition Assets

> Moved out on 13 Dec 2026: `transition-dark-primary-to-light-primary-mobile.webp`, `transition-dark-secondary-to-light-secondary-mobile.webp`, `transition-light-primary-to-dark-secondary-mobile.webp`, `transition-light-secondary-to-dark-primary-mobile.webp`. No page, stylesheet, script or tool used them, so they are no longer in this folder. Where each one is kept is listed in `MOVED.md` (in Vinay's workspace, outside this repo: `websites/vinayswaminathan/assets/Site files moved out 2026-12-13/MOVED.md`); each also stays in this repo's history at commit 9587024. The lines below are left as the record of the old asset pack.
> Also moved out on 13 Dec 2026 (SITE-OPT-3): every other transition picture this note names (the four `-desktop.webp` ones and the folders `mobile-transitions-compact/` and `mobile-transitions-v2/`) and nine repeating `-tile` backgrounds. The sky has drawn every page since 3 Dec, so no page showed them; `assets/css/site.css` no longer names them. Where each one is kept is listed in the same `MOVED.md`. The rest of this note is the record of the old asset pack.

Designed for this repeating section order:

1. Dark Primary
2. Light Primary
3. Dark Secondary
4. Light Secondary
5. back to Dark Primary

Use each transition between the matching adjacent section backgrounds.

## Desktop
- transition-dark-primary-to-light-primary-desktop.webp
- transition-light-primary-to-dark-secondary-desktop.webp
- transition-dark-secondary-to-light-secondary-desktop.webp
- transition-light-secondary-to-dark-primary-desktop.webp

## Mobile
- transition-dark-primary-to-light-primary-mobile.webp
- transition-light-primary-to-dark-secondary-mobile.webp
- transition-dark-secondary-to-light-secondary-mobile.webp
- transition-light-secondary-to-dark-primary-mobile.webp

Recommended implementation:
- place transition as a pseudo-element straddling the section boundary
- desktop visible height around 90–150px
- mobile visible height around 60–100px
- background-size: cover
- pointer-events: none
- do not insert a blank spacer section
