/* =========================================================================
   Vinay Swaminathan — site behaviour
   Every page reads fully without this file. It adds, in order:
     0. shared helpers (one scroll and one resize listener, frame timing, hash lookup)
     1. background textures, loaded as their fields approach (.assets-ready)
     2. header: phone menu, scrolled glass, the homepage sigil flight
     3. accordions: animated <details>, one-open groups, desktop-static
     4. reveal: the one entrance system, photographs, the Approach graphics
     5. section strip (scroll-spy)
     6. FACE (Approach)
     7. forms: field helpers and Web3Forms submission
     8. the Get in touch chooser, then the next-section button
     9. hash landing
   ========================================================================= */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------------------------------------------------------------
     0. Shared helpers
     --------------------------------------------------------------------- */
  // Calls cb once the image is loaded and decoded (immediately if cached).
  // A generous cap means a very slow network still never leaves a photo
  // hidden, without revealing half-loaded photos on ordinary connections.
  function whenReady(img, cb, cap) {
    var done = false;
    var go = function () { if (!done) { done = true; cb(); } };
    if (!img) return go();
    var decode = function () {
      if (img.decode) img.decode().then(go, go); else go();
    };
    if (img.complete && img.naturalWidth) decode();
    else {
      img.addEventListener('load', decode, { once: true });
      img.addEventListener('error', go, { once: true });
    }
    setTimeout(go, cap || 8000);
  }

  // One scroll listener for the page: every scroll-driven update runs once
  // per frame, together (header glass, homepage sigil, section strip, next-
  // section button, reveal catch-up).
  var scrollJobs = [], scrollQueued = false;
  var onScroll = function (fn) { scrollJobs.push(fn); };
  window.addEventListener('scroll', function () {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(function () {
      scrollQueued = false;
      scrollJobs.forEach(function (fn) { fn(); });
    });
  }, { passive: true });
  // One resize listener, the same way: every size-driven re-measure runs
  // once per frame, together.
  var resizeJobs = [], resizeQueued = false;
  var onResize = function (fn) { resizeJobs.push(fn); };
  window.addEventListener('resize', function () {
    if (resizeQueued) return;
    resizeQueued = true;
    window.requestAnimationFrame(function () {
      resizeQueued = false;
      resizeJobs.forEach(function (fn) { fn(); });
    });
  }, { passive: true });
  // Two frames later: after the browser has laid out and painted a change.
  var afterTwoFrames = function (fn) {
    window.requestAnimationFrame(function () { window.requestAnimationFrame(fn); });
  };
  // The element the URL's #hash names, if any.
  var hashTarget = function () {
    if (!location.hash) return null;
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return null; }
  };
  // The line just below the fixed header (and, on narrow screens, the
  // section strip): where a section counts as reached. It only changes with
  // the layout, so it is measured then, never per scroll frame.
  var stickyH = 0;
  var measureSticky = function () {
    var head = document.getElementById('site-head');
    stickyH = (head ? head.offsetHeight : 0) + (parseFloat(getComputedStyle(document.body).getPropertyValue('--subnav-h')) || 0);
  };
  var stickyLine = function () { return stickyH; };
  measureSticky();
  onResize(measureSticky);
  window.addEventListener('load', measureSticky);

  /* ---------------------------------------------------------------------
     1. Background textures — this page's only, each loaded as its field
         comes within about a screen of view (the fields on the first screen
         at once), at most two at a time, nearest first, and fully decoded
         before it is shown. Until then a field shows its own calm base tone
         (the CSS cover), which fades to reveal the texture: nothing ever
         appears abruptly and nothing is fetched that the visit never reaches.
         .assets-ready follows the first screen's textures and the web fonts,
         capped at 400 ms. On Save-Data or 2G, only the first screen gets its
         textures; the rest stay plain (and light).
     --------------------------------------------------------------------- */
  var conn = navigator.connection || {};
  var lite = !!(conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''));
  var sheetEl = document.querySelector('link[rel="stylesheet"][href*="site.css"]');
  var cssBase = sheetEl ? sheetEl.href : location.href;
  var urlsIn = function (text, into) {   // custom properties keep stylesheet-relative URLs
    (text || '').replace(/url\(["']?([^"')]+)["']?\)/g, function (m, u) { u = new URL(u, cssBase).href; if (into.indexOf(u) < 0) into.push(u); return m; });
    return into;
  };
  var decodedCache = {};
  var decoded = function (u) {
    if (!decodedCache[u]) decodedCache[u] = new Promise(function (ok) {
      // fail open: a decode that never settles must not stall the queue (Safari)
      setTimeout(ok, 4000);
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () { if (im.decode) im.decode().then(ok, ok); else ok(); };
      im.onerror = ok;
      im.src = u;
    });
    return decodedCache[u];
  };
  var fields = Array.prototype.slice.call(document.querySelectorAll('.bg-1, .bg-2, .bg-3, .bg-4'));
  var ownOf = function (el) {
    var list = urlsIn(getComputedStyle(el).getPropertyValue('--img'), []);
    Array.prototype.forEach.call(el.querySelectorAll('.areas'), function (n) { urlsIn(getComputedStyle(n).getPropertyValue('--areas-img'), list); });
    return list;
  };
  var artOf = function (el) {
    var list = [];
    [['::before', '--t-in'], ['::after', '--t-out']].forEach(function (pv) {
      var cs = getComputedStyle(el, pv[0]);
      if (cs.content !== 'none') urlsIn(cs.getPropertyValue(pv[1]), list);
    });
    return list;
  };
  var jobs = [], active = 0;
  var pump = function () {
    while (active < 2 && jobs.length) {
      var job = jobs.shift();
      active++;
      Promise.all(job.urls.map(decoded)).then((function (job) {
        return function () {
          active--;
          window.requestAnimationFrame(job.done);   // shown on a fresh frame, decoded
          pump();
        };
      })(job));
    }
  };
  var want = function (urls, done, urgent) {
    if (!urls.length) { done(); return; }
    jobs[urgent ? 'unshift' : 'push']({ urls: urls, done: done });
    pump();
  };
  var started = [];
  var loadField = function (el, urgent) {
    if (started.indexOf(el) > -1) return Promise.resolve();
    started.push(el);
    return new Promise(function (shown) {
      want(ownOf(el), function () {
        el.classList.add('bg-on'); shown();
        if (!lite) want(artOf(el), function () { el.classList.add('bgt-on'); }, urgent);
      }, urgent);
    });
  };
  var onScreen = function (el) { var r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; };
  var firstScreen = fields.filter(onScreen);
  if (lite) fields.forEach(function (el) { if (firstScreen.indexOf(el) < 0) el.classList.add('bg-lite'); });
  var assetsReady = new Promise(function (resolve) {
    var done = false;
    var finish = function () { if (done) return; done = true; root.classList.add('assets-ready'); resolve(); };
    setTimeout(finish, 400);              // never hold the opening longer (was 1300ms; trimmed 2026-11-27)
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all(firstScreen.map(function (el) { return loadField(el, true); }).concat(fonts)).then(finish);
  });
  // The rest as they approach: about a screen ahead or behind, half a
  // screen on a slow (3G) connection so a short visit fetches less.
  var ahead = /3g$/.test(conn.effectiveType || '') ? '50% 0px 50% 0px' : '100% 0px 100% 0px';
  if (!lite) {
    if ('IntersectionObserver' in window) {
      var fio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          fio.unobserve(e.target);
          assetsReady.then(function () { loadField(e.target, onScreen(e.target)); });
        });
      }, { rootMargin: ahead });
      fields.forEach(function (el) { if (firstScreen.indexOf(el) < 0) fio.observe(el); });
    } else {
      assetsReady.then(function () { fields.forEach(function (el) { loadField(el, false); }); });
    }
  }

  /* ---------------------------------------------------------------------
     2. Header — the phone menu (open, close, outside tap, Escape), the
        glass that arrives once the page scrolls, and the homepage sigil's
        flight into the header.
     --------------------------------------------------------------------- */
  var toggle = document.getElementById('nav-toggle');
  var mobileNav = document.getElementById('nav-mobile');
  if (toggle && mobileNav) {
    var setNav = function (open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.querySelector('[data-label]').textContent = open ? 'Close' : 'Menu';
      mobileNav.classList.toggle('is-open', open);
      root.classList.toggle('nav-is-open', open);
    };
    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });
    var closeNav = function (returnFocus) {
      setNav(false);
      if (returnFocus) toggle.focus();
    };
    mobileNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav(false);
    });
    // A tap anywhere outside the open panel (and its toggle) closes it, and
    // that tap stops there: it never also follows a link underneath. One
    // listener for the life of the page; it does nothing while closed.
    // The close waits for the touch to resolve (finger lifted, or the
    // gesture becoming a scroll), then fades softly: closing on touch-down,
    // while the phone is still deciding tap-or-scroll, made it snap shut.
    var swallowUntil = 0, outside = false, softTimer = null;
    var closeSoftly = function () {
      outside = false;
      if (!mobileNav.classList.contains('is-open')) return;
      clearTimeout(softTimer);
      mobileNav.classList.add('is-soft');
      closeNav(false);
      softTimer = setTimeout(function () { mobileNav.classList.remove('is-soft'); }, 480);
    };
    document.addEventListener('pointerdown', function (e) {
      outside = mobileNav.classList.contains('is-open') && !mobileNav.contains(e.target) && !toggle.contains(e.target);
      if (outside) swallowUntil = Date.now() + 1500;   // this tap never also follows a link underneath
    }, true);
    document.addEventListener('pointerup', function () {
      if (!outside) return;
      swallowUntil = Date.now() + 600;
      closeSoftly();
    }, true);
    document.addEventListener('pointercancel', function () { if (outside) closeSoftly(); }, true);
    document.addEventListener('click', function (e) {
      if (Date.now() < swallowUntil) { swallowUntil = 0; e.preventDefault(); e.stopPropagation(); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) closeNav(true);
    });
  }

  // Header: transparent at the top of the page; the translucent navy glass
  // arrives once the page has scrolled a few pixels.
  var siteHead = document.getElementById('site-head');
  if (siteHead) {
    var markScrolled = function () { siteHead.classList.toggle('is-scrolled', window.scrollY > 12); };
    onScroll(markScrolled);
    window.addEventListener('pageshow', markScrolled);   // restored scroll positions
    markScrolled();
  }

  // Horizon (round 5, 27 Nov, his notes 6 and 7): the header's first light and its thin gold line come
  // with the sigil. They rise once as the sigil lands in the header (home: as it flies in; every other
  // page: as the page opens), the line spreading slowly out from where the light lands, then rest still.
  // The footer's horizon does the same as it comes into view. Without this script, or with reduced
  // motion, both are simply there, whole and still (CSS: html.hz gates the hidden state).
  var hzHead = document.querySelector('.evo-v3 .site-head');
  var hzLit = function (on) { if (hzHead) hzHead.classList.toggle('hz-lit', !!on); };
  if (document.body && document.body.classList.contains('evo-v3')) {
    root.classList.add('hz');
    afterTwoFrames(function () { root.classList.add('hz-line'); });   // round 9: the header line opens with the page, everywhere
    if (!document.querySelector('.page-home .home-hero__sigil')) {
      var hzGo = function () { afterTwoFrames(function () { hzLit(true); }); };
      hzGo();   // round 9: at once, not after every image has loaded
    }
    var hzFoot = document.querySelector('.evo-v3 .site-foot');
    if (hzFoot && 'IntersectionObserver' in window) {
      var hzIo = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { hzFoot.classList.add('hz-lit'); hzIo.disconnect(); } });
      }, { threshold: .35 });
      hzIo.observe(hzFoot.querySelector('.foot__rise') || hzFoot);
    } else if (hzFoot) hzFoot.classList.add('hz-lit');
  }

  // Homepage: deer rise 4C, "Steady" (Vinay's pick, 28 Nov; the study is
  // refinements/2026-11-27-deer-rise, ?s=7). Scrolling down from the top, the
  // hero deer rises along a curve into the header, leaving three impressions
  // of itself that fade where they stand; back at the very top it comes home,
  // leaving three more. The name never moves (round 6).
  // One progress value p (0 home in the hero, 1 in the header). A flight is
  // one "leg": a plan for p over time, played as Web Animations (so it runs
  // off the main thread). A turn mid-flight reads where the deer is and how
  // fast it is going and plans a new leg from there, so position and speed
  // never jump, however fast or often the visitor turns. Which picture shows,
  // the glow pool and the impressions are worked out from p. In the header
  // there is no cross-fade: the header's own small picture comes up inside
  // the flyer, and at p = 1 the two swap in one frame. The header light has
  // one driver (hzLit). No timers: a hidden tab, a page restored from the
  // back cache, Reduce Motion and a changed window width settle straight to
  // what scrollY says. Geometry is measured at rest, never under a flight.
  var heroSig = document.querySelector('.page-home .home-hero__sigil');
  var brandImg = document.querySelector('.page-home .brand img');
  var brandName = document.querySelector('.page-home .brand__name');
  if (heroSig && brandImg && brandName) {
    var bez = function (x1, y1, x2, y2) {
      var X = function (t) { return 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t; };
      var Y = function (t) { return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t; };
      return function (x) { var lo = 0, hi = 1, t = x; for (var i = 0; i < 22; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } return Y(t); };
    };
    var T = 1375, HERO_FADE = 300, BREATH = 1.04;          // one eighth of the deer's 11 s breath
    var DOCK = bez(.45, 0, .22, 1), HOME = bez(.4, 0, .2, 1);
    var STAMPS = [{ p: .2, o: .5, f: 800 }, { p: .4, o: .4, f: 750 }, { p: .6, o: .3, f: 650 }];          // going up
    var STAMPS_HOME = [{ p: .8, o: .45, f: 560 }, { p: .62, o: .36, f: 560 }, { p: .44, o: .26, f: 520 }];   // coming home
    var sigWrap = heroSig.closest('.hero-sigil-wrap') || heroSig.parentNode;   // round 6: the deer sits in its own mask span
    root.classList.add('d4c');                       // site.css: the hero's pool and glow follow the flight in one frame
    var flyers = [];
    var makeFly = function (withPool) {
      var d = document.createElement('div'); d.className = 'deer-flight'; d.setAttribute('aria-hidden', 'true');
      if (withPool) { var pl = document.createElement('i'); pl.className = 'deer-flight__pool'; d.appendChild(pl); }
      var im = document.createElement('img'); im.alt = ''; im.src = heroSig.currentSrc || heroSig.src; d.appendChild(im);
      document.body.appendChild(d); flyers.push(d);
      return d;
    };
    var echoEls = [0, 1, 2].map(function () { return makeFly(false); });
    var fly = makeFly(true), flyImg = fly.querySelector('img'), fpool = fly.querySelector('.deer-flight__pool');
    flyImg.className = 'is-glow';                    // it keeps its glow all the way
    var flySm = document.createElement('img'); flySm.className = 'deer-flight__sm'; flySm.alt = ''; flySm.src = brandImg.currentSrc || brandImg.src; fly.appendChild(flySm);   // the header's own picture, for the last stretch
    var homeEls = [0, 1, 2].map(function () { return makeFly(false); });

    var g = null, docked = false, handing = false, leaving = false;
    var measure = function () {
      var hw = heroSig.offsetWidth, hh = heroSig.offsetHeight, mw = brandImg.offsetWidth;
      if (!hw || !hh || !mw) return false;
      var h = heroSig.getBoundingClientRect(), m = brandImg.getBoundingClientRect();   // centres: a breath (scale) never moves them
      g = { w: hw, h: hh, hx: h.left + h.width / 2, hy: h.top + h.height / 2, mx: m.left + m.width / 2, my: m.top + m.height / 2, k: mw / hw,
            ns: Math.max(0, brandName.offsetLeft - brandImg.parentNode.offsetLeft) };   // how far the name sits left while the sigil is away (offsets ignore its transform)
      flyers.forEach(function (el) {
        el.style.width = hw + 'px'; el.style.height = hh + 'px';
        var im = el.querySelector('img'), src = heroSig.currentSrc;
        if (src && im.src !== src) im.src = src;      // the picture the hero chose from its srcset
      });
      return true;
    };
    var past = function () { return window.scrollY > 2; };
    // Only the visitor's own scrolling flies the deer. Scrolls before the
    // first touch, wheel, key or click are the browser placing the page
    // (in-app browsers such as Instagram's adjust scroll and viewport while
    // loading): the header simply settles, nothing flies.
    var touched = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, function () { touched = true; }, { once: true, passive: true, capture: true });
    });

    var p = 0, leg = null, og = { hx: 0, hy: 0 }, breathA = null, heroA = null, fadeA = null, b0 = 1, lastW = window.innerWidth, doneCb = null;
    var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
    var sm = function (a, b, x) { var t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    var centre = function (pp, o) {                  // up first, then across: the curve comes in from below, never along the name
      var cx = o.hx + (g.mx - o.hx) * .12, cy = o.hy + (g.my - o.hy) * .74, u = 1 - pp;
      return { x: u * u * o.hx + 2 * u * pp * cx + pp * pp * g.mx, y: u * u * o.hy + 2 * u * pp * cy + pp * pp * g.my };
    };
    var tf = function (c, sc) { return 'translate3d(' + (c.x - g.w / 2).toFixed(2) + 'px,' + (c.y - g.h / 2).toFixed(2) + 'px,0) scale(' + sc.toFixed(5) + ')'; };
    var size = function (pp) { return Math.pow(g.k, pp) * (1 + (b0 - 1) * cl((pp - .85) / .15)); };   // it shrinks evenly to the eye
    var kill = function (a) { if (a) { a.onfinish = null; a.cancel(); } };
    // where the deer is right now
    var at = function () {
      if (!leg) return { p: p, v: 0, s: 0, o: og, ov: 0 };
      var t = leg.main.currentTime || 0, s = cl(t / leg.D), e = .004, a = Math.max(0, s - e), b = Math.min(1, s + e), w = (b - a) * leg.D;
      return { p: leg.P(s), v: (leg.P(b) - leg.P(a)) / w, s: s, o: leg.o(s), ov: (leg.o(b).hy - leg.o(a).hy) / w };
    };
    var finish = function () { var cb = doneCb; doneCb = null; if (cb) cb(); };
    var stopLeg = function () {
      if (!leg) return;
      leg.anims.forEach(kill);
      leg.stamps.forEach(function (x) { var t = x.a.currentTime; if (t === null || t < x.delay) kill(x.a); });   // impressions not yet left are dropped; ones already fading finish where they stand
      leg = null;
    };
    // at rest, with nothing moving
    var rest = function (d) {
      stopLeg(); p = d ? 1 : 0; b0 = 1;
      kill(fadeA); fadeA = null;
      fly.style.opacity = '0';
      kill(heroA); heroA = null;
      heroSig.style.opacity = d ? '0' : '';
      brandImg.style.opacity = d ? '1' : '0';
      brandName.style.opacity = '1';
      brandName.style.transform = d || !g ? '' : 'translateX(' + (-g.ns) + 'px)';   // 2 Dec (his ask, as on 6 Oct): the name sits fully left until the sigil comes
      sigWrap.style.setProperty('--glow-o', d ? '0' : '1');
    };
    var arrive = function (d) {
      rest(d);
      if (d && !handing) {
        hzLit(true);                                 // the header's light and line come once the deer is in
        kill(breathA);
        breathA = brandImg.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + BREATH + ')', offset: .4 }, { transform: 'scale(1)' }], { duration: 1375, delay: 120, easing: 'cubic-bezier(.445,.05,.55,.95)' });
      }
      finish();
    };
    // no flight at all: Reduce Motion, a hidden tab, a changed window width, the browser placing the page
    var hard = function (d) {
      rest(d);
      echoEls.concat(homeEls).forEach(function (el) { el.getAnimations().forEach(kill); el.style.opacity = '0'; });
      kill(breathA); breathA = null;
      if (!handing) hzLit(d);
      finish();
    };
    var go = function (toDock, done) {
      var tgt = toDock ? 1 : 0;
      doneCb = done || null;                         // a new flight drops the old one's ending
      if (reduce.matches || document.hidden) { hard(toDock); return; }
      var now = at(), fresh = !leg, r = heroSig.getBoundingClientRect(), sO = 1;
      if (fresh) {
        if (!measure()) { hard(toDock); return; }
        og = { hx: g.hx, hy: toDock ? Math.max(g.hy, -g.h / 2) : g.hy + window.scrollY };   // a hard fling: it starts just above the top edge, not a thousand pixels away
        now.o = og; now.ov = 0;
        if (toDock) {                                // leaving home: the flyer takes over in the same frame; the big deer lingers under it as the after-image
          // Scrolled during the hero's opening: the hero fades out from where it is
          // (site.css, 500 ms) and the flyer fades in from the same strength.
          sO = Math.min(+getComputedStyle(sigWrap).opacity, +getComputedStyle(heroSig).opacity);
          sigWrap.style.transition = 'none'; sigWrap.classList.add('is-in');   // the hero's own opening completes underneath
          heroSig.style.opacity = '0'; sigWrap.style.setProperty('--glow-o', '0');
          kill(heroA); heroA = null;
          if (sO > .99) heroA = heroSig.animate([{ opacity: 1 }, { opacity: 0 }], { duration: HERO_FADE });
        } else {                                     // leaving the header: carry the small deer's breath so nothing steps
          var m = getComputedStyle(brandImg).transform; b0 = m && m !== 'none' ? parseFloat(m.split('(')[1]) || 1 : 1;
          kill(breathA); breathA = null; brandImg.style.opacity = '0';
        }
      } else if (!toDock) og = { hx: r.left + r.width / 2, hy: r.top + r.height / 2 + window.scrollY };   // coming home it lands where the big deer sits once the page is at the very top
      if (!toDock) hzLit(false);                     // leaving the header: its light goes with it
      stopLeg();
      var p0 = now.p, v0 = now.v, dist = Math.abs(tgt - p0), D = fresh ? T : T * (.4 + .6 * dist), ease = toDock ? DOCK : HOME;
      var P = fresh ? function (s) { return p0 + (tgt - p0) * ease(s); }
                    : function (s) { return cl(p0 + (tgt - p0) * (3 * s * s - 2 * s * s * s) + D * v0 * (s * s * s - 2 * s * s + s)); };
      // The path's start can move between legs (the page has scrolled). It glides from the old start to the
      // new one, keeping its speed, so the deer never jumps or changes direction in one frame.
      var o0 = now.o, ov = now.ov, o1 = og;
      var o = function (s) { var h = s * s * (3 - 2 * s); return { hx: o0.hx + (o1.hx - o0.hx) * h, hy: o0.hy + (o1.hy - o0.hy) * h + D * ov * (s * s * s - 2 * s * s + s) }; };
      var c = function (s) { return centre(P(s), o(s)); };
      var N = 60, kT = [], kB = [], kS = [], kG = [], kN = [];
      for (var i = 0; i <= N; i++) {
        var s = i / N, pp = P(s);
        kT.push({ transform: tf(c(s), size(pp)), offset: s });
        kB.push({ opacity: 1 - sm(.92, .985, pp), offset: s });   // the big picture lets go only after the small one is fully there: no dip, no double
        kS.push({ opacity: sm(.7, .92, pp), offset: s });
        kG.push({ opacity: 1 - sm(0, .6, pp), offset: s });
        kN.push({ transform: 'translateX(' + (-g.ns * (1 - sm(.6, .97, pp))).toFixed(2) + 'px)', offset: s });   // the name steps right as the sigil lands
      }
      var opt = { duration: D, easing: 'linear', fill: 'both' };
      fly.style.opacity = '1';
      if (sO < .99) { kill(fadeA); fadeA = fly.animate([{ opacity: sO }, { opacity: 1 }], { duration: 500 }); }
      var main = fly.animate(kT, opt);
      leg = { P: P, D: D, o: o, main: main, stamps: [], anims: [main, flyImg.animate(kB, opt), flySm.animate(kS, opt), fpool.animate(kG, opt), brandName.animate(kN, opt)] };
      // impressions: left where the deer passes, each fades where it stands
      var list = toDock ? STAMPS : STAMPS_HOME, els = toDock ? echoEls : homeEls;
      list.forEach(function (st, n) {
        if (toDock ? p0 >= st.p : p0 <= st.p) return;
        for (var j = 1, sx = -1; j <= 240; j++) { var q = P(j / 240); if (toDock ? q >= st.p : q <= st.p) { sx = j / 240; break; } }
        if (sx < 0) return;
        var el = els[n], rise = 55, f = st.f;
        el.getAnimations().forEach(kill);
        el.style.transform = tf(c(sx), Math.pow(g.k, st.p));
        var a = el.animate([{ opacity: 0 }, { opacity: st.o, offset: rise / (rise + f), easing: 'cubic-bezier(.3,.4,.4,1)' }, { opacity: 0 }], { duration: rise + f, delay: sx * D });
        leg.stamps.push({ a: a, delay: sx * D });
      });
      var t0 = document.timeline.currentTime;        // start on this frame's clock: without it the new leg waits a frame and the deer stalls at every turn
      leg.anims.forEach(function (a) { a.startTime = t0; });
      leg.stamps.forEach(function (x) { x.a.startTime = t0; });
      main.onfinish = function () { arrive(toDock); };
    };
    var flying = function () { return !!leg; };

    var check = function () {
      if (handing) return;                           // a page hand-off is running; it settles itself
      var want = past();
      if (want === docked) return;
      docked = want;
      if (!touched && !leg) { measure(); hard(want); return; }   // the browser placing the page
      go(want);
    };
    onScroll(check);
    var settle = function () { handing = false; docked = past(); hard(docked); };
    window.addEventListener('visibilitychange', function () { if (!leaving) settle(); });
    onResize(function () {
      var w = window.innerWidth, same = w === lastW; lastW = w;
      if (!same) { if (!leaving) settle(); measure(); return; }
      if (!leg) measure();                           // height alone changes when a phone's address bar hides: a flight carries on
    });
    var remeasure = function () { if (!leg) measure(); };
    window.addEventListener('load', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    // Late fonts and images change these boxes; re-measure exactly then (never under a flight).
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { window.requestAnimationFrame(remeasure); });
      [heroSig, brandImg, brandName, siteHead].forEach(function (el) { if (el) ro.observe(el); });
    }

    // Page switches. The docked header already matches other pages, so only
    // leaving from the top needs a hand-off (the deer rises into the header);
    // arriving at the top plays it in reverse.
    var isHome = function (path) { return /(^|\/)(index\.html)?$/.test(path); };
    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a[href]');
      if (!link || leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-contact-open')) return;
      var url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
      if (isHome(url.pathname)) {                        // Home / the name, from the homepage itself
        if (url.hash || window.scrollY < 3) return;
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
        return;
      }
      if (docked && !leg) return;                       // header already matches the next page
      if (reduce.matches || !measure()) return;         // plain navigation
      e.preventDefault(); leaving = true; handing = true;
      go(true, function () { location.href = url.href; });
    });
    window.addEventListener('pageshow', function (e) {   // back to a cached homepage: settle cleanly
      if (!e.persisted) return;
      leaving = false; doneCb = null; settle();
    });
    var cameFromPage = false;
    try {
      var ref = document.referrer ? new URL(document.referrer) : null;
      cameFromPage = !!ref && ref.origin === location.origin && !isHome(ref.pathname);
      // Only a real link click from another page counts: a refresh or Back /
      // Forward keeps the old referrer, but should open like a fresh visit.
      var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
      if (nav.type && nav.type !== 'navigate') cameFromPage = false;
    } catch (err) { cameFromPage = false; }
    docked = past();
    measure(); hard(docked);
    if (cameFromPage && !reduce.matches && !docked && !location.hash) {
      // Start as the previous page ended — [sigil] Vinay Swaminathan — then,
      // once the page has settled, the deer comes down into the hero.
      handing = true;
      rest(true);
      sigWrap.style.transition = 'none'; sigWrap.style.opacity = '1'; sigWrap.style.transform = 'none';
      var arriveHome = function () {
        if (!handing) return;                        // already settled (a hidden tab, a resize)
        if (!measure() || past()) return settle();
        docked = true;
        go(false, function () { handing = false; docked = past(); if (docked) go(true); });
      };
      var whenSettled = function () {
        assetsReady.then(function () { afterTwoFrames(arriveHome); });
      };
      if (document.readyState === 'complete') whenSettled();
      else window.addEventListener('load', whenSettled, { once: true });
    }

    /* [kauyumari] A hidden doorway in the hero sigil: its code is in
       kauyumari.js and kauyumari.css, loaded only when this switch is on.
       Paused by Vinay 2026-10-15; set true to bring the doorway back. */
    var KAUYUMARI = false;
    if (KAUYUMARI) {
      window.__kauyumari = {
        root: root, reduce: reduce, heroSig: heroSig, sigWrap: sigWrap, onScroll: onScroll, onResize: onResize,
        busy: function () { return docked || flying() || handing || leaving; }   // flying, or just landed
      };
      var kCss = document.createElement('link');
      kCss.rel = 'stylesheet'; kCss.href = 'assets/css/kauyumari.css?v=202611271200';
      document.head.appendChild(kCss);
      var kJs = document.createElement('script');
      kJs.src = 'assets/js/kauyumari.js?v=202611271200'; kJs.async = true;
      document.head.appendChild(kJs);
    }
    window.__deer = { state: function () { return { docked: docked, flying: flying(), handing: handing, at: at() }; } };   // read by the check scripts
  }


  /* ---------------------------------------------------------------------
     3. Accordions — animate native <details> open and close (height,
         opacity and a 4px settle). Rapid clicks reverse from the current
         height; nothing is left with a fixed height afterwards, so resizing
         an open accordion is safe. Reduced motion: native instant toggle.
     --------------------------------------------------------------------- */
  // Some disclosures start open on wider screens only (1:1 Availability, Scope).
  // Some are simply content there (data-static-desktop: 1:1 Scope's "What it
  // is not"), not a control: open, and the label is not focusable.
  var wide = window.matchMedia('(min-width: 769px)');
  if (wide.matches) {
    document.querySelectorAll('details[data-open-desktop]').forEach(function (d) { d.open = true; });
  }
  // Crossing the breakpoint (a resize, a rotation) switches state at once,
  // without animating: open as content on wide screens, folded on phones.
  var staticSummaries = function (e) {
    document.querySelectorAll('details[data-static-desktop]').forEach(function (d) {
      var sm = d.querySelector(':scope > summary');
      if (wide.matches) { sm.setAttribute('tabindex', '-1'); sm.setAttribute('aria-disabled', 'true'); }
      else { sm.removeAttribute('tabindex'); sm.removeAttribute('aria-disabled'); }
      if (!e && !wide.matches) return;                   // first load on a phone: as authored (folded)
      if (d._acc) d._acc(wide.matches, false); else d.open = wide.matches;
    });
  };
  var ACC_MS = 444, ACC_EASE = 'cubic-bezier(.3,.7,.3,1)';   // calm, same speed open and close
  // Lists of parallel options (marked data-one-open: the 1:1 sessions and
  // immersions, the Path qualification lists) and the whole Approach
  // page keep one item open at a time. Story's "Read more" sections and the
  // reference panels stay independent on purpose.
  var setAcc = function (d, open, animate) {
    if (d._acc) d._acc(open, animate); else d.open = open;
  };
  // Opening one item closes the others in its group. An open item ABOVE the
  // tapped one closes at once, and the page is shifted once, in the same
  // frame, by exactly the height that went: the tapped line never moves.
  // (Animating that close while correcting the scroll every frame made
  // phones jerk: their scrolling runs off the main thread, so per-frame
  // corrections land a frame late and fight the browser's own anchoring.)
  // Items BELOW the tapped one cannot move it, so they still animate.
  var closeSiblings = function (d, animate) {
    var group = d.parentElement && d.closest('[data-one-open]');
    if (!group) return;
    var line = d.querySelector(':scope > summary') || d;
    var before = line.getBoundingClientRect().top, shifted = false;
    root.style.overflowAnchor = 'none';                  // one correction only: ours
    group.querySelectorAll('details.accordion').forEach(function (o) {
      if (o === d || !o.open || o.classList.contains('is-closing') || o.closest('[data-one-open]') !== group) return;
      if (o.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING) { setAcc(o, false, false); shifted = true; }
      else setAcc(o, false, animate);
    });
    if (shifted) {
      var dy = line.getBoundingClientRect().top - before;
      if (Math.abs(dy) > .5) window.scrollBy({ top: dy, behavior: 'instant' });
    }
    afterTwoFrames(function () { root.style.overflowAnchor = ''; });
  };
  document.querySelectorAll('details.accordion').forEach(function (d) {
    var summary = d.querySelector(':scope > summary');
    var body = d.querySelector(':scope > .accordion__body');
    if (!summary || !body || !body.animate) return;
    var anim = null;
    var finish = function (open) {
      anim = null;
      d.open = open;
      d.classList.remove('is-animating', 'is-closing');
      body.style.height = body.style.opacity = body.style.transform = body.style.paddingBottom = '';
    };
    d._acc = function (open, animate) {
      var isOpen = d.open && !d.classList.contains('is-closing');
      if (open === isOpen) return;
      if (!animate || reduce.matches) {
        if (anim) anim.cancel();
        finish(open);
        return;
      }
      var closing = !open;
      // A closed <details> may still report its content's box (Chrome keeps
      // layout for hidden details content), so a closed one starts at 0.
      var from = d.open ? body.getBoundingClientRect().height : 0;
      var pad = anim ? getComputedStyle(body).paddingBottom : null;
      if (anim) anim.cancel();
      var padFull = getComputedStyle(body).paddingBottom;   // resting padding
      if (pad === null) pad = d.open ? padFull : '0px';
      d.classList.add('is-animating');
      if (closing) {
        d.classList.add('is-closing');
        anim = body.animate(
          [{ height: from + 'px', paddingBottom: pad, opacity: 1, transform: 'none' },
           { height: '0px', paddingBottom: '0px', opacity: 0, transform: 'translateY(-4px)' }],
          { duration: ACC_MS, easing: ACC_EASE });
        anim.onfinish = function () { finish(false); };
      } else {
        d.classList.remove('is-closing');
        d.open = true;
        var to = body.scrollHeight;
        anim = body.animate(
          [{ height: (from || 0) + 'px', paddingBottom: pad, opacity: from ? 1 : 0, transform: from ? 'none' : 'translateY(-4px)' },
           { height: to + 'px', paddingBottom: padFull, opacity: 1, transform: 'none' }],
          { duration: ACC_MS, easing: ACC_EASE });
        anim.onfinish = function () { finish(true); };
      }
    };
    summary.addEventListener('click', function (e) {
      e.preventDefault();
      if (d.hasAttribute('data-static-desktop') && wide.matches) return;   // shown as plain content on wide screens
      var opening = !(d.open && !d.classList.contains('is-closing'));
      if (opening) closeSiblings(d, true);
      d._acc(opening, true);
    });
  });
  staticSummaries();
  if (wide.addEventListener) wide.addEventListener('change', staticSummaries);
  // A link to a session (#body … on the 1:1 page, from the homepage or from
  // within the page) opens that session's details and closes any other.
  var openForTarget = function (t, animate) {
    if (!t || !t.closest('[data-one-open]')) return;
    var d = t.matches('details.accordion') ? t : t.querySelector('details.accordion');
    if (!d || d.closest('[data-one-open]') !== t.closest('[data-one-open]')) return;
    closeSiblings(d, animate);
    setAcc(d, true, animate);
  };
  openForTarget(hashTarget(), false);
  window.addEventListener('pageshow', function (e) { if (e.persisted) openForTarget(hashTarget(), false); });
  window.addEventListener('hashchange', function () { openForTarget(hashTarget(), true); });
  // 3c. The Work (1:1): each pathway card opens its longer description in
  // the panel area below the row, one at a time; tapping the open card
  // closes it. A link to #bodywork, #breathwork or #shadow-work (the
  // homepage cards) opens that one. Without JS every panel stays visible.
  Array.prototype.forEach.call(document.querySelectorAll('[data-pathways]'), function (group) {
    var cards = Array.prototype.slice.call(group.querySelectorAll('[data-pathway]'));
    var show = function (card) {
      cards.forEach(function (c) {
        var on = c === card;
        c.setAttribute('aria-expanded', on ? 'true' : 'false');
        document.getElementById(c.getAttribute('aria-controls')).hidden = !on;
      });
    };
    var fromHash = function () {
      var t = hashTarget();
      var card = t && t.querySelector && t.querySelector('[data-pathway]');
      if (card && cards.indexOf(card) > -1) show(card);
    };
    show(null);
    fromHash();
    group.classList.add('is-ready');
    cards.forEach(function (c) {
      c.addEventListener('click', function () { show(c.getAttribute('aria-expanded') === 'true' ? null : c); });
    });
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('pageshow', function (e) { if (e.persisted) fromHash(); });
  });

  document.addEventListener('click', function (e) {           // same hash clicked again: no hashchange fires
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) openForTarget(hashTarget(), true);
  });

  /* ---------------------------------------------------------------------
     4. Reveal engine — one mechanism for the whole site. The unit is the
        readable block (a heading, a paragraph, a list, a row of buttons,
        a dropdown), not the section: each block reveals as its own top
        enters the view, so copy arrives with the scroll instead of after
        it, and nothing waits on a section above it. Blocks arriving
        together follow one another in reading order, a beat apart. Page
        openings (data-seq) keep their composed sequence; photos
        (data-reveal-img) fade once decoded. Each reveals once (.is-in).
        Nothing is hidden until root carries .motion-ready.
     --------------------------------------------------------------------- */
  var T0 = performance.now();
  if (!reduce.matches && 'IntersectionObserver' in window) {
    root.classList.add('motion-ready');
    // The blocks of each section, in reading order. Layout wrappers are
    // opened up; lists, figures, dropdowns, forms and other composed pieces
    // count as one block each.
    var KEEP = 'p,h1,h2,h3,h4,ul,ol,dl,figure,details,form,svg,a,button,.btn-row,[data-stagger],.face,.accordion-group,.metrics,.quad,.pair,.form-sent,.form-errors,.link-list,.sessions,.contact-form';
    var units = [];
    document.querySelectorAll('[data-reveal]').forEach(function (box) {
      var items = [];
      var collect = function (el, depth) {
        Array.prototype.forEach.call(el.children, function (c) {
          if (c.hasAttribute('data-reveal-img') || c.hasAttribute('data-reveal') || c.tagName === 'SCRIPT') return;
          if (depth < 4 && !c.matches(KEEP) && c.children.length > 1) collect(c, depth + 1);
          else items.push(c);
        });
      };
      collect(box, 0);
      if (!items.length) items = [box];
      items.forEach(function (it) { it.classList.add('rv-item'); units.push(it); });
      box.classList.add('rv-ready');
    });
    // Page openings: each line a beat after the one before, in reading order.
    var SEQ_STEP = 170, seqCount = 0;
    document.querySelectorAll('main section').forEach(function (sec) {
      var lines = sec.querySelectorAll('[data-seq]');
      if (lines.length && !seqCount) seqCount = lines.length;
      // A line may name its own moment (data-seq-at, ms): the homepage hero runs
      // sigil, then title, then subtitle, whatever the DOM order.
      lines.forEach(function (el, i) { el.style.setProperty('--sd', (el.hasAttribute('data-seq-at') ? +el.getAttribute('data-seq-at') : i * SEQ_STEP) + 'ms'); units.push(el); });
    });
    var OPENING_PHOTO = SEQ_STEP * Math.max(0, Math.min(seqCount, 5) - 1) + 160;  // after the last line starts (from T0)
    // Stagger index for list / grid items (capped so long lists stay calm).
    document.querySelectorAll('[data-stagger]').forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (item, i) { item.style.setProperty('--i', Math.min(i, 6)); });
    });
    var photos = Array.prototype.slice.call(document.querySelectorAll('[data-reveal-img]'));
    var BEAT = 120, MAX_BEATS = 5;
    var reveal = function (el, delay) {
      if (el.classList.contains('is-in')) return;
      if (!el.hasAttribute('data-seq')) el.style.setProperty('--cd', (delay || 0) + 'ms');
      el.dataset.inAt = Date.now() + (delay || 0);
      el.classList.add('is-in');
      // its section has begun: photos waiting on it continue
      var box = el.parentElement && el.parentElement.closest('[data-reveal]');
      if (box && !box.dataset.inAt) {
        box.dataset.inAt = el.dataset.inAt;
        if (box._onBegin) { box._onBegin.forEach(function (fn) { fn(); }); box._onBegin = null; }
      }
    };
    // Several blocks at once: top to bottom, a beat apart. One layout read.
    var revealAll = function (els) {
      els.map(function (el) { return [el.getBoundingClientRect().top, el]; })
        .sort(function (a, b) { return a[0] - b[0]; })
        .forEach(function (pair, i) { reveal(pair[1], Math.min(i, MAX_BEATS) * BEAT); });
    };
    var msOf = function (el) {
      var v = getComputedStyle(el).getPropertyValue('--rv-time').trim();
      return v ? parseFloat(v) * (/ms$/.test(v) ? 1 : 1000) : 555;
    };
    // A photo inside a revealing section waits for that section's first
    // words; a standalone photo (page openings) follows its text a beat later.
    var showPhoto = function (fig, extra) {
      if (fig.dataset.pending) return;
      fig.dataset.pending = '1';
      whenReady(fig.querySelector('img'), function () {
        var parent = fig.parentElement;
        var host = parent && (parent.closest('[data-reveal]') || parent.querySelector(':scope > [data-reveal]'));
        var go = function () { window.requestAnimationFrame(function () { reveal(fig); }); };
        var wait = 200;
        var seqs = !host && fig.closest('section') ? fig.closest('section').querySelectorAll('[data-seq]') : [];
        if (seqs.length) {
          wait = OPENING_PHOTO - (performance.now() - T0);
        } else if (host) {
          if (!host.dataset.inAt) { (host._onBegin = host._onBegin || []).push(function () { fig.dataset.pending = ''; showPhoto(fig, extra); }); return; }
          wait = msOf(host) * 0.5 - (Date.now() - Number(host.dataset.inAt));
        }
        wait = Math.max(0, wait) + (extra || 0);
        if (wait > 0) setTimeout(go, wait); else go();
      });
    };
    // One observer: a block reveals as its top passes the lower edge of the
    // view (a small margin, so it is seen to arrive, not caught mid-way).
    var pending = [];
    var done = function (el) { var i = pending.indexOf(el); if (i > -1) pending.splice(i, 1); };
    var io = new IntersectionObserver(function (entries) {
      var arriving = [];
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target); done(entry.target);
        arriving.push(entry.target);
      });
      if (arriving.length) revealAll(arriving);
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    var photoIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        showPhoto(entry.target);
        photoIO.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px 4% 0px', threshold: 0 });
    // Where the page stands now (including a scroll position the browser
    // restored): blocks above the view are shown as they are (off screen,
    // nothing is seen to change); blocks within it reveal top to bottom.
    var settleAll = function (els) {
      var inView = [];
      els.forEach(function (el) {
        if (el.classList.contains('is-in')) return;
        var r = el.getBoundingClientRect();
        if (r.bottom <= 0 && r.height) { reveal(el); io.unobserve(el); done(el); }
        else if (r.top < window.innerHeight && r.bottom > 0) { inView.push(el); io.unobserve(el); done(el); }
      });
      revealAll(inView);
    };
    var observe = function () {
      photos.forEach(function (el) { photoIO.observe(el); });
      units.forEach(function (el) { if (!el.classList.contains('is-in')) { pending.push(el); io.observe(el); } });
      settleAll(pending.slice());
      // A jump (a position the browser restores late or in steps, a jump
      // link, a long fling) settles the same way. Any scroll before the
      // visitor has touched, wheeled, pressed a key or clicked is the
      // browser placing the page. Only still-pending blocks are read.
      var lastY = window.pageYOffset, touched = false;
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
        window.addEventListener(ev, function () { touched = true; }, { once: true, passive: true });
      });
      onScroll(function () {
        if (!pending.length) return;
        var y = window.pageYOffset, jump = !touched || Math.abs(y - lastY) > window.innerHeight * 0.5;
        lastY = y;
        if (jump) settleAll(pending.slice());
        else pending.slice().forEach(function (el) {
          if (el.getBoundingClientRect().bottom <= 0) { reveal(el); io.unobserve(el); done(el); }
        });
      });
    };
    // The opening starts from one state, .assets-ready (the first screen's
    // textures and the web fonts, capped at 0.4s), then two frames so the
    // first fade is never lost in a heavy frame. The homepage hero starts at
    // once (its 420ms hold was trimmed 2026-11-27); other pages wait 180ms.
    assetsReady.then(function () {
      setTimeout(function () {
        afterTwoFrames(function () {
          T0 = performance.now();
          var seqShown = false;
          units.forEach(function (el) {   // the page opening first
            if (!el.hasAttribute('data-seq')) return;
            var r = el.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) { reveal(el); seqShown = true; }
          });
          // then everything else, as the last opening line begins
          setTimeout(observe, seqShown ? SEQ_STEP * Math.max(0, Math.min(seqCount, 5) - 1) : 0);
        });
      }, document.querySelector('.page-home') ? 0 : 180);
    });
  } else {
    document.querySelectorAll('svg').forEach(function (svg) {
      if (svg.pauseAnimations) svg.pauseAnimations();
    });
  }


  // Photographs keep their space and fade in once decoded (CSS holds them at 0).
  Array.prototype.forEach.call(document.querySelectorAll('.editorial__media img, .story__portrait img'), function (img) {
    whenReady(img, function () { img.classList.add('is-loaded'); });
  });

  // Approach graphics run only while on screen (CSS animations pause; the
  // Movement field's SMIL morph pauses too). Reduced motion: they rest.
  var graphics = document.querySelectorAll('.motion-graphic');
  if (graphics.length) {
    var setLive = function (svg, live) {
      svg.classList.toggle('is-paused', !live);
      if (svg.pauseAnimations) { if (live) svg.unpauseAnimations(); else svg.pauseAnimations(); }
    };
    graphics.forEach(function (svg) { setLive(svg, false); });
    if (!reduce.matches && 'IntersectionObserver' in window) {
      var gio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { setLive(e.target, e.isIntersecting); });
      }, { rootMargin: '10% 0px' });
      graphics.forEach(function (svg) { gio.observe(svg); });
    }
  }

  /* ---------------------------------------------------------------------
     5. Interior pages — sticky section nav scroll-spy (no-op without one).
        From 1100px the nav is a slim fixed index in the left gutter; below
        that it is a horizontal bar under the header (its height is
        --subnav-h). A section is current once its top passes the bottom of
        the sticky bars; at the very bottom the last reached section wins.
     --------------------------------------------------------------------- */
  var subnav = document.querySelector('.subnav');
  /* Phones and tablets: tuck the section bar away on scroll down, bring it back on scroll up. */
  if (subnav && window.matchMedia) {
    var narrow = window.matchMedia('(max-width: 1099.98px)'), lastY = window.scrollY;
    onScroll(function () {   // rides the page's one scroll listener
      var y = window.scrollY;
      if (!narrow.matches || y < 160) subnav.classList.remove('is-tucked');
      else if (y > lastY + 6) subnav.classList.add('is-tucked');
      else if (y < lastY - 6) subnav.classList.remove('is-tucked');
      lastY = y;
    });
  }
  var subnavLinks = document.querySelectorAll('.subnav [data-section]');
  if (subnav && subnavLinks.length) {
    var sectionIds = Array.prototype.map.call(subnavLinks, function (a) { return a.getAttribute('data-section'); });
    var sectionEls = sectionIds.map(function (id) { return document.getElementById(id); });
    var setActive = function () {
      var line = Math.max(stickyLine() + 24, window.innerHeight * 0.3);
      var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      var current = sectionIds[0];
      sectionEls.forEach(function (el, i) {
        if (!el || !el.getClientRects().length) return;   // hidden section
        var top = el.getBoundingClientRect().top;
        if (top < line || (atBottom && top < window.innerHeight * 0.6)) current = sectionIds[i];
      });
      subnavLinks.forEach(function (a) {
        var on = a.getAttribute('data-section') === current;
        if (on && a.getAttribute('aria-current') !== 'location') {
          // Keep the active item in view in the horizontally scrolling bar.
          var bar = a.closest('ul');
          if (bar && bar.scrollWidth > bar.clientWidth) {
            // Move only as far as needed to bring the active item into view.
            var pad = 20, itemL = a.parentNode.offsetLeft - bar.offsetLeft, itemR = itemL + a.offsetWidth;
            var target = null;
            if (itemL - pad < bar.scrollLeft) target = itemL - pad;
            else if (itemR + pad + 36 > bar.scrollLeft + bar.clientWidth) target = itemR + pad + 36 - bar.clientWidth;   // clear the more-arrow
            if (target !== null) {
              if (bar.scrollTo) bar.scrollTo({ left: Math.max(0, target), behavior: reduce.matches ? 'auto' : 'smooth' });
              else bar.scrollLeft = Math.max(0, target);
            }
          }
        }
        var cur = on ? 'location' : 'false';
        if (a.getAttribute('aria-current') !== cur) a.setAttribute('aria-current', cur);
      });
    };
    onScroll(setActive);
    onResize(setActive);
    setActive();

    // Phones / tablets: show when more sections sit off-screen (edge fade and
    // a brass arrow that slides the bar along); otherwise keep it plain.
    var bar = subnav.querySelector('ul');
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'subnav__more';
    more.setAttribute('aria-label', 'More sections');
    more.innerHTML = '<span aria-hidden="true">&rsaquo;</span>';
    subnav.appendChild(more);
    var markBar = function () {
      var max = bar.scrollWidth - bar.clientWidth;
      // When the chips overflow, the arrow gets its own lane (CSS): the
      // strip ends before it, so no chip ever slides underneath. The lane
      // stays while the strip overflows, so nothing shifts at the end.
      var lane = subnav.classList.contains('has-lane') ? 44 : 0;
      subnav.classList.toggle('has-lane', max + lane > 4);
      max = bar.scrollWidth - bar.clientWidth;
      subnav.classList.toggle('has-more', max > 4 && bar.scrollLeft < max - 4);
      subnav.classList.toggle('is-scrolled', bar.scrollLeft > 4);
    };
    more.addEventListener('click', function () {
      bar.scrollBy({ left: Math.round(bar.clientWidth * 0.7), behavior: reduce.matches ? 'auto' : 'smooth' });
    });
    bar.addEventListener('scroll', function () { window.requestAnimationFrame(markBar); }, { passive: true });
    onResize(markBar);
    markBar();
  }

  /* ---------------------------------------------------------------------
     6. FACE (Approach) — desktop: a centred F A C E row with the chosen
         letter's panel below; phones: a letter rail on the left, the panel
         on the right. Real disclosure buttons (aria-expanded); nothing
         is open until the visitor chooses a letter, and choosing the open
         letter closes it again. Without JS the four panels stay stacked
         and fully readable, and the rail stays hidden.
     --------------------------------------------------------------------- */
  var face = document.querySelector('[data-face]');
  if (face) {
    var rail = face.querySelector('.face__rail');
    var hint = face.querySelector('.face__hint');
    var btns = Array.prototype.slice.call(face.querySelectorAll('.face__btn'));
    var panels = btns.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
    panels.forEach(function (p, i) { p.setAttribute('role', 'region'); p.setAttribute('aria-labelledby', btns[i].id); });
    var current = -1;
    var open = function (i) {
      current = i;
      btns.forEach(function (b, k) {
        b.setAttribute('aria-expanded', k === i ? 'true' : 'false');
        panels[k].hidden = k !== i;
      });
      face.dispatchEvent(new Event('toggle'));   // round 13: beacon.js sets the shine up again for the panel now shown
    };
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { open(current === i ? -1 : i); });
      b.addEventListener('keydown', function (e) {   // arrows move between letters
        var n = btns.length, k = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') k = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') k = (i - 1 + n) % n;
        if (k !== null) { e.preventDefault(); btns[k].focus(); }
      });
    });
    rail.hidden = false;
    if (hint) hint.hidden = false;
    face.classList.add('is-js');
    open(0);   // F is open on arrival, on every screen size
  }

  /* ---------------------------------------------------------------------
     7. Form helpers. A fieldset[data-require-one] needs at least one box
        ticked (native validation message on the first box).
     --------------------------------------------------------------------- */
  document.querySelectorAll('fieldset[data-require-one]').forEach(function (set) {
    var boxes = set.querySelectorAll('input[type="checkbox"]');
    var check = function () {
      var any = Array.prototype.some.call(boxes, function (b) { return b.checked; });
      boxes[0].setCustomValidity(any ? '' : set.getAttribute('data-require-one'));
    };
    boxes.forEach(function (b) { b.addEventListener('change', check); });
    check();
  });

  // "I'm not sure yet" and the five specific areas are mutually exclusive.
  document.querySelectorAll('[data-exclusive-group]').forEach(function (group) {
    var none = group.querySelector('input[data-exclusive]');
    var boxes = group.querySelectorAll('input[type="checkbox"]');
    if (!none) return;
    boxes.forEach(function (box) {
      box.addEventListener('change', function () {
        if (!box.checked) return;
        boxes.forEach(function (other) {
          if (other !== box && (box === none || other === none)) other.checked = false;
        });
      });
    });
  });

  // Group interest: ?experience=<key> preselects that experience and
  // ?event=YYYY-MM-DD (from a listed session) travels with the enquiry.
  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) {}
  if (params) {
    var expParam = params.get('experience');
    if (expParam) {
      document.querySelectorAll('input[name="experience"]').forEach(function (r) {
        if (r.dataset.key === expParam) r.checked = true;
      });
    }
    var eventParam = params.get('event');
    var eventInput = document.getElementById('g-event');
    if (eventInput && eventParam && /^\d{4}-\d{2}-\d{2}$/.test(eventParam)) {
      eventInput.value = eventParam;
      eventInput.disabled = false;
      var note = document.getElementById('g-event-note');
      if (note) {
        var d = new Date(eventParam + 'T12:00:00Z');
        var label = isNaN(d) ? eventParam : new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
        note.querySelector('span').textContent = label;
        note.hidden = false;
      }
    }
  }

  /* ---------------------------------------------------------------------
     7a. Alignment form, one question at a time. The form stays one normal
         form (same fields, same Web3Forms submission, same validation);
         this only shows one field or fieldset per screen, with Back/Next
         and a count. Without JavaScript the whole form shows as before.
     --------------------------------------------------------------------- */
  (function () {
    var form = document.getElementById('alignment-form');
    if (!form) return;
    var steps = [];
    Array.prototype.forEach.call(form.children, function (el) {
      if (el.classList.contains('form__row')) {
        Array.prototype.forEach.call(el.children, function (c) { if (c.classList.contains('ffield')) steps.push(c); });
      } else if (el.matches('.ffield, fieldset')) steps.push(el);
    });
    if (steps.length < 2) return;
    var tail = Array.prototype.filter.call(form.children, function (el) {
      return steps.indexOf(el) < 0 && !el.classList.contains('form__row') && !el.matches('input');
    });
    form.classList.add('form--steps');
    var head = document.createElement('div');
    head.className = 'steps-head';
    head.innerHTML = '<p class="steps-count" aria-live="polite"></p><div class="steps-bar" aria-hidden="true"><i></i></div>';
    form.insertBefore(head, form.firstChild);
    var nav = document.createElement('div');
    nav.className = 'steps-nav';
    nav.innerHTML = '<button type="button" class="btn btn--outline steps-back">&larr; Back</button><button type="button" class="btn btn--solid steps-next">Next &rarr;</button>';
    form.appendChild(nav);
    var back = nav.querySelector('.steps-back'), next = nav.querySelector('.steps-next');
    var count = head.querySelector('.steps-count'), bar = head.querySelector('.steps-bar i');
    var at = 0;
    function fields(step) { return step.querySelectorAll('input:not([type="hidden"]), textarea, select'); }
    function show(n, focus) {
      at = Math.max(0, Math.min(n, steps.length - 1));
      var last = at === steps.length - 1;
      steps.forEach(function (s, k) { s.hidden = k !== at; });
      tail.forEach(function (el) { el.hidden = !last; });
      back.hidden = at === 0;
      next.hidden = last;
      count.textContent = 'Question ' + (at + 1) + ' of ' + steps.length;
      bar.style.width = (100 * at / steps.length) + '%';
      if (focus) {
        var f = fields(steps[at])[0];
        if (f) f.focus({ preventScroll: true });
        head.scrollIntoView({ block: 'nearest' });
      }
    }
    function valid() {
      var list = fields(steps[at]);
      for (var k = 0; k < list.length; k++) {
        if (!list[k].checkValidity()) { list[k].reportValidity(); return false; }
      }
      return true;
    }
    next.addEventListener('click', function () { if (valid()) show(at + 1, true); });
    back.addEventListener('click', function () { show(at - 1, true); });
    form.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
      if (at < steps.length - 1) { e.preventDefault(); if (valid()) show(at + 1, true); }
    });
    // A single choice (radio) moves on by itself, except on the last question.
    form.addEventListener('change', function (e) {
      if (e.target.type === 'radio' && at < steps.length - 1 && steps[at].contains(e.target)) {
        setTimeout(function () { if (valid()) show(at + 1, true); }, 250);
      }
    });
    // If the browser blocks submission on a hidden invalid field, jump to it.
    form.addEventListener('invalid', function (e) {
      for (var k = 0; k < steps.length; k++) { if (steps[k].contains(e.target) && k !== at) { show(k, true); break; } }
    }, true);
    show(0, false);
  })();

  /* ---------------------------------------------------------------------
     7b. Web3Forms — one submission handler for every form[data-web3]
         (Alignment Call, Group interest, Collaboration). Each form names its
         own success panel (data-sent) and error box (data-errors); its
         subject and metadata are hidden fields in the markup. Success is
         shown only when Web3Forms explicitly accepts the submission
         (HTTP OK and success === true). On any failure the entered values
         stay in place. Without fetch, the form posts normally.
     --------------------------------------------------------------------- */
  var FAIL_MSG = 'Your message did not go through. Please try again in a moment.';
  document.querySelectorAll('form[data-web3]').forEach(function (form) {
    var sent = document.getElementById(form.getAttribute('data-sent'));
    var errors = document.getElementById(form.getAttribute('data-errors'));
    var endpoint = form.getAttribute('action') || '';
    if (typeof window.fetch !== 'function' || !/web3forms\.com/.test(endpoint)) return;
    var btn = form.querySelector('button[type="submit"]');
    var label = btn ? btn.innerHTML : '';
    var restore = function (msg) {
      if (btn) { btn.disabled = false; btn.innerHTML = label; btn.style.minWidth = ''; }
      if (errors) { errors.textContent = msg; errors.hidden = false; errors.focus(); }
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();                      // native validation has already passed
      if (errors) errors.hidden = true;
      var bot = form.querySelector('input[name="botcheck"]');
      if (bot && bot.checked) return;          // honeypot: drop silently
      if (btn) { btn.style.minWidth = btn.offsetWidth + 'px'; btn.disabled = true; btn.textContent = 'Sending…'; }
      // Fields in form order. A fieldset[data-join="Label"] is sent as one
      // readable line ("Monday, Wednesday, Saturday"), not raw repeated values.
      var data = new FormData();
      var joined = [];
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.disabled || el.type === 'submit') return;
        var set = el.closest('fieldset[data-join]');
        if (set) {
          if (joined.indexOf(set) > -1) return;
          joined.push(set);
          var picked = Array.prototype.filter.call(set.querySelectorAll('input:checked'), Boolean)
            .map(function (b) { return b.value; });
          data.append(set.getAttribute('data-join'), picked.length ? picked.join(', ') : 'Not specified');
          return;
        }
        if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
        // Accept a phone number typed any way; send it without spaces, dashes or brackets.
        data.append(el.name, el.type === 'tel' ? el.value.replace(/[\s().-]/g, '') : el.value.trim());
      });
      fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: data })
        .then(function (r) {
          return r.json().catch(function () { return null; }).then(function (body) { return { ok: r.ok, body: body }; });
        })
        .then(function (res) {
          if (res.ok && res.body && res.body.success === true) {
            if (sent) {
              var first = String(data.get('name') || '').trim().split(/\s+/)[0];
              sent.querySelectorAll('[data-sent-name]').forEach(function (el) { el.textContent = first; });
              var availEl = sent.querySelector('[data-sent-availability]');
              var days = data.get('Preferred days'), time = data.get('Preferred time');
              if (availEl && days && time) { availEl.hidden = false; availEl.querySelector('span').textContent = days + ' · ' + time; }
            }
            form.hidden = true;
            if (sent) { sent.hidden = false; sent.focus(); }
          } else {
            restore((res.body && res.body.message) ? 'Your message did not go through: ' + res.body.message : FAIL_MSG);
          }
        })
        .catch(function () {
          restore('Your message did not go through. This can be a connection issue. Please try again in a moment.');
        });
    });
  });

  /* ---------------------------------------------------------------------
     8. Get in touch — no floating button. Contact lives where people
         already look: the header (a quiet last item on wide screens, the
         last line of the menu on phones) and one understated invitation
         where a page naturally ends. Any [data-contact-open] link opens a
         short chooser: a modal <dialog> (popover on wide screens, bottom sheet on phones). Escape,
         the close button or the backdrop close it; focus returns to the
         control that opened it. Without JS the links simply go to the
         Alignment Call form.
     --------------------------------------------------------------------- */
  var CHOICES = [['1:1 work', 'alignment.html'], ['Group experiences', 'group-interest.html'], ['Collaboration', 'collaborate.html'], ['Something else', 'connect.html']];
  var sheet = document.createElement('dialog');
  if (typeof sheet.showModal === 'function') {
    sheet.className = 'contact-sheet';
    sheet.setAttribute('aria-labelledby', 'contact-q');
    sheet.innerHTML = '<div class="contact-sheet__panel">' +
      '<button type="button" class="contact-sheet__close" aria-label="Close"><span aria-hidden="true">&times;</span></button>' +
      '<h2 class="contact-sheet__q" id="contact-q">What are you reaching out about?</h2>' +
      '<ul class="contact-sheet__choices">' + CHOICES.map(function (c) {
        return '<li><a href="' + new URL('../../' + c[1], cssBase).href + '">' + c[0] + ' <span aria-hidden="true">&rarr;</span></a></li>';
      }).join('') + '</ul></div>';
    document.body.appendChild(sheet);
    var opener = null, closeTimer = null;
    var openSheet = function (from) {
      if (sheet.open) return;
      clearTimeout(closeTimer);
      opener = from || document.activeElement;
      root.classList.add('contact-open');
      sheet.showModal();
      // Focus the question (not a choice), so no option looks preselected.
      var q = sheet.querySelector('#contact-q'); q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true });
      afterTwoFrames(function () { sheet.classList.add('is-shown'); });
    };
    var closeSheet = function () {
      if (!sheet.open) return;
      sheet.classList.remove('is-shown');
      var done = function () {
        sheet.close();
        root.classList.remove('contact-open');
        if (opener && document.contains(opener) && opener.focus) opener.focus();
      };
      closeTimer = setTimeout(done, reduce.matches ? 0 : 333);
    };
    sheet.addEventListener('cancel', function (e) { e.preventDefault(); closeSheet(); });   // Escape
    // Keep Tab inside the sheet in every browser (Safari's Tab skips links
    // by default, which would otherwise let focus leave a modal dialog).
    sheet.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = Array.prototype.slice.call(sheet.querySelectorAll('a[href], button'));
      var i = f.indexOf(document.activeElement);
      if (i < 0 && e.shiftKey) i = 0;          // from the question: Shift+Tab goes to the last choice
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    });
    sheet.querySelector('.contact-sheet__close').addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });   // backdrop
    // Leaving for a form, then coming back (bfcache): never return to an open sheet.
    window.addEventListener('pageshow', function () { root.classList.remove('is-leaving'); if (sheet.open) { sheet.classList.remove('is-shown'); sheet.close(); root.classList.remove('contact-open'); } });
    // Choosing an option: the sheet and page fade out, then the form opens
    // (and fades in with its own page opening).
    sheet.querySelectorAll('.contact-sheet__choices a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || reduce.matches) return;
        e.preventDefault();
        sheet.classList.remove('is-shown');
        root.classList.add('is-leaving');
        setTimeout(function () { window.location.href = a.href; }, 333);
      });
    });
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-contact-open]');
      if (!t) return;
      e.preventDefault();
      openSheet(t.closest('.nav-mobile') ? toggle : t);
    });
  }

  /* ---------------------------------------------------------------------
     8b. Next section — one quiet floating button (lower right) on the
         longer pages, that takes the visitor to the next major section
         ([data-scroll-section]) on a click: native scrollIntoView, smooth
         (immediate with reduced motion); scrolling itself is never touched.
         The destination follows the scroll. It hides once there is no
         next section (the closing section or the footer is reached), and
         while the menu or the contact chooser is open. Section positions
         are measured on load and when the layout changes, never per frame.
     --------------------------------------------------------------------- */
  var marks = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-section]'));
  if (marks.length) {
    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'next-section';
    nextBtn.setAttribute('aria-label', 'Go to next section');
    nextBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.appendChild(nextBtn);
    var tops = [], foot = document.querySelector('.site-foot'), footTop = Infinity, docH = 0, viewH = 0, line = 0, target = null;
    var measureMarks = function () {
      var y = window.pageYOffset;
      tops = marks.filter(function (el) { return el.getClientRects().length; })
        .map(function (el) { return [el.getBoundingClientRect().top + y, el]; });
      footTop = foot ? foot.getBoundingClientRect().top + y : Infinity;
      docH = document.documentElement.scrollHeight;
      viewH = window.innerHeight;
      line = stickyLine() + 12;
      updateNext();
    };
    var updateNext = function () {
      var y = window.pageYOffset, at = y + line;
      target = null;
      for (var i = 0; i < tops.length; i++) { if (tops[i][0] > at + 4) { target = tops[i][1]; break; } }
      var nearEnd = y + viewH >= Math.min(footTop, docH) - 24 || y + viewH >= docH - 4;
      nextBtn.classList.toggle('is-shown', !!target && !nearEnd);
    };
    nextBtn.addEventListener('click', function () {
      if (!target) return;
      target.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' });
    });
    onScroll(updateNext);
    onResize(measureMarks);
    window.addEventListener('load', measureMarks);
    document.addEventListener('toggle', function () { window.requestAnimationFrame(measureMarks); }, true);   // accordions change the page's length
    if ('ResizeObserver' in window) new ResizeObserver(function () { window.requestAnimationFrame(measureMarks); }).observe(document.querySelector('main') || document.body);
    measureMarks();
  }

  /* ---------------------------------------------------------------------
     9. Hash landing. The browser's own jump happens before web fonts and
        images have settled, so the target can drift. Re-land once now and
        again after fonts/load, unless the visitor has scrolled meanwhile.
        `scroll-margin-top` (site.css) keeps it clear of the sticky header.
        A target inside a closed <details> opens it first.
     --------------------------------------------------------------------- */
  function revealTarget(t) {
    for (var el = t; el; el = el.parentElement) {
      if (el.tagName === 'DETAILS') el.open = true;
    }
  }
  function land() {
    var t = hashTarget();
    if (!t) return;
    revealTarget(t);
    t.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  if (location.hash) {
    var userMoved = false;
    var stop = function () { userMoved = true; };
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
    var reland = function () { if (!userMoved) land(); };
    land();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reland);
    window.addEventListener('load', function () { reland(); setTimeout(reland, 150); });
  }
  // In-page links keep their native (smooth) scroll; only a target hidden
  // inside a closed <details> needs opening and re-landing.
  window.addEventListener('hashchange', function () {
    var t = hashTarget();
    if (t && t.closest('details:not([open])')) land();
  });
  // Home opening and header (round 19, 28 Nov). Rounds 16-18 built the reveal: on a fresh visit to Home (the
  // head script sets html.hw) a soft, uneven edge leaves the light at the deer's brow the moment the opening
  // starts; nothing of the wave is drawn. Inside it the stag emerges from a blurred mist and clears slowly
  // (his round 18 words: "it can be a bit blurred ... and then it becomes clear"), with the title and the line
  // below. Round 19 (his words: "once the sigil and the text above it appear, then create that pulse in the
  // centre of the bottom line of the header and generate that gold line. Then all of the text within the header
  // can also fade in at a similar pace to how the text was fading in" in the title and the line below): the
  // header no longer follows the edge. Once the deer is clear and the title is in, the plain gold line grows
  // from the centre of the header's line to both ends (round 20: no pulse), and then the header's words fade
  // in together at the title's pace. A scroll, a pointer or a key in the header shows everything at once.
  (function () {
    if (!root.classList.contains('hw')) return;
    var head = document.querySelector('.site-head'), inner = head && head.querySelector('.site-head__inner');
    var deer = document.querySelector('.home-hero__sigil'), mistEl = document.querySelector('.hero-sigil-mask');
    var title = document.querySelector('.home-hero h1');
    if (!inner || !deer) { root.classList.remove('hw'); return; }
    var items = Array.prototype.slice.call(head.querySelectorAll('.brand, .nav > *, .nav-toggle'));
    var heroEls = Array.prototype.slice.call(document.querySelectorAll('.hero-sigil-mask, .home-hero h1, .home-hero__trio'));
    var started = false, done = false, headOn = false, raf = 0, failT = 0, hero = [], timers = [];
    var later = function (fn, ms) { timers.push(window.setTimeout(fn, ms)); };
    /* the edge: slow lobes and finer billows, each drifting its own way (radius stays within 1 +/- .19) */
    var LOBES = [[3, .07], [5, .05], [7, .034], [11, .02], [17, .012]].map(function (l) {
      return { n: l[0], a: l[1], p: Math.random() * 6.2832, w: (Math.random() - .5) * .0016 };
    });
    var shape = function (th, t) { var s = 1; for (var i = 0; i < LOBES.length; i++) { var l = LOBES[i]; s += l.a * Math.sin(l.n * th + l.p + l.w * t); } return s; };
    var NL = 10, EDGE = .8;   // ten soft lobes; the eye reads the edge at about .8 of the outer reach
    var lobeTurn = Math.random() * 6.2832;
    var setMask = function (el, g) {
      el.style.webkitMaskImage = g; el.style.maskImage = g;
      if (g) { el.style.webkitMaskRepeat = 'no-repeat'; el.style.maskRepeat = 'no-repeat'; el.style.webkitMaskSize = '100% 100%'; el.style.maskSize = '100% 100%'; }
      else ['webkitMaskRepeat', 'maskRepeat', 'webkitMaskSize', 'maskSize'].forEach(function (p) { el.style[p] = ''; });
    };
    var f1 = function (v) { return v.toFixed(1) + 'px'; };
    // the soft reveal for one element: a core at the brow and ten lobes, each reaching the edge on its own axis
    var revealMask = function (h, R, t) {
      var parts = [], core = R * .46;
      parts.push('radial-gradient(circle ' + f1(Math.max(1, core)) + ' at ' + f1(h.x) + ' ' + f1(h.y) + ', #000 0%, #000 55%, transparent 100%)');
      for (var j = 0; j < NL; j++) {
        var th = lobeTurn + j / NL * 6.2832 + .00004 * t * (j % 2 ? 1 : -1), E = R * shape(th, t), c = E * .5, r = Math.max(1, E * .5);
        parts.push('radial-gradient(circle ' + f1(r) + ' at ' + f1(h.x + Math.cos(th) * c) + ' ' + f1(h.y + Math.sin(th) * c) + ', #000 0%, rgba(0,0,0,.85) 45%, rgba(0,0,0,.35) 75%, transparent 100%)');
      }
      return parts.join(', ');
    };
    // the header: the plain gold line from its centre to both ends, then its words
    var LINE_AT = 0, WORDS_AT = 300;   // 2 Dec (his note: faster still): words 450 -> 300 ms after the line;   // 29 Nov (his note: header "a little too slow"): words 800 -> 450 ms after the line;   // round 20 (his note: "I just wanted that simple golden line to start from the centre"): no pulse
    var headerIn = function (fast) {
      if (headOn) return; headOn = true;
      if (fast) {
        root.classList.add('hw-fast', 'hw-line');
        items.forEach(function (el) { el.style.transitionDelay = ''; el.classList.add('hw-in'); });
        return;
      }
      later(function () { root.classList.add('hw-line'); }, LINE_AT);
      // the words together, at the title's pace; a breath of order from the centre outward (at most .18 s)
      var mid = window.innerWidth / 2;
      items.forEach(function (el) {
        var r = el.getBoundingClientRect(), off = r.width ? Math.min(1, Math.abs(r.left + r.width / 2 - mid) / Math.max(1, mid)) : 0;
        el.style.transitionDelay = Math.round(off * 180) + 'ms';
      });
      later(function () { items.forEach(function (el) { el.classList.add('hw-in'); }); }, WORDS_AT);
      later(finish, WORDS_AT + 900);
    };
    var cleanup = function () {
      // the hero's own opening rules take over again only once they have reached their end (html.bc-opened)
      if (root.classList.contains('bc') && root.classList.contains('bc-op') && !root.classList.contains('bc-opened')) { window.setTimeout(cleanup, 200); return; }
      hero.forEach(function (h) { setMask(h.el, ''); });
      if (mistEl) mistEl.style.removeProperty('--bc-fm');
      // round 20 (his note: "the golden line appears for a microsecond before disappearing"): WebKit restarted the
      // line's own grow from the centre when the wave's classes left, so the whole line vanished and grew again.
      // It is held whole, with no transition, across the hand-over, then let go two frames later.
      root.classList.add('hw-settle');
      root.classList.remove('hw', 'hw-run', 'hw-fast', 'hw-line');
      items.forEach(function (el) { el.classList.remove('hw-in'); el.style.transitionDelay = ''; });
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { window.setTimeout(function () { root.classList.remove('hw-settle'); }, 50); }); });
    };
    var heroDone = false;
    var heroEnd = function () {
      if (heroDone) return; heroDone = true;
      if (raf) window.cancelAnimationFrame(raf);
      hero.forEach(function (h) { setMask(h.el, ''); });
      if (mistEl) mistEl.style.setProperty('--bc-fm', '0');
    };
    var finish = function (fast) {
      if (done) return; done = true; started = true;
      window.clearTimeout(failT);
      if (fast === true) { timers.forEach(window.clearTimeout); headOn = false; headerIn(true); }
      else headerIn(true);
      heroEnd();
      window.setTimeout(cleanup, 1600);
    };
    var go = function () {
      if (started || done) return; started = true;
      if (window.scrollY > 2) return finish(true);
      try {
        var d = deer.getBoundingClientRect(), cx = d.left + d.width / 2, cy = d.top + d.height * .5364;   // the brow's light
        if (!d.width) { cx = window.innerWidth / 2; cy = window.innerHeight * .55; }
        var dDeer = Math.max(40, Math.hypot(Math.max(cx - d.left, d.right - cx), Math.max(cy - d.top, d.bottom - cy)) * .82);   // the deer's own drawing, its corners left out
        // the pace stays the one he approved in round 18 (it was set by the far ends of the header line)
        var li = inner.getBoundingClientRect(), wide = Math.max(0, (window.innerWidth - li.width) / 2);
        var lineL = li.left - wide, lineR = li.right + wide, lineY = li.bottom - .5;
        var far = Math.max(Math.hypot(cx - lineL, cy - lineY), Math.hypot(lineR - cx, cy - lineY));
        var R1 = far / (EDGE * .8) + 30, T = Math.max(2800, Math.min(3800, 1900 + far * 2.4));
        // how far the edge must reach to have shown the title, and all of the hero
        var corner = function (r) { return Math.max(Math.hypot(r.left - cx, r.top - cy), Math.hypot(r.right - cx, r.top - cy), Math.hypot(r.left - cx, r.bottom - cy), Math.hypot(r.right - cx, r.bottom - cy)); };
        var tR = title ? corner(title.getBoundingClientRect()) : 0, allR = tR;
        heroEls.forEach(function (el) { allR = Math.max(allR, corner(el.getBoundingClientRect())); });
        if (root.classList.contains('bc-op') && !root.classList.contains('bc-whole')) {
          hero = heroEls.map(function (el) { var r = el.getBoundingClientRect(); return { el: el, x: cx - r.left, y: cy - r.top }; });
          hero.forEach(function (h) { setMask(h.el, 'radial-gradient(circle 1px at ' + f1(h.x) + ' ' + f1(h.y) + ', transparent 0%, transparent 100%)'); });
        }
        if (mistEl) mistEl.style.setProperty('--bc-fm', '1');
        root.classList.add('hw-run');
        var t0 = performance.now(), clear = 0;
        var frame = function (now) {
          if (done || heroDone) return;
          try {
            var t = now - t0, k = Math.min(1, t / T), R = R1 * Math.pow(k, 1.3), seen = R * EDGE * .81;
            hero.forEach(function (h) { setMask(h.el, revealMask(h, R, t)); });
            // the deer emerges: a soft blurred mist, clearing slowly and evenly (about 2.4 s), fully clear only once all of it is in
            var whole = Math.min(1, Math.max(0, seen * 1.01 / (dDeer * 1.05))), tc = Math.min(1, Math.max(0, (t - 200) / 2400));
            clear = Math.min(tc * tc * (3 - 2 * tc), whole);
            if (mistEl) mistEl.style.setProperty('--bc-fm', (1 - clear).toFixed(3));
            // the deer is clear and the title is in: the header's turn
            if (!headOn && clear > .4) headerIn(false);   // 2 Dec (his note: faster still): the header starts as the deer is half way to clear, without waiting for the title (was .8 and the title in)
            if (seen >= allR * 1.05 && clear >= 1) { heroEnd(); return; }
            if (k < 1) raf = window.requestAnimationFrame(frame); else heroEnd();
          } catch (e) { finish(true); }
        };
        raf = window.requestAnimationFrame(frame);
      } catch (e) { finish(true); }
    };
    // from the very beginning: the moment the opening starts (html.bc-open), or at once without it
    var begin = function () { if (root.classList.contains('bc-open') || !root.classList.contains('bc')) { go(); return true; } return false; };
    if (!begin()) {
      var mo = new MutationObserver(function () { if (begin()) mo.disconnect(); });
      mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    }
    var now = function () { if (!done) finish(true); };
    window.addEventListener('scroll', function () { if (window.scrollY > 2) now(); }, { passive: true });
    head.addEventListener('pointerenter', now); head.addEventListener('focusin', now);
    failT = window.setTimeout(now, 9000);
  }());
  window.__siteJs = true;                 // tells the inline head script site.js ran to the end (set last, so a throw anywhere above still lets its 4 s fail-open show the page)
}());
