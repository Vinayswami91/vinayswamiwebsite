/* =========================================================================
   Beacon motion (step one, 27 Nov 2026). Motion only; the words, order and
   look of every page are the live site's. Agreed direction: round 4, take 2
   of "One breath" (refinements/2026-11-27-beacon-r2/DIRECTION.md).

   Two movers only: the breath (CSS, one clock) and the visitor's scroll
   (this file). Every scroll value here is a pure function of where a block
   sits on the screen, followed softly, so it runs both ways and stopping
   half way rests half way. The timed runs are the home opening and the
   hero light handing over to the header (CSS, html.bc-away).
   If anything here throws, every hidden state is dropped (fail open).
   ========================================================================= */
(function () {
  'use strict';
  var root = document.documentElement, cls = root.classList;
  // The head script gave up on us. Broken: leave the page whole. Only late:
  // join quietly below, with no opening.
  var late = !cls.contains('bc');
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  // still from the start (the head script saw reduced motion): stay still, but listen, so motion
  // can begin, with no opening, if the visitor switches it back on
  var stillAtStart = late && !cls.contains('bc-whole') && mq.matches && !window.__bcBroken;
  if (late && !stillAtStart && (window.__bcBroken || !cls.contains('bc-whole'))) return;

  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var smooth = function (v) { return v * v * (3 - 2 * v); };
  var FOLLOW = 200, OPEN_FOLLOW = 420;  // the follow, ms (DIRECTION: about 160 ms); softer before the visitor's first scroll
  var DRIFT = 6;                         // px, up or down only
  var CAP = .053;                        // most a block may change in ONE frame: rendered opacity smooth(v) moves at most .08
  var WAVE = 4000;                       // the opening's longest run (ms), then its mask is dropped
  var SHEEN = 700;                       // half the shine picture's width (px), see site.css
  var home = !!document.querySelector('.page-home');
  var on = false, T0 = 0, moved = false, running = false, last = 0, lastMove = 0, startAt = 0;
  var blocks = [], rects = [], lineRects = [], lines = [], golds = [], vh = 0, gone = 72, sb = 56, end = 0;
  var deer = document.querySelector('.hero-sigil-wrap .home-hero__sigil');
  // SITE-OPT-2 (13 Dec): the opening's mist (site.css, .hero-sigil-mask::after) is a soft copy of the deer. It is drawn from the picture the hero chose
  // from its srcset, so no phone downloads the deer in a second size for it; it follows the hero if a wider window makes it choose again.
  var mistPic = function () { var m = deer.closest ? deer.closest('.hero-sigil-mask') : null, s = deer.currentSrc || deer.src; if (m && s && deer.complete && deer.naturalWidth) { var u = 'url("' + s + '")', w = document.querySelectorAll('.watermark'), i; m.style.setProperty('--bc-deer', u); for (i = 0; i < w.length; i++) w[i].style.setProperty('--bc-deer', u); } };   // SITE-OPT-3: the closing watermark draws the same file (site.css .watermark), so no second deer download
  if (deer) { mistPic(); deer.addEventListener('load', mistPic); }
  var brandImg = document.querySelector('.site-head .brand img');
  var wave = !!(window.CSS && window.CSS.registerProperty);

  /* ---- measuring: only on load, resize, fonts and layout changes -------- */
  var stickyBottom = function () {
    var b = 0, head = document.querySelector('.site-head');
    if (head) b = head.getBoundingClientRect().bottom;
    var sub = document.querySelector('.subnav');
    if (sub) {
      var cs = window.getComputedStyle(sub), r = sub.getBoundingClientRect();
      if ((cs.position === 'fixed' || cs.position === 'sticky') && r.height && r.top < 160 && r.bottom < 220) b = Math.max(b, r.bottom);
    }
    return b;
  };
  var measure = function () {
    vh = window.innerHeight;
    // 21 Dec 2026 (Vinay's recording, Groups page on a phone): the phone's toolbar changes the screen height without
    // telling us, so the true end could sit short of this number and the last button stayed dim. The end is reached a
    // little early instead: the last screen is whole from 120 px (at most) before the bottom.
    end = root.scrollHeight - vh - Math.min(120, vh * .14);
    sb = stickyBottom();
    gone = Math.max(56, sb) + 16;                      // a line is gone before it slides under the header
    var y = window.scrollY;
    blocks.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      b.top = b.hero || (r.top + y < vh);               // the first screen is whole at the very top
    });
    lines.forEach(placeLine);
    things.forEach(function (t) {
      var r = t.el.getBoundingClientRect();
      t.shown = !!(r.width || r.height);
      t.y = r.top + y + (r.height > 220 ? 24 : r.height / 2);   // a tall thing glints at its top edge
    });
    // the header light sits on the sun of the header sigil (50% across, 53.64% down)
    if (brandImg) {
      var brand = brandImg.closest('.brand'), br = brand.getBoundingClientRect(), ir = brandImg.getBoundingClientRect();
      if (ir.width && br.width) {
        brand.style.setProperty('--bc-hx', (ir.left - br.left + ir.width * .5).toFixed(2) + 'px');
        brand.style.setProperty('--bc-hy', (ir.top - br.top + ir.height * .5364).toFixed(2) + 'px');
      }
    }
  };

  /* ---- gold: one shine per LINE ----------------------------------------- */
  // Every gold word in a line is given the band in the line's own
  // coordinates, so the words of one line shine as one.
  var placeLine = function (ln) {
    var R = ln.el.getBoundingClientRect(), far = R.width, pad = 0, geo = [];
    ln.gold.forEach(function (g) {
      var rs = g.getClientRects(); if (!rs.length) return;
      var x = rs[0].left - R.left, len = 0;
      for (var i = 0; i < rs.length; i++) len += rs[i].width;
      far = Math.max(far, x + len);
      pad = Math.max(pad, parseFloat(window.getComputedStyle(g).fontSize) * 2.6);   // round 5 (note 2): the band (2.1em each side) rests wholly off the words, so between shines it is plain brass
      geo.push([g, x]);
    });
    ln.geo = geo; ln.far = far; ln.pad = pad;
    geo.forEach(function (p) {
      p[0].style.setProperty('--bc-s0', (-pad - SHEEN - p[1]).toFixed(1) + 'px');
      p[0].style.setProperty('--bc-s1', (far + pad - SHEEN - p[1]).toFixed(1) + 'px');
    });
  };
  // The shine you see while scrolling: as a gold line rises through the
  // screen (74% of the height up to 30%) a pale band crosses it, placed only
  // by where the line is and only as strong as the page is quick (sa: 0 at
  // rest, full from about 300 px/s). Down and back up give the same place.
  var sa = 0, lastY = 0, SA_ON = 140, SA_OFF = 170;   // round 4: the glint stops dead when the scroll stops
  var shine = function (dt, y) {
    var speed = Math.abs(y - lastY) / Math.max(dt, 1); lastY = y;
    var want = clamp(speed / .3);
    sa += (want - sa) * (1 - Math.exp(-dt / (want > sa ? SA_ON : SA_OFF)));
    if (sa < .02 && want < sa) sa = 0;
    // GLINT-QUIET (3 Dec): one line at a time (the one nearest the middle), at half strength
    var best = -1, bestD = 1e9;
    for (var j = 0; j < lines.length; j++) {
      if (!lines[j].geo || !lines[j].geo.length) continue;
      var rj = lineRects[j] = lines[j].el.getBoundingClientRect(), dj = Math.abs(rj.top + rj.height / 2 - vh * .52);   // SITE-OPT-1: read once here, used again below (the writes below move no line)
      if (dj < vh * .22 && dj < bestD) { bestD = dj; best = j; }
    }
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i]; if (!ln.geo || !ln.geo.length) continue;
      var r = lineRects[i];
      if (r.bottom < -40 || r.top > vh + 40) {
        if (ln.sa) { ln.geo.forEach(function (p) { p[0].style.setProperty('--bc-sa', '0'); }); ln.sa = 0; }
        continue;
      }
      var c = r.top + r.height / 2, p = clamp((vh * .74 - c) / (vh * .44));
      var L = -ln.pad + p * (ln.far + 2 * ln.pad), k = (i === best ? sa * QUIET : 0).toFixed(3);
      if (k === ln.k && Math.abs(L - (ln.L || 0)) < .5) continue;
      ln.k = k; ln.L = L;
      ln.geo.forEach(function (q) { q[0].style.setProperty('--bc-sx', (L - SHEEN - q[1]).toFixed(1) + 'px'); q[0].style.setProperty('--bc-sa', k); });
      ln.sa = +k;
    }
    glint(y);
    return sa > 0;
  };

  /* ---- round 4: every gold and blue thing glints while the page moves --
     Words, borders, rules, dots, icons, button edges, in gold and in the
     emphasis blue. Each thing lights as it passes a soft band across the
     middle of the screen, so the light travels the way the page travels and
     stands still the moment the page does; it is only as strong as the
     scroll is quick (sa), so at rest nothing moves but the highlighted words'
     own breath (CSS). Gold edges are mixed toward a pale gold, icons and
     small marks brightened, blue things given a soft neon mist. */
  var things = [], PALE = { g: [255, 238, 198], b: [178, 228, 255] };
  var GLOW = { g: '255,226,160', b: '120,205,250' };
  var QUIET = .5;                                     // GLINT-QUIET: every glint at half its round-4 strength
  var band = function (c) { var d = Math.abs(c - vh * .52) / (vh * .16); return d >= 1 ? 0 : smooth(1 - d); };
  // toward the pale light, and a faint rule (most of the site's lines are 22% brass) toward solid
  var mix = function (c, w, k) { return 'rgba(' + Math.round(c[0] + (w[0] - c[0]) * k) + ',' + Math.round(c[1] + (w[1] - c[1]) * k) + ',' + Math.round(c[2] + (w[2] - c[2]) * k) + ',' + (c[3] + (Math.max(c[3], .9) - c[3]) * k).toFixed(3) + ')'; };
  var light = function (t, k) {
    var st = t.el.style;
    if (t.kind === 'e') {
      t.sides.forEach(function (sd) { if (k) st.setProperty(sd[0], mix(sd[1], PALE[t.c], k * .6)); else st.removeProperty(sd[0]); });
    } else if (t.kind === 'f') {
      if (k) st.filter = (t.f0 ? t.f0 + ' ' : '') + 'brightness(' + (1 + k * .4).toFixed(3) + ') drop-shadow(0 0 ' + (k * 3).toFixed(2) + 'px rgba(' + GLOW[t.c] + ',' + (k * .45).toFixed(3) + '))';
      else st.removeProperty('filter');
    } else {                                          // a mark drawn by ::before/::after, or a blue word: CSS reads --bc-k
      if (k) { st.setProperty('--bc-k', k.toFixed(3)); if (t.kind === 'p') t.el.setAttribute('data-bcp', t.ps); }
      else { st.removeProperty('--bc-k'); if (t.kind === 'p') t.el.removeAttribute('data-bcp'); }
    }
  };
  var glint = function (y) {
    // GLINT-QUIET: never two at once, only the thing nearest the middle lights, at half strength
    var top = -1, topB = 0;
    if (sa) for (var j = 0; j < things.length; j++) { if (!things[j].shown) continue; var bj = band(things[j].y - y); if (bj > topB) { topB = bj; top = j; } }
    for (var i = 0; i < things.length; i++) {
      var t = things[i];
      var k = i === top ? sa * topB * QUIET : 0;
      if (k < .01) k = 0;
      if (k === t.k || (k && t.k && Math.abs(k - t.k) < .008)) continue;
      t.k = k; light(t, k);
    }
  };
  var unlight = function () { things.forEach(function (t) { t.k = 0; light(t, 0); }); };
  // Find them once: anything whose own paint is the brass or the emphasis blue.
  var HIGH_GOLD = '.gold-accent, .hero-gold, .trio-word--gold, .gold-strong';
  // round 5 (his note 3): a panel hidden for now (a tab, the FACE wheel) still has its words found, so they move when shown
  var SKIP = '.site-head, .nav-mobile, .contact-sheet, .skip-link, .visually-hidden, .hero-sigil-wrap, .deer-flight, a.btn .bc-g, noscript, script, style';
  // controls drawn as buttons keep still; a whole card that happens to be a button (the three doorways) does not
  var CONTROL = 'a.btn, .btn, button[class*="btn"], button[class*="toggle"], nav, .site-head';
  var hueOf = function (s) {
    var m = s && s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return null;
    var a = m[4] === undefined ? 1 : +m[4]; if (a < .05) return null;
    var c = [+m[1], +m[2], +m[3], a];
    if (Math.abs(c[0] - 200) + Math.abs(c[1] - 161) + Math.abs(c[2] - 90) < 30) return ['g', c];
    if (Math.abs(c[0] - 93) + Math.abs(c[1] - 184) + Math.abs(c[2] - 240) < 30) return ['b', c];
    return null;
  };
  var ownText = function (el) { for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return true; return false; };
  var SIDES = [['border-top-color', 'borderTopWidth', 'borderTopColor'], ['border-right-color', 'borderRightWidth', 'borderRightColor'], ['border-bottom-color', 'borderBottomWidth', 'borderBottomColor'], ['border-left-color', 'borderLeftWidth', 'borderLeftColor']];
  var BLUE_ICON = /icon-mind|icon-breath|breathwork-icon|listening-temples/;
  var collect = function () {
    unlight(); things = [];
    Array.prototype.forEach.call(document.querySelectorAll('.bc-bl'), function (b) { b.classList.remove('bc-bl', 'bc-bw'); b.style.removeProperty('--bc-ts'); });
    var gs = [], bw = [];
    var all = document.querySelectorAll('main *, .site-foot *');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.closest(SKIP)) continue;
      var inSvg = el.ownerSVGElement; if (inSvg) continue;   // an icon is lit as one, at its root
      var cs = window.getComputedStyle(el), h;
      // words
      var tl = (el.textContent || '').trim().length, glyph = tl > 0 && tl <= 2;   // an arrow or a dot drawn as a letter
      if (ownText(el) && !glyph && (h = hueOf(cs.color))) {
        if (h[0] === 'g' && !el.classList.contains('bc-g') && !el.closest(HIGH_GOLD) && !el.closest(CONTROL)) {
          // the clipped shine paints every word inside it: only when all of them are this gold
          var same = true, kids = el.querySelectorAll('*');
          for (var j = 0; j < kids.length && same; j++) { var hk = hueOf(window.getComputedStyle(kids[j]).color); if (!hk || hk[0] !== 'g') same = false; }
          if (same && !el.parentElement.closest('.bc-gs')) gs.push(el);
        } else if (h[0] === 'b') {
          things.push({ el: el, kind: 'w', c: 'b', k: 0 });
          if (/^(EM|SPAN|STRONG|I|B)$/.test(el.tagName)) bw.push(el);
        }
      }
      // edges
      var sides = [], col = null;
      SIDES.forEach(function (sd) { if (parseFloat(cs[sd[1]]) > 0 && (h = hueOf(cs[sd[2]]))) { sides.push([sd[0], h[1]]); col = h[0]; } });
      var bg = hueOf(cs.backgroundColor), isIcon = el.tagName === 'IMG' ? /icon/.test(el.getAttribute('src') || '') : el.tagName === 'svg' && !!hueOf(cs.color);
      var text = tl > 2;
      if (glyph && !bg && !sides.length && (h = hueOf(cs.color))) bg = h;
      if (isIcon) {
        var f0 = cs.filter === 'none' ? '' : cs.filter;
        things.push({ el: el, kind: 'f', c: el.tagName === 'IMG' ? (BLUE_ICON.test(el.src) ? 'b' : 'g') : hueOf(cs.color)[0], f0: f0, k: 0 });
      } else if ((bg || sides.length) && !text && el.tagName !== 'IMG') {
        things.push({ el: el, kind: 'f', c: (bg || [col])[0], f0: cs.filter === 'none' ? '' : cs.filter, k: 0 });
      } else if (sides.length) {
        things.push({ el: el, kind: 'e', c: col, sides: sides, k: 0 });
      }
      // marks drawn by ::before / ::after
      var ps = [];
      ['::before', '::after'].forEach(function (w) {
        var p = window.getComputedStyle(el, w);
        if (!p.content || p.content === 'none' || p.filter !== 'none') return;
        var hp = hueOf(p.backgroundColor) || hueOf(p.borderTopColor && parseFloat(p.borderTopWidth) ? p.borderTopColor : '') || hueOf(p.borderBottomColor && parseFloat(p.borderBottomWidth) ? p.borderBottomColor : '') || (p.content.length > 2 ? hueOf(p.color) : null);
        if (hp) { ps.push(w === '::before' ? 'b' : 'a'); col = hp[0]; }
      });
      if (ps.length) things.push({ el: el, kind: 'p', c: col, ps: ps.join(' '), k: 0 });
    }
    // round 5 (his note 3): every highlighted gold word breathes its shine; only labels (eyebrows, section
    // markers, figures, accordion titles) keep to the scroll shine alone
    gs.forEach(function (g) { g.classList.add('bc-g'); if (!/^(EM|SPAN|STRONG|I|B)$/.test(g.tagName) || g.matches('.accordion__label, .eyebrow, .marker')) g.classList.add('bc-gs'); });
    bw.forEach(function (b) { b.classList.add('bc-bw'); });
    things.forEach(function (t) {
      if (t.kind === 'p' || t.kind === 'w') t.el.style.setProperty('--bc-tc', GLOW[t.c]);
      if (t.kind === 'w') { var ts = window.getComputedStyle(t.el).textShadow; t.el.style.setProperty('--bc-ts', ts && ts !== 'none' ? ts : '0 0 0 transparent'); }
    });
    things.forEach(function (t) { if (t.kind === 'w') t.el.classList.add('bc-bl'); });
    return gs;
  };

  /* ---- the field: where a block stands, 0 (not here) to 1 (here) -------- */
  // Full strength through the middle of the screen, easing to nothing toward
  // the bottom edge and toward the header. It depends only on where the block
  // sits, so down and back up are the same. A tall block is read by its near
  // ends, so it is here whenever it fills the screen.
  var presence = function (b, r, y) {
    // read the block where it stands, not where its own drift has put it
    if (b.off) r = { top: r.top - b.off, bottom: r.bottom - b.off, height: r.height };
    var reach = Math.min(r.height / 2, vh * .15);
    var nearEnd = clamp(1 - (end - y) / (vh * .3));          // the last lines can always arrive
    var enter = Math.max(clamp((vh - (r.top + reach)) / (vh * .25)), nearEnd);
    // round 5 (his note 8): the first screen is whole at the very top, low lines included (the line under
    // the deer on a short desktop screen was read as still arriving); it hands over to the field as he scrolls
    if (b.top) enter = Math.max(enter, clamp(1 - y / (vh * .22)));
    // the fade toward the header ends before the middle half of the screen, and on a short screen
    // where the header and subnav reach that far, at the header's own edge: an uncovered line is whole
    var fEnd = Math.max(sb + 2, Math.min(gone + vh * .16, vh * .25 - 6));
    var fStart = Math.max(sb, Math.min(gone, fEnd - 16));
    var leave = clamp(((r.bottom - reach) - fStart) / Math.max(1, fEnd - fStart));
    if (b.top) leave = Math.max(leave, clamp(1 - y / (vh * .22)));
    // round 5 (his note 4): at the very bottom the last screen stays whole; only what has truly gone under
    // the header keeps its fade (whole once it reaches 24 px below the header's edge)
    if (nearEnd) leave = Math.max(leave, nearEnd * clamp((r.bottom - sb) / 24));
    // which edge it drifts from follows where it sits, smoothly: +1 low on the screen (rises in),
    // -1 high (lifts away), easing between across the middle half. A pure function of the place, so
    // never a jump from +drift to -drift in one frame (his round-3 notes 2, 4, 7) and the same both ways;
    // the frame follows this softly, like the fade, so even a mouse-wheel notch cannot nudge a block
    b.dT = Math.max(-1, Math.min(1, ((r.top + r.bottom) / 2 - vh / 2) / (vh * .25)));
    return Math.min(enter, leave);
  };
  var paint = function (b) {
    var f = smooth(b.v), st = b.el.style;
    st.opacity = f === 1 ? '1' : f.toFixed(3);
    if (b.drift) { b.off = f === 1 ? 0 : +(b.d * (1 - f) * DRIFT).toFixed(2); st.transform = b.off ? 'translate3d(0,' + b.off + 'px,0)' : ''; }
  };

  var frame = function (now) {
    if (!on) { running = false; return; }
    try {
      var dt = Math.min(64, now - last); last = now;
      var y = window.scrollY;
      var busy = now - lastMove < 300;
      // inner pages: blocks wait for the page's own opening, as live
      if (!startAt && cls.contains('assets-ready')) startAt = now + (home ? 0 : seqWait);
      var go = startAt && now >= startAt;
      if (!go) busy = true;
      var k = 1 - Math.exp(-dt / (moved ? FOLLOW : OPEN_FOLLOW));
      // SITE-OPT-1 (13 Dec): every block is read first, then written. Read and written in turn, each read made the browser
      // re-style the page (about eleven times a frame while scrolling); no block sits inside another, so the picture is the same.
      for (var n = 0; n < blocks.length && go; n++) rects[n] = blocks[n].el.getBoundingClientRect();
      for (var i = 0; i < blocks.length && go; i++) {
        var b = blocks[i];
        var r = rects[i];
        if (b.hero && !cls.contains('bc-opened')) continue;   // the title and line finish their opening first, even if the visitor scrolls
        if (b.held) continue;                                // joined late: stays as it is shown until the visitor scrolls
        if (!r.height && !r.width) continue;                 // not shown (a closed dropdown)
        var t = presence(b, r, y), dGap = b.dT - b.d;
        if (dGap) { var dStep = dGap * k; b.d += Math.abs(dGap) < .01 ? dGap : dStep > .12 ? .12 : dStep < -.12 ? -.12 : dStep; if (b.d !== b.dT) busy = true; if (t === b.v) paint(b); }
        if (t !== b.v) {
          var step = (t - b.v) * k, was = b.v;
          b.v += step > CAP ? CAP : step < -CAP ? -CAP : step;   // never more than a soft step per frame, at any frame rate
          // the last half-hundredth on screen cannot be seen; settle, but never by more than the cap in one frame
          if (Math.abs(smooth(t) - smooth(b.v)) < .005 && Math.abs(t - was) <= CAP) b.v = t; else busy = true;
          paint(b);
        }
      }
      if (shine(dt, y)) busy = true;
      if (busy) window.requestAnimationFrame(frame); else running = false;
    } catch (e) { bail(e); }
  };
  var wake = function () {
    if (!on) return;
    lastMove = performance.now();
    if (!running) { running = true; last = lastMove; lastY = window.scrollY; window.requestAnimationFrame(frame); }
  };

  // Home: leaving the top hands the hero light to the header (the deer flies
  // there, live); coming back, the light returns slowly. One timed fade each way.
  var mark = function () {
    if (!on) return;
    var away = window.scrollY > 2;
    if (away) moved = true;
    if (!home) return;
    if (away && !cls.contains('bc-away')) cls.add('bc-back');
    cls.toggle('bc-away', away);
  };

  // The sun's breath keeps the page's own time zero (the deer's 11 s breath).
  // GLINT-QUIET (Vinay, 3 Dec: "it's there, it can be noticed, but it
  // shouldn't be noticeable"): the glints at rest no longer share that clock.
  // A conductor holds every one still and lets ONE on screen glint at a time,
  // a few seconds apart, each thing at most once every EACH ms. While the
  // page scrolls, the scroll glint has the stage and the conductor waits.
  var QN = { 'bc-sheen': 1, 'bc-blue': 1, 'glint-sweep': 1, 'glint-breath': 1 };
  var GAP = 6500, JIT = 1500, EACH = 18000, PEAK = .16;   // GLINT-PACE (5 Dec): one crossing is 2.75 s of the 18 s cycle (15.3%), as under the pointer
  var qAnims = [], qLast = [], qOn = null, qEnd = 0, qNext = 0, qScan = 0, qTimer = 0;
  var qScanNow = function (now) {
    var list = [], last = [];
    document.getAnimations().forEach(function (a) {
      if (!QN[a.animationName] || a.playState === 'idle') return;
      var i = qAnims.indexOf(a);
      if (i < 0) { try { a.pause(); a.currentTime = 0; } catch (e) { return; } }
      list.push(a); last.push(i < 0 ? now - Math.random() * EACH * .8 : qLast[i]);
    });
    qAnims = list; qLast = last; qScan = now + 1000;
  };
  var qSeen = function (a) {
    var el = a.effect && a.effect.target; if (!el) return false;
    var r = el.getBoundingClientRect();
    return (r.width || r.height) && r.bottom > vh * .08 && r.top < vh * .92;
  };
  var qTick = function () {
    qTimer = 0;
    if (!on || !document.getAnimations) return;
    var now = performance.now();
    try {
      if (qOn && now >= qEnd) { qOn.pause(); qOn.currentTime = 0; qOn = null; }
      if (now >= qScan) qScanNow(now);
      if (!qOn && now >= qNext && !sa) {
        var pick = -1;
        for (var i = 0; i < qAnims.length; i++) if (now - qLast[i] >= EACH && qSeen(qAnims[i]) && (pick < 0 || qLast[i] < qLast[pick])) pick = i;
        if (pick >= 0) {
          var a = qAnims[pick], d = +a.effect.getTiming().duration || 18000;
          a.currentTime = 0; a.play(); qOn = a; qEnd = now + d * PEAK; qLast[pick] = now;
          qNext = now + GAP + (Math.random() * 2 - 1) * JIT;
        }
      }
    } catch (e) { qOn = null; }
    qTimer = window.setTimeout(qTick, 250);
  };
  var oneClock = function () {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) {
      var n = a.animationName;
      if ((n === 'bc-breath' || n === 'bc-swell') && a.startTime !== 0) { try { a.startTime = 0; } catch (e) {} }
    });
    qScan = 0;
    if (!qTimer) { qNext = performance.now() + 2500; qTick(); }
  };

  // The opening is ONE timeline from T0: the deer's picture ready, or 400 ms
  // after the head script, whichever is first.
  var openNow = function () {
    if (T0 || !on) return;
    T0 = performance.now(); cls.add('bc-open', 'bc-lit');
    window.setTimeout(function () { if (on) cls.add('bc-opened'); }, WAVE + 100);
    wake();
  };
  var deerReady = function () { if (deer) mistPic(); if (on) cls.add('bc-ready'); openNow(); };   // the mist's picture is set here too: the poll below can reach this without a load event

  // Stillness: every hidden or moved state is cleared, nothing runs.
  var clear = function () {
    on = false;
    if (qTimer) { window.clearTimeout(qTimer); qTimer = 0; }
    qOn = null; qAnims = []; qLast = [];
    // a scripted flight in progress (the deer to the header) lands at once
    if (document.getAnimations) document.getAnimations().forEach(function (a) {
      if ((window.CSSAnimation && a instanceof window.CSSAnimation) || (window.CSSTransition && a instanceof window.CSSTransition)) return;
      try { a.finish(); } catch (e) {}
    });
    blocks.forEach(function (b) { b.el.style.removeProperty('opacity'); b.el.style.removeProperty('transform'); b.v = 0; b.off = 0; });
    unlight();
    things.forEach(function (t) { t.el.style.removeProperty('--bc-tc'); t.el.style.removeProperty('--bc-ts'); });
    Array.prototype.forEach.call(document.querySelectorAll('.bc-bl'), function (b) { b.classList.remove('bc-bl', 'bc-bw'); });
    golds.forEach(function (g) {
      g.classList.remove('bc-g', 'bc-gs');
      ['--bc-s0', '--bc-s1', '--bc-sx', '--bc-sa'].forEach(function (p) { g.style.removeProperty(p); });
    });
    cls.remove('bc', 'bc-op', 'bc-open', 'bc-ready', 'bc-opened', 'bc-lit', 'bc-away', 'bc-back', 'bc-joined', 'bc-nowave');
  };
  // Motion switched on mid-visit, or a late script joining: no opening,
  // everything simply is where the scroll says it is.
  var motionOn = function () {
    if (on) return;
    on = true; T0 = T0 || 1; moved = true; startAt = 1;
    findAll();
    measure();
    var y = window.scrollY;
    blocks.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      b.held = r.bottom > 0 && r.top < vh;               // on screen now: nothing is hidden by joining
      b.v = b.held ? 1 : presence(b, r, y); b.d = b.dT; paint(b);
    });
    cls.remove('bc-whole', 'bc-op'); cls.add('bc', 'bc-joined', 'bc-open', 'bc-ready', 'bc-opened', 'bc-lit');
    mark(); oneClock(); wake();
  };
  var bail = function (e) {
    try { clear(); cls.add('bc-whole'); } catch (x) { cls.remove('bc'); }
    if (window.console && e) window.console.warn('beacon.js stopped; the page is shown whole.', e);
  };

  var seqWait = 180, high = [];
  // The highlighted gold words (they shine at rest too) and every other gold word (only while the
  // page moves), grouped by the line they sit in; and every other gold or blue thing (round 4).
  var findAll = function () {
    golds.forEach(function (g) {
      if (high.indexOf(g) >= 0) return;
      g.classList.remove('bc-g', 'bc-gs');
      ['--bc-s0', '--bc-s1', '--bc-sx', '--bc-sa'].forEach(function (q) { g.style.removeProperty(q); });
    });
    high.forEach(function (g) { g.classList.add('bc-g'); });
    golds = high.concat(collect());
    var byLine = [];
    golds.forEach(function (g) {
      var el = g.classList.contains('bc-gs') ? g : g.parentElement.closest('h1,h2,h3,h4,h5,p,li,dt,dd,figcaption,blockquote,summary') || g.parentElement;
      var ln = null;
      for (var i = 0; i < byLine.length; i++) if (byLine[i].el === el) { ln = byLine[i]; break; }
      if (!ln) { ln = { el: el, gold: [] }; byLine.push(ln); }
      ln.gold.push(g);
    });
    lines = byLine;
  };
  try {
    // The blocks: the live site's own reveal blocks (data-reveal), as one
    // thing each; on home also the hero's title and line, during the opening.
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    var seen = [];
    items.forEach(function (box) {
      // the live engine marks .rv-item children; when it has not run yet, take the same ones it will
      var kids = box.querySelectorAll('.rv-item');
      Array.prototype.forEach.call(kids.length ? kids : [box], function (el) { if (seen.indexOf(el) < 0) seen.push(el); });
    });
    seen.forEach(function (el) {
      // a block that already carries a transform of its own is only faded, never moved
      blocks.push({ el: el, v: 0, d: 1, drift: true });
    });
    if (home && cls.contains('bc-op')) {
      Array.prototype.forEach.call(document.querySelectorAll('.home-hero h1, .home-hero__trio'), function (el) {
        blocks.push({ el: el, v: 1, d: 1, drift: true, hero: true });
      });
    }
    var seqs = document.querySelectorAll('main section [data-seq]').length;
    seqWait = 180 + 170 * Math.max(0, Math.min(seqs, 5) - 1);
    // Gold words, grouped by the line they sit in.
    high = Array.prototype.slice.call(document.querySelectorAll('main :is(.gold-accent, .hero-gold, .trio-word--gold, .gold-strong)'))
      .filter(function (g) { return !g.closest(CONTROL + ', .site-foot') && !g.parentElement.closest('.gold-accent, .hero-gold, .trio-word--gold, .gold-strong'); });
    golds = high.slice();
    if (!wave) cls.add('bc-nowave');

    window.addEventListener('scroll', function () { for (var i = 0; i < blocks.length; i++) blocks[i].held = false; mark(); wake(); }, { passive: true });
    var re = function () { if (on) { measure(); oneClock(); wake(); } };
    window.addEventListener('resize', re);
    window.addEventListener('load', function () { if (on) findAll(); re(); });
    var reQ = false, reSoon = function () { if (reQ) return; reQ = true; window.requestAnimationFrame(function () { reQ = false; re(); }); };   // one re-measure per frame, however many triggers
    document.addEventListener('toggle', reSoon, true);   // a dropdown opened or closed
    document.addEventListener('click', function () { window.requestAnimationFrame(reSoon); }, true);   // a tab or panel shown
    window.addEventListener('pageshow', function (e) { if (e.persisted) re(); });
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(reSoon);
      ro.observe(document.body);
    }
    var changed = function () { if (mq.matches) clear(); else motionOn(); };
    if (mq.addEventListener) mq.addEventListener('change', changed); else if (mq.addListener) mq.addListener(changed);

    if (cls.contains('bc') && mq.matches) clear();     // reduced motion switched on between the head script and now: stay still
    if (cls.contains('bc')) {
      on = true;
      findAll();
      blocks.forEach(function (b) {   // a block that has a transform of its own keeps it
        var t = window.getComputedStyle(b.el).transform;
        if (t && t !== 'none' && !b.hero) b.drift = false;
      });
      if (home && cls.contains('bc-op') && deer) {
        // p22 (measured on the live site, 8 Dec: on a first visit the drawing map came in a moment after the opening had begun, so the short stand-in played instead of the
        // deer drawing itself): the opening waits for the map as it waits for the deer's picture, and never longer than the timer below.
        // p22f, p22h (the default since 9 Dec): the opening's clip is waited for in the same way (it must be able to play through), inside the same bound; a clip the browser refuses to play is not waited for
        var rmMap = window.__rmMap, rmVid = window.__rmVid, mapWait = function () { return !!((rmMap && !rmMap.complete) || (rmVid && !rmVid.error && !rmVid.__no && rmVid.readyState < 4)); };   // asked each time: the map may come in before the deer's picture does
        var afterMap = function (fn) { if (!mapWait() || T0) { fn(); return; }   // once the opening has begun, nothing waits for the map
          var gone = false, f2 = function () { if (gone || (mapWait() && !T0)) return; gone = true; fn(); };
          if (rmMap) { rmMap.addEventListener('load', f2); rmMap.addEventListener('error', f2); }
          if (rmVid) { rmVid.addEventListener('canplaythrough', f2); rmVid.addEventListener('error', f2); rmVid.addEventListener('rmno', f2); } };
        var whenDecoded = function () { afterMap(function () { if (deer.decode) deer.decode().then(deerReady, deerReady); else deerReady(); }); };
        if (deer.complete && deer.naturalWidth) whenDecoded();
        else { deer.addEventListener('load', whenDecoded, { once: true }); deer.addEventListener('error', deerReady, { once: true }); }
        // slow-line fix (his yes, 12 Dec 2026, "a longer wait"): the clip still gets 600 ms at most, but the deer's own picture and the drawing maps get up to 4 s:
        // without them no drawing can be made, and a slow line saw only the stand-in. On an ordinary line they are in long before, so nothing changes there.
        var tB = performance.now(), d8Map = window.__rmDec8, need = function () { return !(deer.complete && deer.naturalWidth) || !!(rmMap && !rmMap.complete) || !!(d8Map && !d8Map.complete); };
        var openTick = function () { if (T0 || !on) return; if (!need() || performance.now() - tB >= 4000) { openNow(); if (deer.complete && deer.naturalWidth) whenDecoded(); return; } window.setTimeout(openTick, 50); };
        window.setTimeout(openTick, Math.max(mapWait() ? 600 : 0, 400 - (performance.now() - (window.__bcBoot || performance.now()))));   // p22: a clip still on its way gets 600 ms at most
        // a decode that never settles, or a load event missed while the picture switched size, must not hold the deer back
        var poll = function (n) {
          if (!on || cls.contains('bc-ready')) return;
          if (deer.complete && deer.naturalWidth && (!mapWait() || T0)) { deerReady(); return; }
          if (n < 60) window.setTimeout(function () { poll(n + 1); }, 250);
        };
        window.setTimeout(function () { poll(0); }, 450);
      } else if (home) {
        T0 = 1; cls.add('bc-opened');
        window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { cls.add('bc-lit'); }); });   // an arrival from another page: the light comes with the deer
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(re);
      measure(); mark(); oneClock(); wake();
      window.setTimeout(oneClock, 1200);
    }
    window.__bcOK = true;
    if (late && !mq.matches) motionOn();
  } catch (e) { bail(e); }
})();
