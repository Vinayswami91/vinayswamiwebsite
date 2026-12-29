# Adding or moving sections

A page is a stack of sections inside `<main>`. The page's sky runs behind all of them, so a section carries no picture.

Paste this between two sections:

```html
<section id="your-id" data-scroll-section data-nav="Menu label" class="section bg-1" aria-labelledby="your-id-title">
  <div data-reveal class="wrap stack stack--lg">
    <h2 id="your-id-title" class="marker">Section label</h2>
    <p class="lede">Opening line.</p>
    <div class="prose">
      <p>Body text.</p>
    </div>
  </div>
</section>
```

- `bg-1` to `bg-4` sets the spacing and the tone of the links: 1 and 3 for a dark stretch of sky, 2 and 4 for a lighter one.
- `data-reveal`: its contents rise in as they are reached.
- `data-scroll-section`: the "next section" button stops here.
- `data-nav`: its name in the section menu. Leave it out to keep the section off the menu. `data-nav-class="…"` adds a
  class to that menu item.
- Several sections that belong together sit in one `<div class="field bg-N">` (Groups' opening and the Alignment Call form do this).

Three places hold a drawing that moves with the scroll (`class="grow"`: Home after the introduction, One to one's session,
Approach's opening). `assets/js/tree.js` draws them and holds the page there while they move; nothing else holds the page.
Home's has no `bg-` on purpose, so `sections.py` prints one note about it.

Then bring the menus in step:

```bash
python3 tools/sections.py          # check every page, change nothing
python3 tools/sections.py --fix    # rewrite the section menus from the pages
```

If the page grew or shrank a lot, look at the sky at phone and desktop widths. Removing or reordering works the same way.
