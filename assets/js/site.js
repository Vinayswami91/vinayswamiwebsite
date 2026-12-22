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

  // Homepage: the sigil's flight, "the light goes ahead" (Vinay's pick, 3 Dec: flight 3 in blue-white, and its
  // mirror; MOTION-1 step 3, rounds/r-2026-12-03-motion/design/REPLICATION.md, moves f1 to f6). Scrolling down
  // from the top, a small blue-white point of light brightens on the deer's brow, lifts straight up between the
  // antlers and bends left in one curve to the header, a fine thread behind it. The large deer comes apart where
  // it stands (its glow first, then it dims, a little smaller and lower); where the point lands, the header's
  // small deer gathers out of it. No copy of the deer ever travels, and there are never two whole deer. Coming
  // back (scrolling to the top, or arriving on Home from another page) is the same thing backward. The leg
  // machine below is the one from deer rise 4C (28 Nov): only what is drawn from p changed.
  // Before 3 Dec: deer rise 4C, "Steady" (Vinay's pick, 28 Nov; the study is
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
    var HERO_FADE = 300, BREATH = 1.04;   // p16: no clock of its own. The flight is driven by the scroll (see "the driver" below)
    var DOCK = bez(.45, 0, .22, 1), HOME = bez(.4, 0, .2, 1);
    var sigWrap = heroSig.closest('.hero-sigil-wrap') || heroSig.parentNode;   // round 6: the deer sits in its own mask span
    root.classList.add('d4c');                       // site.css: the hero's pool and glow follow the flight in one frame
    var flyers = [];
    var makeFly = function (withPool) {
      var d = document.createElement('div'); d.className = 'deer-flight'; d.setAttribute('aria-hidden', 'true');
      if (withPool) { var pl = document.createElement('i'); pl.className = 'deer-flight__pool'; d.appendChild(pl); }
      var im = document.createElement('img'); im.alt = ''; d.appendChild(im);
      // SITE-OPT-2 (13 Dec): the copy takes the picture the hero chose from its srcset. Chrome names that choice only once the picture's first bytes are in;
      // asked earlier, this line used to fall back to the largest file (353 KB) and drop it again a moment later. Now it waits for the hero's own picture to settle.
      var pick = function () { var s = heroSig.currentSrc || heroSig.src; if (s && im.src !== s) im.src = s; };
      if (heroSig.currentSrc || heroSig.complete) pick(); else { heroSig.addEventListener('load', pick, { once: true }); heroSig.addEventListener('error', pick, { once: true }); }
      document.body.appendChild(d); flyers.push(d);
      return d;
    };
    var fly = makeFly(true), flyImg = fly.querySelector('img'), fpool = fly.querySelector('.deer-flight__pool');
    flyImg.className = '';                           // 3 Dec: the picture with its beads and brow ornament (fades first); the bead-free one under it carries the glow
    flyImg.style.position = 'relative'; flyImg.style.zIndex = '2';
    var flyNb = document.createElement('div'); flyNb.className = 'is-glow'; flyNb.style.cssText = 'position:absolute;inset:-48px;z-index:1;opacity:1'; fly.appendChild(flyNb); var flyNbIn = document.createElement('div'); flyNbIn.style.cssText = 'position:absolute;inset:48px'; flyNb.appendChild(flyNbIn);   // BACKUP-ANIM part 5 (12 Dec): the glow's box reaches 48 px past the deer; iPhone Safari cut the glow at the deer's own edges (a box in flight)   // 3 Dec f11: the bead-free deer in top-down slices (sigil-s1..s5); the group carries the glow
    var flySl = []; for (var si = 1; si <= 5; si++) { var sli = document.createElement('img'); sli.alt = ''; sli.src = 'assets/images/sigil-s' + si + '.webp?v=202612041100'; sli.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; flyNbIn.appendChild(sli); flySl.push(sli); }
    var flyLines = document.createElement('img'); flyLines.alt = ''; flyLines.className = 'deer-flight__lines'; flyLines.src = 'assets/images/sigil-lines.webp?v=202612041100'; flyLines.style.zIndex = '3'; fly.appendChild(flyLines); var flyLinesR = document.createElement('img'); flyLinesR.alt = ''; flyLinesR.className = 'deer-flight__lines'; flyLinesR.src = 'assets/images/sigil-lines-r.webp?v=202612041100'; flyLinesR.style.zIndex = '3'; fly.appendChild(flyLinesR);   // 3 Dec: the deer thinned to pale line, for the moment it comes apart
    var flyRing = document.createElement('img'); flyRing.alt = ''; flyRing.src = 'assets/images/sigil-ring.webp?v=202612041200'; flyRing.style.cssText = 'position:absolute;left:37.5%;top:41.31%;width:25%;height:24.31%;z-index:3'; fly.appendChild(flyRing);   // 3 Dec f17: the real brow disc (ring, rays, dark centre) stays until it fades, so no hole shows
    // 3 Dec (MOTION-1 part 7): the erase map. The big deer comes apart the way the clip does, branch by branch from the tips
    // inward, the muzzle and cheeks before the two eye lines (tools/mk-erase-map.mjs writes assets/images/sigil-erase.webp:
    // when each spot is gone, in the clip's seconds). A tiny WebGL program draws the hero's own picture through it, every frame
    // of a flight, from the flight's own clock (so it plays forward going up and backward coming home). No WebGL or a late map:
    // the slices below, as before.
    var ec = null, ecMap = null;
    if (!((window.navigator.connection && window.navigator.connection.saveData) || (window.navigator.deviceMemory && window.navigator.deviceMemory <= 2))) { ecMap = new Image(); ecMap.src = 'assets/images/sigil-flow.png?v=202612092200p22e'; }
    // p13b: one drawing program for both bodies. The large deer and the small header deer are drawn through the same flow map:
    // light runs along the lines toward the brow, the dark fills leave as it passes, then the lit lines draw into the brow.
    // r 0 = whole, in colour; r .6 = gone. z = size about the brow (drawn inside the program with mipmaps, so shrinking never shimmers).
    // p20 (his note 5: "it starts to shrink before it has turned", "more like the opening", "too quick"): the way out is the opening backward. As r rises:
    // the gems go out first, toward the brow (gem, ga); the colour drains and every line turns to pale light, tips first (run, by r .25); only then do the lit
    // lines draw into the brow (a, from r .2 to .6). Falling r plays it the other way: lines, then colour, then gems, as the opening does.
    var pot = function (src, n) { var c = document.createElement('canvas'); c.width = n; c.height = n; c.getContext('2d').drawImage(src, 0, 0, n, n); return c; };
    var mkEc = function (img, w, h, host) {
      try {
        var dpr = Math.min(w > 200 ? 2 : 3, window.devicePixelRatio || 1), cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (!gl) return null;
        var sh = function (type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('ec shader'); return o; };
        var pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D d,m;uniform float r,z,k,j;varying vec2 v;void main(){vec2 b=vec2(.5,.4636);vec2 u=b+(v-b)/z;vec4 c=texture2D(d,u);vec4 mm=texture2D(m,u);float g=mm.g;float lum=dot(c.rgb,vec3(.3,.55,.15))/max(c.a,.01);float ln=smoothstep(.3,.5,lum);float dr=clamp(length((u-b)*vec2(1.,' + (h / w).toFixed(4) + '))/.6,0.,1.);float od=mix(g,dr,k);float gm=.26+.3*(1.-od)+.03*ln;float a=1.-smoothstep(gm-.06,gm+.006,r);float lo=.03+.12*(1.-od);float run=smoothstep(lo,lo+.1,r);float rim=smoothstep(gm-.13,gm-.006,r)*a;float fa=mix(1.-run,1.,ln);float gem=smoothstep(.3,.7,mm.b)*j;float gq=.02+.1*(1.-dr);float ga=1.-smoothstep(gq,gq+.045,r);float gf=smoothstep(gq-.012,gq+.01,r)*ga;vec3 q=mix(c.rgb,vec3(.82,.93,1.)*c.a,max(rim*.85,run*.8*ln));vec4 o=(vec4(q*(1.+1.5*rim*rim+1.4*gf*gem),c.a)+vec4(.5,.76,1.,1.)*c.a*rim*rim*.3)*a*mix(fa,ga,gem);o=min(o,1.);o.a=max(o.a,max(o.r,max(o.g,o.b)));gl_FragColor=o*(step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.));}'));
        gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('ec link'); gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        var tex = function (unit, src, pre) {
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre ? 1 : 0);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        };
        var big = cv.width > 300;
        tex(0, pot(img, big ? 1024 : 256), true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); tex(1, pot(ecMap, big ? 512 : 128), false);
        gl.uniform1i(gl.getUniformLocation(pr, 'd'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'm'), 1);
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0);
        if (gl.getError()) throw new Error('ec gl');
        cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
        host.appendChild(cv);
        var o = { gl: gl, cv: cv, r: gl.getUniformLocation(pr, 'r'), z: gl.getUniformLocation(pr, 'z'), k: gl.getUniformLocation(pr, 'k'), j: gl.getUniformLocation(pr, 'j'), lr: -1, lz: -1, lk: -1, lj: -1, w: w };
        o.draw = function (r, z, k, j) { k = k || 0; j = j === undefined ? 1 - k : j; if (r === o.lr && z === o.lz && k === o.lk && j === o.lj) return; o.lr = r; o.lz = z; o.lk = k; o.lj = j; gl.uniform1f(o.j, j); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(o.r, r); gl.uniform1f(o.z, z); gl.uniform1f(o.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
        return o;
      } catch (err) { return null; }
    };
    var es = null;                                    // the small header deer, drawn the same way
    var ecMake = function () {
      if (ec || !ecMap || !ecMap.complete || !ecMap.naturalWidth || !heroSig.complete || !heroSig.naturalWidth || !g) return ec;
      ec = mkEc(heroSig, g.w, g.h, flyNbIn);
      if (!ec) return null;
      [flyImg, flyRing, flyLines, flyLinesR].concat(flySl).forEach(function (el) { el.style.display = 'none'; });
      fly.style.webkitMaskImage = 'none'; fly.style.maskImage = 'none';
      if (!es && brandImg.complete && brandImg.naturalWidth) { es = mkEc(brandImg, g.sw, g.sh, smIn); if (es) flySm.style.display = 'none'; }
      return ec;
    };
    var smR = function (pr) { return .6 * (1 - sm(.72, .95, .055 + .945 * pr)); };   // the small deer blooms out of the light as it lands
    // p21e (his note, 7 Dec late: on the way back "it needs to reform normally with all of the parts of the deer reforming, not copying the initial openings layered reveal of the gems"):
    // in the shader the jewel lines are a class of their own only while j is 1 (the way out: they leave first). On the way home and on a turn (j 0) they are ordinary ink and redraw with everything else.
    var ecDraw = function (rs, st) {
      if (!ec) return;
      if (st) {                                       // p15, the way home: the small deer melts into its light; the big deer redraws in place, outward from the brow
        var h = 1 - rs, q = cl((h - .56) / .4), qe = .1 * cl(q / .04) + .9 * q;   // p21: the redraw begins a moment before the light has come to rest (overlap, never a gap)   // p20 (Codex): the seed at the brow ramps in over the first 4% instead of popping (the new shader made the old step visible)
           // starts as the light reaches the brow (lamH 0 at h .6), at the centre's own threshold, then grows at an even pace
        ec.draw(.62 * (1 - qe), .6 + .4 * (1 - (1 - q) * (1 - q)), 1); if (es) es.draw(.6 * sm(0, .15, h), 1, 0); return;   // p18 (his note 3): it grows out of the centre of the forehead, outward, as it redraws
      }
      var m = fl && fl.mv !== undefined ? fl.mv : rs, zx = cl(m / MG), zs = cl((zx - .15) / .85), E = .25 * zx + .75 * zs * zs * (3 - 2 * zs);   // p20: size follows the light. Both start with the first pixel of scroll, but by the time it is clearly smaller it is all light
      ec.draw(Math.min(1, .04 * sm(0, .06, m) + m * .58 / MG), 1 - .58 * E, fl && fl.k || 0, fl && fl.j !== undefined ? fl.j : undefined); if (es) es.draw(smR(rs), 1, 0); };   // p18 (his note 2): the melt shows from the first pixel of scroll, as the shrinking starts; m is the melt (see frame: it holds back on the way home)
    // 3 Dec: the point of light, the small deer that gathers in the header, and the spray it gathers from
    var mk = function (cls, html) { var d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); if (html) d.innerHTML = html; document.body.appendChild(d); return d; };
    var nv = window.navigator, lite = (nv.connection && nv.connection.saveData) || (nv.deviceMemory && nv.deviceMemory <= 2) || (nv.hardwareConcurrency && nv.hardwareConcurrency <= 2);   // the light grade: no tail, a plain fade
    var spray = mk('lf-spray'), smBox = mk('lf-sm'), flySm = document.createElement('img');
    var smGlow = document.createElement('div'), smIn = document.createElement('div'); smGlow.style.cssText = 'position:absolute;inset:-48px'; smIn.style.cssText = 'position:absolute;inset:48px'; smGlow.appendChild(smIn); smBox.appendChild(smGlow);   // part 5: the small deer's glow on a padded box too
    flySm.alt = ''; flySm.src = brandImg.currentSrc || brandImg.src; smIn.appendChild(flySm);   // the header's own picture
    var extras = [spray, smBox];
    // p16: the light and its tail are drawn on one small canvas, every frame, at unrounded positions (soft, never stepped).
    // It covers only the box between the landing point and the brow's resting place.
    var lc = null;
    var lcMake = function () {
      if (!g) return null;
      var m = 90, x0 = Math.max(0, Math.min(g.mx, g.hx) - m), x1 = Math.min(window.innerWidth, Math.max(g.mx, g.hx) + m), ya = Math.max(0, g.my - m), yb = Math.min(window.innerHeight, Math.max(g.by, g.my + 200) + m);
      var dpr = Math.min(window.devicePixelRatio || 1, 2), w = x1 - x0, h = yb - ya;
      if (w < 8 || h < 8) return null;
      if (!lc) {
        var cv = document.createElement('canvas'); cv.className = 'lf-cv'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
        var sp = document.createElement('canvas'); sp.width = 256; sp.height = 256; var sx = sp.getContext('2d'), sg = sx.createRadialGradient(128, 128, 0, 128, 128, 128);
        [[0, '250,253,255,1'], [.055, '244,251,255,1'], [.085, '196,230,255,.9'], [.14, '140,200,255,.42'], [.26, '96,164,255,.24'], [.48, '64,128,230,.11'], [1, '64,128,230,0']].forEach(function (c) { sg.addColorStop(c[0], 'rgba(' + c[1] + ')'); });
        sx.fillStyle = sg; sx.fillRect(0, 0, 256, 256);
        var pg = document.createElement('canvas'); pg.className = 'lf-pg'; pg.setAttribute('aria-hidden', 'true'); pg.width = 256; pg.height = 256; pg.getContext('2d').drawImage(sp, 0, 0); pg.style.cssText = 'position:absolute;left:0;top:0;width:160px;height:160px;z-index:62;pointer-events:none;opacity:0;will-change:transform,opacity'; document.body.appendChild(pg);   // p21: the same light, on the page (see drawLight)
        lc = { cv: cv, cx: cv.getContext('2d'), sp: sp, pg: pg };
      }
      if (lc.w !== w || lc.h !== h || lc.dpr !== dpr) { lc.cv.width = Math.ceil(w * dpr); lc.cv.height = Math.ceil(h * dpr); lc.cv.style.width = w + 'px'; lc.cv.style.height = h + 'px'; lc.w = w; lc.h = h; lc.dpr = dpr; }
      lc.cv.style.left = x0 + 'px'; lc.cv.style.top = ya + 'px'; lc.x0 = x0; lc.y0 = ya;
      return lc;
    };

    var g = null, docked = false, handing = false, leaving = false;
    var WARM = '.004';
    var measure = function () {
      var hw = heroSig.offsetWidth, hh = heroSig.offsetHeight, mw = brandImg.offsetWidth, mh = brandImg.offsetHeight;
      if (!hw || !hh || !mw) return false;
      var h = heroSig.getBoundingClientRect(), m = brandImg.getBoundingClientRect();   // centres: a breath (scale) never moves them
      smBox.style.width = mw + 'px'; smBox.style.height = mh + 'px';
      g = { w: hw, h: hh, sw: mw, sh: mh, hx: h.left + h.width / 2, hy: h.top + h.height / 2, mx: m.left + m.width / 2, my: m.top + m.height / 2, hb: siteHead ? siteHead.getBoundingClientRect().bottom : m.bottom + 12, k: mw / hw,
            ns: Math.max(0, brandName.offsetLeft - brandImg.parentNode.offsetLeft) };   // how far the name sits left while the sigil is away (offsets ignore its transform)
      g.py = g.hy + window.scrollY;                   // p16: the deer's centre on the page; the copy sits there and scrolls with the page
      g.by = g.py + hh * .0364;                       // the brow: 53.64% down the deer (its height on screen with the page at the top)
      g.S = Math.max(240, Math.min(.85 * window.innerHeight, 1.1 * (g.by - g.my)));   // the scroll span of one whole flight (p19, his note 3: about 1.4 times longer, so the light travels slower than the scroll)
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

    // ---- p16, the driver. One number, p (0 = the deer whole in the hero, 1 = the small deer in the header), follows the scroll:
    // the scroll event moves the target pt; each frame p goes after pt; everything drawn is read from p. Nothing runs on a clock
    // of its own, so the flight goes with the finger. When the finger rests part-way, the flight finishes by itself.
    var p = 0, pt = 0, pe = 0, fl = null, auto = null, y0 = window.scrollY, lastScroll = 0, touchUp = 0, fingers = 0, rafOn = false, lastT = 0, trail = [], motes = [], pv = 0, light = { x: 0, y: 0, on: 0 };
    var breathA = null, heroA = null, b0 = 1, lastW = window.innerWidth, doneCb = null;
    var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
    var sm = function (a, b, x) { if (x === undefined) return 0; var t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    var lin = function (tb, x) { if (x <= tb[0][0]) return tb[0][1]; for (var q = 1; q < tb.length; q++) if (x <= tb[q][0]) return tb[q - 1][1] + (tb[q][1] - tb[q - 1][1]) * (x - tb[q - 1][0]) / (tb[q][0] - tb[q - 1][0]); return tb[tb.length - 1][1]; };
    var kill = function (a) { if (a) { a.onfinish = null; a.cancel(); } };
    ['touchstart', 'touchend', 'touchcancel'].forEach(function (ev) {
      window.addEventListener(ev, function (e) { fingers = e.touches ? e.touches.length : 0; if (!fingers) lastScroll = touchUp = performance.now(); }, { passive: true, capture: true });
    });
    var finish = function () { var cb = doneCb; doneCb = null; if (cb) cb(); };
    var place = function () { if (g) fly.style.transform = 'translate3d(' + (g.hx - g.w / 2).toFixed(2) + 'px,' + (g.py - g.h / 2).toFixed(2) + 'px,0)'; };   // the copy lies on the hero deer's own box, in page coordinates
    var stopFl = function () {
      if (fl) { fl.anims.forEach(kill); fl = null; }
      auto = null; trail.length = 0; motes.length = 0; pv = 0; light.on = 0;
      if (lc) { lc.cv.style.display = 'none'; lc.pg.style.opacity = '0'; }
    };
    // at rest, with nothing moving
    var rest = function (d) {
      stopFl(); p = pt = pe = d ? 1 : 0; b0 = 1; y0 = window.scrollY;
      fly.style.opacity = WARM; extras.forEach(function (el) { el.style.opacity = '0'; });   // kept drawn, unseen, so the next flight starts on its first frame
      place(); if (ec) { ec.lr = -1; ecDraw(p, 0); }
      kill(heroA); heroA = null;
      heroSig.style.opacity = d ? '0' : '';
      brandImg.style.opacity = d ? '1' : '0';
      brandName.style.opacity = '1';
      brandName.style.transform = d || !g ? '' : 'translateX(' + (-g.ns) + 'px)';   // 2 Dec (his ask, as on 6 Oct): the name sits fully left until the sigil comes
      sigWrap.style.setProperty('--glow-o', d ? '0' : '1');
    };
    // ---- p21, ONE PULSE. One beat = 950 ms (a calm heartbeat). Every time in the journey is a beat halved or doubled; the opening's table (RM) is on the same beat.
    //   out / home: the shortest the lead may take for a whole journey (a fling still shows a whole story; coming home is an arrival, so half a beat more)
    //   follow: how long the light takes to agree with the hand (a spring with no bounce); wait: how long after the last scroll before it finishes by itself
    //   self: a whole journey when it runs by itself (a rest part-way, a page change); reform: the deer whole again after a turn-back; land: the swell's release; tail: the thread behind the light
    //   wake: an answer to a touch (the only thing quicker than a quarter-beat: an answer is not a movement)
    var BEAT = 950, JT = { out: BEAT, home: 1.5 * BEAT, follow: BEAT / 2, wait: BEAT / 4, self: 2 * BEAT, reform: BEAT, land: BEAT, tail: BEAT / 2, wake: BEAT / 8 };
    // Travel: the curve of anything that moves along a line. Still at both ends (speed and its change both start from nothing), an even pace through the middle 40%.
    var trv = function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; var a = .3, f = function (u) { return (u / 2 - a / 6.2832 * Math.sin(3.1416 * u / a)) / (1 - a); }; return x < a ? f(x) : x > 1 - a ? 1 - f(1 - x) : (x - a / 2) / (1 - a); };
    var after = null, landSt = 0;
    var arrive = function (d) {
      rest(d);
      kill(after); after = null;
      // p21 (measured: two animations wrote the small deer's size at once, and it jumped from 1.25 to 1 in one frame): every arrival ends on ONE swell and release, one beat long, with one owner.
      // After a flight from the hero the small deer lands swollen and haloed (the flight grew it), so this is the release; the hold is the spring's own soft last moment, not a timer.
      if (d && !handing && !landSt && brandImg.animate) after = brandImg.animate([
        { transform: 'scale(1.25)', filter: 'brightness(1.3) drop-shadow(0 0 10px rgba(110,180,255,.8))' },
        { transform: 'none', filter: 'brightness(1) drop-shadow(0 0 0px rgba(110,180,255,0))' }], { duration: JT.land, easing: 'cubic-bezier(.35,0,.25,1)' });
      if (d && !handing) {
        hzLit(true);                                 // the header's light and line (they came as the light landed; this is for an arrival with no flight before it)
        kill(breathA); breathA = null;
        if (!after) breathA = brandImg.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + BREATH + ')', offset: .4 }, { transform: 'scale(1)' }], { duration: JT.land, easing: 'cubic-bezier(.445,.05,.55,.95)' });   // back in the header after a turn: the same one beat, small
      }
      finish(); guard();
    };
    // no flight at all: Reduce Motion, a hidden tab, a changed window width, the browser placing the page
    var hard = function (d) {
      rest(d);
      kill(after); after = null;
      kill(breathA); breathA = null;
      if (!handing) hzLit(d);
      finish();
    };
    var TA = JT.tail;   // how long the tail stays: half a beat (p19: 520)
    var MG = .5;    // p20 (his note 5, "too quick"): how far into a flight the large deer is wholly gone (was .42)
    var lamH = function (h) { return 1 - trv((h - .12) / .48); };   // p21 (measured: it went 1346, 575, 0 px/s in three frames at the brow): Travel, so it slows to rest on the forehead   // home: where the light is on its line (1 = the header, 0 = the brow)
    var ppOf = function (pr) { return ec ? .055 + .945 * pr : lin([[0, 0], [.34, .02], [.46, .075], [1, 1]], pr); };   // the light's clock (without the drawing program it waits for the deer to gather)
    // A flight begins: leaving rest. What is drawn is laid out once, for every p, as paused animations; the frame below moves them.
    // Style: from the hero the "up" set; from the header the "home" set (the big deer redraws outward from its brow). A turn
    // part-way keeps the set it began with and plays it the other way, so nothing jumps.
    var start = function (toDock) {
      if (!measure()) return false;
      if (ec && ec.w !== g.w) { var oc = ec.cv; if (oc.parentNode) oc.parentNode.removeChild(oc); ec = null; }   // a new width: a new canvas at the new size
      ecMake();
      var st = !toDock && ec && !lite ? 1 : 0, hm = st === 1, sO = 1, homeFade = null;
      if (ec) { ec.lr = -1; ecDraw(p, st); }          // p12: the copy is drawn before its first frame (no blank frame)
      place();
      if (toDock) {                                  // leaving home: the copy takes over in the same frame, exactly where the deer stands
        // Scrolled during the hero's opening: the hero fades out from where it is
        // (site.css, 500 ms) and the copy fades in from the same strength.
        sO = Math.min(+getComputedStyle(sigWrap).opacity, +getComputedStyle(heroSig).opacity);
        sigWrap.style.transition = 'none'; sigWrap.classList.add('is-in');   // the hero's own opening completes underneath
        heroSig.style.opacity = '0'; sigWrap.style.setProperty('--glow-o', '0');
        kill(heroA); heroA = null;
      } else {                                       // leaving the header: carry the small deer's breath so nothing steps
        var m = getComputedStyle(brandImg).transform; b0 = m && m !== 'none' ? parseFloat(m.split('(')[1]) || 1 : 1;
        kill(breathA); breathA = null; kill(after); after = null; brandImg.style.opacity = '0';
        hzLit(false);                                // its light goes with it
      }
      // What is drawn, all from p (the clip flight-3d.mp4, measured every 1/8 s, is where these windows come from):
      //   the point brightens on the brow, lifts, bends left and lands (the canvas, drawLight)
      //   the large deer comes apart in place: its glow first, then the lines draw in toward the brow (ecDraw)
      //   the small deer gathers at the landing, out of the light
      var N = 60, kNb = [[], [], [], [], []], kLr = [], kT = [], kB = [], kL = [], kG = [], kR = [], kC = [], kN = [], kS = [], kSg = [], kY = [];
      var rp = function (r) { return (r - .3) / 3.1; };
      var box = function (q, w, h, sc) { return 'translate3d(' + (q.x - w / 2).toFixed(2) + 'px,' + (q.y - h / 2).toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')'; };
      var land = { x: g.mx, y: g.my };
      for (var i = 0; i <= N; i++) {
        var s = i / N, pr = s, pp = ppOf(pr), h = 1 - pr;
        var pd = Math.min(1, pr / .5), rs = pd * 3.1 + .3;   // the deer's own pieces (fallbacks) on the deer's quicker clock, in the clip's seconds
        if (!lite && !ec) {                           // (no erase map) top-down: tips first, the crown sinks, the face stays; ears narrow in; the muzzle goes before the eyes
          var mo1 = -1.2, mo3 = -.45 - .25 * sm(1.7, 2.3, rs), hw = .85 - .35 * sm(1.7, 2.3, rs);
          var ms = '200% 250%, ' + (hw * 2 / .76 * 100).toFixed(1) + '% 200%, 200% 250%', mp = '50% ' + (-mo1 / 1.5 * 100).toFixed(2) + '%, 50% 50%, 50% ' + (-mo3 / 1.5 * 100).toFixed(2) + '%';
          kT.push({ maskSize: ms, webkitMaskSize: ms, maskPosition: mp, webkitMaskPosition: mp, offset: s }); }
        var fm = lite ? 1 - sm(.24, .78, pd) : 1 - sm(rp(2.2), rp(2.8), pd);
        kB.push({ opacity: hm ? (lite ? fm : 1 - sm(rp(1.2), rp(2.3), pd)) : (lite ? fm : 1) * (1 - sm(rp(.5), rp(1.15), pd)), offset: s });   // p21f (L19): on the way home the beads come back WITH the rest of the deer, not after it   // the picture with beads and brow rays: drains first
        for (var q = 0; q < 5; q++) kNb[q].push({ opacity: lite ? fm : q < 4 ? 1 - sm(rp(1.2 + .2 * q), rp(1.5 + .2 * q), pd) : 1 - sm(rp(1.9), rp(2.4), pd), offset: s });   // slice q fades top-down; the remnant (ears, face, eyes) last
        kLr.push({ opacity: lite ? 0 : .75 * sm(rp(1.8), rp(2.1), pd) * (1 - sm(rp(2.2), rp(2.55), pd)), offset: s });
        kL.push({ opacity: 0, offset: s });
        var bu = sm(0, .07, pr) * (1 - sm(.1, .3, pr)), be = sm(.8, .9, h) * (1 - sm(.92, 1, h));   // p15: a breath before it leaves; a breath as it is whole again
        if (hm) kC.push({ filter: 'saturate(1) brightness(' + (1 + .14 * be).toFixed(3) + ') drop-shadow(0 0 7px rgba(var(--glow-blue),' + (.4 * sm(.6, .95, h) + .2 * be).toFixed(3) + '))', offset: s });
        else kC.push({ filter: 'saturate(' + (1 - (ec ? 0 : .6) * sm(rp(1.3), rp(2.3), pd)).toFixed(3) + ') brightness(' + (1 + (ec ? .18 * bu : 0) - (ec ? 0 : .12) * sm(rp(1.3), rp(2.3), pd)).toFixed(3) + ') drop-shadow(0 0 7px rgba(var(--glow-blue),' + (.4 * (1 - .7 * sm(rp(1.3), rp(2.3), pd)) + (ec ? .35 * bu : 0)).toFixed(3) + '))', offset: s });
        kR.push({ opacity: 1 - sm(rp(1.4), rp(2.3), pd), offset: s });
        kG.push({ opacity: hm ? sm(.86, 1, h) : ec ? 1 - sm(0, .14, pr) : 1 - sm(rp(1.2), rp(2.0), pd), offset: s });
        if (hm) {
          kS.push({ transform: box(land, g.sw, g.sh, (1 + .12 * sm(0, .1, h)) * (1 + (b0 - 1) * (1 - cl(h / .15)))), opacity: 1 - sm(.14, .18, h), offset: s }); kSg.push({ filter: 'brightness(' + (1 + .5 * sm(0, .1, h)).toFixed(3) + ') drop-shadow(0 0 ' + (10 * sm(0, .1, h)).toFixed(1) + 'px rgba(110,180,255,' + (.9 * sm(0, .1, h)).toFixed(3) + '))', offset: s });
          kY.push({ transform: box(land, 64, 64, .9 + .7 * sm(0, .2, h)), opacity: sm(0, .06, h) * (1 - sm(.12, .24, h)), offset: s });
        } else {
          kS.push({ transform: box(land, g.sw, g.sh, (es ? 1 + .25 * sm(.74, .97, pp) : .4 + .85 * sm(.774, .97, pp)) * (1 + (b0 - 1) * cl((pp - .85) / .15))), opacity: es ? sm(.69, .72, pp) : sm(.77, .86, pp), offset: s }); kSg.push({ filter: 'brightness(' + (1.5 - .2 * sm(.8, 1, pp)).toFixed(3) + ') drop-shadow(0 0 ' + (12 - 2 * sm(.85, 1, pp)).toFixed(1) + 'px rgba(110,180,255,' + (.9 - .1 * sm(.88, 1, pp)).toFixed(3) + '))', offset: s });   // p10 f36: it keeps growing (to 1.25) and keeps its halo; arrive() lets both settle
          kY.push({ transform: box(land, 64, 64, .5 + 1.1 * sm(.72, .9, pp)), opacity: sm(.72, .79, pp) * (1 - .55 * sm(.86, 1, pp)), offset: s });
        }
        kN.push({ transform: 'translateX(' + (-g.ns * (hm ? sm(.04, .34, h) : 1 - sm(.6, .97, pp))).toFixed(2) + 'px)', offset: s });   // the name steps right as the sigil lands
      }
      var held = function (el, kf) { var a = el.animate(kf, { duration: 1000, easing: 'linear', fill: 'both' }); a.pause(); a.currentTime = p * 1000; return a; };   // paused: only p moves it
      var anims = ec ? [] : [held(flyImg, kB), held(flySl[0], kNb[0]), held(flySl[1], kNb[1]), held(flySl[2], kNb[2]), held(flySl[3], kNb[3]), held(flySl[4], kNb[4]), held(flyLines, kL), held(flyLinesR, kLr), held(flyRing, kR)];
      if (kT.length) anims.push(held(fly, kT));
      anims = anims.concat([held(fpool, kG), held(flyNb, kC), held(smBox, kS), held(smGlow, kSg), held(spray, kY), held(brandName, kN)]);
      if (sO < .99) {                                // scrolled during the opening: the copy comes up from the hero's strength as p moves (held, so a turn turns it back)
        var kF = []; for (var f = 0; f <= N; f++) kF.push({ opacity: sO + (1 - sO) * sm(0, .12, f / N), offset: f / N });
        var fA = held(fly, kF); anims.push(fA);
        // PHONE-BUGS-3 (his phone, 13 Dec: swipe down just after the opening, then back up, and "the sigil suddenly appears fully drawn"). sO is read from the hero's own picture,
        // which the drawn opening keeps hidden (html.rm: its clip carries the deer), so it was 0 and the copy faded to nothing as it came home, then the hero snapped in whole.
        // Coming home the hero is whole at the end, so from the turn on the copy grows to full strength instead of retracing the fade-in.
        homeFade = function (p0) {
          var o0 = sO + (1 - sO) * sm(0, .12, p0), i = anims.indexOf(fA); if (i < 0) return;
          var kH = []; for (var f = 0; f <= N; f++) { var x = f / N; kH.push({ opacity: x >= p0 ? sO + (1 - sO) * sm(0, .12, x) : o0 + (1 - o0) * sm(0, 1, 1 - x / p0), offset: x }); }
          kill(fA); anims[i] = held(fly, kH);
        };
      }
      fly.style.opacity = '1'; extras.forEach(function (el) { el.style.opacity = '1'; });
      pe = p; fl = { st: st, m: p, hz: toDock ? 0 : -1, anims: anims, homeFade: homeFade, geo: { b: Math.random() * 2 - 1, w: .5 + .5 * Math.random(), ph: Math.random() * 6.2832 } };   // a little chance in each flight's line
      trail.length = 0; motes.length = 0;
      if (lcMake()) lc.cv.style.display = 'block';
      return true;
    };
    // the light: where it is for this p, and its tail (the places it has just been)
    var drawLight = function (now) {
      var hm = fl.st === 1, G = fl.geo, h = 1 - p, pp = ppOf(p), lam, sc, op, ta;
      if (hm) {                                       // home: it leaves the header downward and comes to the brow from the side
        lam = lamH(h);
        sc = .66 * (.55 + .45 * sm(.02, .14, h)) * (1 + .7 * sm(.5, .62, h) * (1 - sm(.66, .9, h)));
        op = sm(0, .05, h) * (1 - sm(.8, .96, h)); ta = sm(.15, .22, h) * (1 - sm(.56, .66, h));
      } else {                                        // up: it lifts off the brow, then bends across to the landing
        lam = ec ? trv((p - .08) / .75) : trv((pp - .05) / .78);   // p21: Travel, both ways (still at the brow, even through the middle, still at the landing). Without the drawing program the light waits for the deer to gather, on the same clock as its opacity
        sc = (.66 + .1 * sm(.02, .1, pp)) * (1 + .5 * sm(.03, .1, pp) * (1 - sm(.35, .6, pp))) * (es ? 1 - .45 * sm(.76, .93, pp) : 1);
        op = ec ? Math.max(sm(0, .035, p), pe > p ? sm(0, .06, pe) : 0, fl.dn && fl.mv !== undefined ? sm(0, .25, fl.mv) : 0) * (1 - sm(.8, .93, pp)) : sm(.02, .075, pp) * (1 - sm(.75, .81, pp)); ta = sm(.07, .11, pp) * (1 - sm(.76, .84, pp));
      }
      var env = Math.sin(3.1416 * lam);                // none of the chance or the float at either end
// p20 (his note 4, the bug: after several small scrolls "the ball of light starts below the sun"): the old line never let the light start higher than a quarter of the way down from the
      // header, so once the page had carried the forehead above that, the light began below it (up to 73 px, small20.mjs). Now it starts on the forehead itself wherever that is,
      // and only stops at the header's own lower edge. On the forehead it moves with the deer exactly (the soft following of p19 only takes over once it has left).
      var sT = window.scrollY, sS = fl.sy === undefined ? sT : fl.sy, bw = g.by - (sT + (sS - sT) * sm(0, .3, lam)), fb = g.hb + 12, ad = bw - fb, ax = g.hx;
      // p21g (21e's note, measured at a hand's speeds with flick21g.mjs): the 14 px floor is crossed in less than one frame at a fling, so a light riding the forehead up at 2100 px/s
      // stopped dead under the header in two frames. The floor now reaches as far down as the brow travels in FT ms (never less than before), so the light always takes about
      // that long to come to rest, whatever the speed; the reach rises at once with the brow's speed and falls back slowly, so it never steps.
      var FT = 60, fDt = fl.fT === undefined ? 0 : Math.min(50, Math.max(0, now - fl.fT)), fV = fDt > 0 && fl.fB !== undefined ? Math.min(3.25, Math.max(0, (fl.fB - bw) / fDt)) : 0;
      fl.fF = Math.max(fV * FT, (fl.fF || 0) * Math.exp(-fDt / 400)); fl.fB = bw; fl.fT = now;
      var f14 = Math.max(14, fl.fF), f90 = Math.max(90, fl.fF), ay14 = ad > f14 ? bw : fb + f14 * Math.exp((ad - f14) / f14), ay = ay14 + ((ad > f90 ? bw : fb + f90 * Math.exp((ad - f90) / f90)) - ay14) * sm(0, .3, lam);   // p20b: resting, the light sits on the brow itself (14 px floor only, under the header); once it leaves, it eases into a 90 px floor (Codex: the wide floor alone put it up to 10 px below the brow at rest), so a light carried up by the page slows before it turns (no corner)
      // p20b: a flick carries the brow up to the header in a fraction of a second. Riding with it, the light shot straight up and turned a right angle along the header.
      // So the light may follow the brow only so fast (650 px/s): a small scroll is slower than that and it stays on the forehead exactly; on a flick it is left lower and curves up.
      // p21: the same law as the journey's driver (a limit on speed, then a soft coming to rest). While the brow moves slower than the limit the light is ON it, exactly. Left behind by a flick, it
      // comes after at most 650 px/s and closes the last of the gap softly (the plain limit of p20b stopped dead when it caught up: 650 to 0 px/s in one frame).
      // p21e (his "Yes, fix it", ledger L17): at a thumb flick (1400 px/s) that limit left the light up to 115 px under the chin of a deer still whole and in colour.
      // The limit now depends on how whole the deer is (aM, its melt): whole, the light keeps to the forehead (up to 3250 px/s); as the deer goes the limit falls back to 650 px/s.
      var aG = ay;
      if (!hm && fl.aT !== undefined && fl.aY !== undefined) { var aDt = Math.min(50, Math.max(0, now - fl.aT)), aM = fl.mv !== undefined ? fl.mv : p, aCap = (.65 + 2.6 * (1 - sm(.12, .45, aM))) * aDt, aSt = (aG - fl.aG) + (fl.aG - fl.aY) * (1 - Math.exp(-aDt / JT.wake));
        ay = fl.aY + Math.max(-aCap, Math.min(aCap, aSt)); if (Math.abs(aG - ay) < .3) ay = aG; }
      fl.aY = ay; fl.aG = aG; fl.aT = now;
      // p21 (suspect F, measured: a thing moved by script from the scroll position is shown ONE FRAME of scroll behind the page, 23 px at a flick, in every moving frame):
      // each thing lives where it rests. While the light sits on the brow it is drawn ON THE PAGE (lc.pg, which the browser scrolls together with the deer, with no script in between);
      // as it lifts off, or is left behind by a flick, it passes to the fixed canvas. wf: how far it has passed over (0 = on the page, 1 = the canvas).
      var wf = Math.max(sm(.02, .35, lam), sm(2, 40, Math.abs(ay - (g.by - sT))));
      // p19 (his note 3: "more circular versus angular"): one smooth arc, both ways: up off the brow, then a wide curve over into the header
      var dx = g.mx - ax, dy = g.my - ay, l1 = 1 - lam, c0 = l1 * l1 * l1, c1 = 3 * l1 * l1 * lam, c2 = 3 * l1 * lam * lam, c3 = lam * lam * lam;
      var nu = .035 * G.b * env + .015 * G.w * env * Math.sin(6.28 * lam + G.ph), nw = .01 * G.w * env * Math.cos(5 * lam + G.ph);
      // p20 (his note 3: "it's cutting across the name ... come a bit lower, diagonally"): the same one curve, but it now comes up into the small deer from below, on a diagonal,
      // and no longer runs in along the header row where the name is. bb: how far below the landing it aims first; aa: how far to the side.
      var bb = Math.max(Math.min(150, .34 * Math.abs(dy)), Math.min(60, .12 * Math.abs(dx))), aa = Math.min(.8 * bb, .45 * Math.abs(dx)) * (dx < 0 ? 1 : -1);
      var kv = cl(Math.abs(dy) / (.5 * Math.abs(dx) + 1)), p1x = ax + (1 - kv) * .35 * dx;   // p20b: when the page has already carried the brow up near the header, there is no room to rise first, so the curve sets off on the diagonal at once
      var X = c0 * ax + c1 * p1x + c2 * (g.mx + aa) + c3 * g.mx + dx * nu + 1.5 * env * Math.cos(now / 690 + G.ph);
      var Y = c0 * ay + c1 * (ay + .5 * dy) + c2 * (g.my + bb) + c3 * g.my + dy * nw + 2.5 * env * Math.sin(now / 520 + G.ph);   // a slow float, so a held light still drifts
      light.x = X; light.y = Y; light.on = op; light.w = wf;
      trail.unshift({ x: X, y: Y, t: now, w: wf });   // p21f: w = how far the light was on its own travel when it was here (0 = still carried on the forehead by the page)
      while (trail.length > 1 && now - trail[trail.length - 1].t > TA) trail.pop();
      if (!lite && trail.length > 1 && op > .2) {     // p19 (his note 3, "a bit magical"): the light sheds a few fine motes that drift and fade behind it
        var mvx = X - trail[1].x, mvy = Y - trail[1].y, sp = Math.sqrt(mvx * mvx + mvy * mvy);
        if (sp > .6 && motes.length < 36 && Math.random() < wf * Math.min(.85, sp / 6)) motes.push({ x: X, y: Y, vx: -mvx * .004 + (Math.random() - .5) * .012, vy: -mvy * .004 - .005 - Math.random() * .008, t: now, life: 700 + 600 * Math.random(), r: 5 + 7 * Math.random() });
      }
      while (motes.length && now - motes[0].t > motes[0].life) motes.shift();
      if (!lc) return;
      var cx = lc.cx, d = lc.dpr, z = 160 * sc, oP = op * (1 - wf);
      if (oP > .003) { lc.pg.style.transform = 'translate3d(' + (X - 80).toFixed(2) + 'px,' + (Y + sT - 80).toFixed(2) + 'px,0) scale(' + (z / 160).toFixed(4) + ')'; lc.pg.style.opacity = oP.toFixed(3); }
      else if (lc.pgO !== 0) lc.pg.style.opacity = '0';
      lc.pgO = oP > .003 ? 1 : 0;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, lc.cv.width, lc.cv.height);
      if (op < .003 && !motes.length) return;
      cx.setTransform(d, 0, 0, d, -lc.x0 * d, -lc.y0 * d);
      if (motes.length) {
        cx.globalCompositeOperation = 'lighter';
        for (var mi = 0; mi < motes.length; mi++) { var mo = motes[mi], ma = (now - mo.t) / mo.life, mz = mo.r * (1 - .5 * ma), mx2 = mo.x + mo.vx * (now - mo.t), my2 = mo.y + mo.vy * (now - mo.t);
          cx.globalAlpha = Math.max(0, .55 * Math.sin(3.1416 * Math.min(1, ma * 1.15 + .08)) * (1 - ma)); cx.drawImage(lc.sp, mx2 - mz / 2, my2 - mz / 2, mz, mz); }
        cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      }
      if (op < .003) return;
      var n = trail.length, run = 0;
      for (var k0 = 1; k0 < n; k0++) { var ddx = trail[k0].x - trail[k0 - 1].x, ddy = trail[k0].y - trail[k0 - 1].y; run += Math.sqrt(ddx * ddx + ddy * ddy); }
      if (!lite && n > 2 && ta > .003 && run > 2) {
        // p21f (his "more circular versus angular"): the tail is drawn through the places it has been, rounded off. A light carried straight up by a fling and then sent along under the header
        // drew a right angle; each place is now the mean of its neighbours within 70 ms (less near the head, so the tail still starts at the light itself).
        var SM = [];
        for (var ks = 0; ks < n; ks++) { var tk = trail[ks].t, wn = Math.min(70, now - tk), sx = 0, sy = 0, sn = 0;
          for (var kj = ks; kj >= 0 && trail[kj].t - tk <= wn; kj--) { sx += trail[kj].x; sy += trail[kj].y; sn++; }
          for (var kq = ks + 1; kq < n && tk - trail[kq].t <= wn; kq++) { sx += trail[kq].x; sy += trail[kq].y; sn++; }
          SM.push({ x: sx / sn, y: sy / sn }); }
        cx.globalCompositeOperation = 'lighter';
        [[3.2, .16], [1, .9]].forEach(function (pass) {   // one soft ribbon through the places it has been: wide and faint, then fine and bright
          var L = [], R = [];
          for (var k = 0; k < n; k++) {
            var a = SM[Math.max(0, k - 1)], b = SM[Math.min(n - 1, k + 1)], tx = a.x - b.x, ty = a.y - b.y, tl = Math.sqrt(tx * tx + ty * ty) || 1;
            var hw = 1.3 * pass[0] * Math.pow(1 - cl((now - trail[k].t) / TA), 1.2), q = SM[k];
            L.push([q.x - ty / tl * hw, q.y + tx / tl * hw]); R.push([q.x + ty / tl * hw, q.y - tx / tl * hw]);
          }
          var al = pass[1] * op * ta * wf;             // each piece as bright as it is young; none while the page carries the light (a tail is the sign of its own travel) (age, not place: a turn never relights the old end)
          for (var k1 = 0; k1 < n - 1; k1++) {
            var ag = cl((now - .5 * (trail[k1].t + trail[k1 + 1].t)) / TA), a1 = al * Math.pow(1 - ag, 1.5) * Math.min(trail[k1].w, trail[k1 + 1].w);   // p21f: no tail for the stretch the page carried it (riding the forehead up at a flick, that stretch drew a straight line and a right angle under the header)
            if (a1 < .002) continue;
            cx.fillStyle = 'rgba(' + (ag < .3 ? '206,232,255,' : '170,212,255,') + a1.toFixed(3) + ')';
            cx.beginPath(); cx.moveTo(L[k1][0], L[k1][1]); cx.lineTo(L[k1 + 1][0], L[k1 + 1][1]); cx.lineTo(R[k1 + 1][0], R[k1 + 1][1]); cx.lineTo(R[k1][0], R[k1][1]); cx.closePath(); cx.fill();
          }
        });
        cx.globalCompositeOperation = 'source-over';
      }
      if (op * wf > .003) { cx.globalAlpha = op * wf; cx.drawImage(lc.sp, X - z / 2, Y - z / 2, z, z); cx.globalAlpha = 1; }
    };
    var frame = function (now) {
      rafOn = false;
      if (!fl) return;
      if (reduce.matches || document.hidden) { lastT = 0; interrupt(); return; }   // Reduce Motion or a hidden tab part-way: no flight
      var dt = lastT ? Math.min(64, Math.max(1, now - lastT)) : 16.7; lastT = now;
      if (auto) {                                     // finishing by itself (a settle), or a page hand-off: the SAME journey, the intent simply walks to its end at two beats a whole journey; the spring below gives it its soft start and landing
        var aS = dt / JT.self; if (Math.abs(auto.to - pt) <= aS) { pt = auto.to; auto = null; } else pt += auto.to > pt ? aS : -aS;
      } else if (pt > 0 && pt < 1 && !fingers && !handing && performance.now() - lastScroll > JT.wait) {
        var to = pt >= .3 || (g && window.scrollY >= .3 * g.S) ? 1 : 0;   // p20: "low enough" is how far down the page he is (his words), so a string of small scrolls gets there too; before, each small scroll counted from nothing and the deer could ride whole up under the header
        auto = { kind: 'settle', to: to }; docked = to === 1;
      }
      // p19 (his note 3: "staccato", "rushed"): p follows the target like a soft spring (its speed never jumps between scroll ticks), and a whole flight takes longer
      // p21, the ONE law of motion (measured: the old speed caps changed in mid-flight, 1150 to 820 ms going out and 980 to 1500 coming home, and the light's speed stepped by a third in one frame;
      // and a fling made the spring reach full speed in its first frame). 1: the lead (pe) goes toward the hand's intent (pt), never faster than the shortest journey: one limit, the same everywhere.
      // 2: p follows the lead as a spring with no bounce that settles in half a beat (the exact step, so a slow frame cannot make it jump). Speed never steps: not at a fling, not at a turn, not at a hand-over.
      var lim = dt / (pt > pe ? JT.out : JT.home), de = pt - pe; pe += de > lim ? lim : de < -lim ? -lim : de;
      var om = 4.74 / JT.follow, xo = p - pe, ex = Math.exp(-om * dt), cc = pv + om * xo, p0 = p;
      p = pe + (xo + cc * dt) * ex; pv = (pv - om * cc * dt) * ex;
      if (p < 0) { p = 0; if (pv < 0) pv = 0; } else if (p > 1) { p = 1; if (pv > 0) pv = 0; }
      if (pe === pt && (pt === 0 || pt === 1) && Math.abs(pt - p) < .004) { p = pt; pv = 0; }
      if (fl.homeFade && p < p0) { fl.homeFade(p0); fl.homeFade = null; }   // PHONE-BUGS-3: the first move home (see start)   // home, or in the header: the last hair is not waited for (it used to hang for most of a second)
      // the header's light and line answer the light's LANDING (measured: they waited about .8 s for the spring's last hair, with nothing on screen in between)
      if (!handing) { if (fl.hz === -1) { if (p < .8) fl.hz = 0; } else if (!fl.hz && p > .9 && pt > .9) { fl.hz = 1; hzLit(true); } else if (fl.hz === 1 && p < .8) { fl.hz = 0; hzLit(false); } }
      if (fl.st === 0 && ec) {                         // p18 (his note 4): on the way home the deer stays as light until the light is back at the brow, then reforms
        var dp = p - p0;
        if (fl.m === undefined) fl.m = p0;
        if (dp > 0) { fl.m = Math.min(MG, Math.max(fl.m + dp, p, fl.mv || 0)); fl.dn = null; }   // MG: wholly gone; never further, so the way back starts at once
        else if (dp < 0) {
          if (!fl.dn) { fl.dn = { m: fl.m, p: p0 }; if (fl.m >= MG - .02) fl.k = 1; }   // wholly melted: it reforms from the centre of the forehead outward (unseen switch)
          fl.m = Math.min(fl.m, fl.dn.m * sm(0, Math.min(.1, fl.dn.p), p));
        }
        fl.mv = fl.mv === undefined ? fl.m : Math.max(fl.m, fl.mv - MG * dt / JT.reform); if (fl.mv < .002) fl.mv = 0;   // the reform takes its time (one beat from wholly light), never a blink
        // p21f (L19, the turn part-way): the jewel lines are a class of their own (j 1: they leave first) only while the deer is going. The moment it turns to re-form they pass into ordinary ink over a quarter second and come back WITH the rest, not after it.
        var jT = fl.k || fl.dn ? 0 : 1; fl.j = fl.j === undefined || fl.mv === 0 ? jT : fl.j + Math.max(-dt / 240, Math.min(dt / 240, jT - fl.j));
      }
      for (var i = 0; i < fl.anims.length; i++) fl.anims[i].currentTime = p * 1000;
      var sY = window.scrollY; fl.sy = fl.sy === undefined ? sY : fl.sy + (sY - fl.sy) * (1 - Math.exp(-dt / 120));   // p19: the light's line follows the page softly, never notch by notch
      ecDraw(p, fl.st); drawLight(now);
      if (!auto && pt === p && (p === 0 || p === 1) && !(p === 0 && fl.mv > 0)) { landSt = fl.st; lastT = 0; arrive(p === 1); return; }
      rafOn = true; window.requestAnimationFrame(frame);
    };
    var kick = function () { if (!rafOn) { rafOn = true; window.requestAnimationFrame(frame); } };
    // page hand-offs (leaving for another page from the top; arriving from one): the same flight, on its own
    var go = function (toDock, done) {
      doneCb = done || null;                         // a new flight drops the old one's ending
      if (reduce.matches || document.hidden) { hard(toDock); return; }
      var tgt = toDock ? 1 : 0;
      if (!fl && (p === tgt || !start(toDock))) { hard(toDock); return; }
      auto = { kind: 'go', to: tgt }; docked = toDock; kick();
    };
    var flying = function () { return !!fl; };

    var check = function () {
      var y = window.scrollY, was = y0; y0 = y;
      if (handing) return;                           // a page hand-off is running; it settles itself, no scroll can turn it
      if (!touched && !fl) { docked = past(); measure(); hard(docked); return; }   // the browser placing the page
      if (reduce.matches || document.hidden) { docked = past(); if (fl || p !== (docked ? 1 : 0)) hard(docked); return; }
      var tS = performance.now(), dS = tS - lastScroll; lastScroll = tS;
      // part 8 (his phone, 12 Dec: "the light coming out of the forehead stutters"): after a flick the page glides on by itself, ever slower, and the light went with it to a near stop,
      // waited out the quarter beat, then set off again. Once the glide is slower than the light's own finishing pace, the finish takes over at once (same pace, same rule for where it ends): no stop in between.
      if (touchUp && !fingers && g && pt > 0 && pt < 1 && y > 2 && y < g.S && dS > 0 && dS < 120 && tS - touchUp < 6000 && Math.abs(y - was) / g.S < dS / JT.self) {
        if (!auto) { var to0 = y > was && (pt >= .3 || y >= .3 * g.S) ? 1 : 0; auto = { kind: 'settle', to: to0 }; docked = to0 === 1; kick(); }   // SITE-SWEEP-A: a glide back UP goes home (it could settle in the header while the page glided on to the top)
        else if (y < was && auto.to === 1) { auto.to = 0; docked = false; }
        guard(); return;
      }
      if (auto) auto = null;                         // the finger is back: it leads again, from where the flight is (a page hand-off never reaches here: handing returned above)
      if (!g && !measure()) return;
      var S = g.S, n = pt;
      if (y <= 2) n = 0;
      else if (y >= S) n = 1;
      else if (y > was) n = cl(pt + (1 - pt) * (y - was) / (S - Math.min(was, S - 1)));
      else if (y < was) n = cl(pt * y / Math.min(was, S));
      if (n === pt) return;
      if (!fl && !start(n > pt)) { docked = past(); hard(docked); return; }
      pt = n; docked = pt >= .5; kick();
    };
    // SITE-SWEEP-A (his phone, 13 Dec: refresh, swipes up and down, a tap on the logo, "a homepage where there is no sigil": the header held the small deer at the top of the page).
    // The rest state was only ever changed by scroll events, so any missed or out-of-order one (a stall, a glide, a smooth scroll) could leave it wrong for good.
    // Now, once the page and the finger are still, the truth is checked: at the top the deer is home; past the flight's span it is in the header. Anything else flies there.
    var guardT = 0, guard = function () {
      window.clearTimeout(guardT);
      guardT = window.setTimeout(function () {
        if (fl || handing || leaving || !g) return;     // a flight checks again when it lands
        if (fingers || performance.now() - lastScroll < 300) { guard(); return; }
        var y = window.scrollY, want = y <= 2 ? 0 : y >= g.S ? 1 : -1;
        if (want < 0 || p === want) return;
        docked = want === 1;
        if (!touched || reduce.matches || document.hidden) hard(docked); else go(docked);
      }, 350);
    };
    window.addEventListener('scroll', function () { check(); guard(); }, { passive: true });
    window.addEventListener('touchend', guard, { passive: true });   // p13: the flight answers in the scroll event itself, not a frame later
    var warmN = 0;
    var warm = function () { if (root.classList.contains('hw') && !root.classList.contains('rmh')) { window.setTimeout(warm, 500); return; }   /* never during the drawn opening: building it there stalled the opening's last frames */
      // p23 (his note, 11 Dec: people flick their phones; measured: a first flick during the clip built the flight's canvas inside the scroll event, 18 ms of getContext at 4x CPU):
      // while the clip plays (html.rmh) the browser's decoder carries the picture and each frame's own work is one upload, so the flight is built then, in idle time.
      if (root.classList.contains('hw') && window.requestIdleCallback && !warm.idle) { warm.idle = true; window.requestIdleCallback(function () { warm.idle = false; warmNow(); }, { timeout: 1500 }); return; }
      warmNow(); };
    var warmNow = function () {
      // p22 (his note, 8 Dec: "when I'm scrolling up, that animation is stuttering", measured: a visitor who scrolls down before the drawing map has arrived got the surface built
      // in the middle of the first way home, one stall of 50 to 83 ms): it is built wherever the page is, as soon as the map is in and no flight is on; asked again until it exists.
      if (ec) return; if (fl || !ecMap || !ecMap.complete) { if (ecMap && warmN++ < 120) window.setTimeout(warm, 500); return; }
      if (!measure()) return; ecMake(); if (ec) { ec.lr = -1; ecDraw(p, 0); } place(); lcMake(); };   // p13: the drawing surface is built before the first scroll, so the first flight does not stall
    if (ecMap) ecMap.addEventListener('load', function () { window.setTimeout(warm, 60); });
    window.addEventListener('load', function () { window.setTimeout(warm, 300); });
    window.setTimeout(warm, 4200);
    var settle = function () { handing = false; docked = past(); hard(docked); };
    // a hidden tab, a new width or Reduce Motion part-way: no flight. Leaving for another page, it ends at once in the header and that page opens.
    var interrupt = function () { if (leaving) { if (fl || doneCb) hard(true); return; } settle(); };
    window.addEventListener('visibilitychange', function () { if (document.hidden || !leaving) interrupt(); });
    var onReduce = function () { if (reduce.matches) interrupt(); };
    if (reduce.addEventListener) reduce.addEventListener('change', onReduce); else if (reduce.addListener) reduce.addListener(onReduce);
    onResize(function () {
      var w = window.innerWidth, same = w === lastW; lastW = w;
      if (!same) { interrupt(); measure(); place(); return; }
      if (!fl) { measure(); place(); }               // height alone changes when a phone's address bar hides: a flight carries on
    });
    var remeasure = function () { if (!fl) { measure(); place(); } };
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
      if (docked && !fl) return;                        // header already matches the next page
      if (reduce.matches || (!fl && !measure())) return;   // plain navigation; a flight under way keeps its own geometry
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
    window.__deer = { state: function () { return { docked: docked, flying: flying(), handing: handing, at: { p: p, m: fl && fl.m, st: fl && fl.st }, pt: pt, S: g ? g.S : 0, light: { x: light.x, y: light.y, on: light.on, w: light.w } }; } };   // read by the check scripts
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
  var ACC_MS = 444, ACC_OUT = 333, ACC_EASE = 'cubic-bezier(.3,.7,.3,1)';   // calm to open; closing takes three quarters of that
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
          { duration: ACC_OUT, easing: ACC_EASE });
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
    // 21 Dec 2026 (Vinay: "not feeling seamless"): the room under the cards grows to the open
    // description and closes again in one glide; the words fade across. Height follows the words.
    var room = group.querySelector('.pathway-panels');
    var panelOf = function (c) { return document.getElementById(c.getAttribute('aria-controls')); };
    var smooth = !!room && cards.every(function (c) { var p = panelOf(c); return p && p.parentNode === room; });
    var openCard = null;
    var fit = function () { if (smooth) room.style.height = (openCard ? panelOf(openCard).offsetHeight : 0) + 'px'; };
    var show = function (card) {
      openCard = card;
      cards.forEach(function (c) {
        var on = c === card, p = panelOf(c);
        c.setAttribute('aria-expanded', on ? 'true' : 'false');
        if (smooth) { p.hidden = false; p.classList.toggle('is-on', on); p.setAttribute('aria-hidden', on ? 'false' : 'true'); }
        else p.hidden = !on;
      });
      fit();
    };
    if (smooth) {
      group.classList.add('is-smooth');
      window.addEventListener('resize', fit);
      if ('ResizeObserver' in window) { var pro = new ResizeObserver(fit); cards.forEach(function (c) { pro.observe(panelOf(c)); }); }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    }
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

  // Drawings that show how something works are drawn when the reader reaches
  // them (site.css, "What is drawn"), once, not while still below the screen.
  if (root.classList.contains('motion-ready')) {
    var drawn = document.querySelectorAll('.wheel, .quad, .net, .mv, .face, .metrics--row');
    var draw = function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        reach.unobserve(e.target); whole.unobserve(e.target);
        if (e.target.classList.contains('is-drawn')) return;
        e.target.classList.add('is-drawn');
        setTimeout(function () { e.target.classList.add('is-rest'); }, 3200);
      });
    };
    var reach = new IntersectionObserver(draw, { rootMargin: '0px 0px -30% 0px' });
    var whole = new IntersectionObserver(draw, { threshold: .98 });
    drawn.forEach(function (el) { el.classList.add('is-drawing'); reach.observe(el); whole.observe(el); });
  }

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
            var pad = 20, padL = parseFloat(getComputedStyle(bar).paddingLeft) || pad, itemL = a.parentNode.offsetLeft - bar.offsetLeft, itemR = itemL + a.offsetWidth;
            var target = null;
            if (itemL - padL < bar.scrollLeft) target = itemL - padL;   // rest on the page's own left edge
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
    // Wide screens: one brass mark for the whole index. It travels to the
    // section being read, so the reader sees which way they moved.
    var markList = subnav.querySelector('ul'), marked = false;
    var moveMark = function () {
      var a = subnav.querySelector('a[aria-current="location"]');
      if (!a || !a.offsetHeight) return;
      markList.style.setProperty('--mark-y', (a.parentNode.offsetTop + (a.offsetHeight - 18) / 2) + 'px');
      if (!marked) { marked = true; subnav.classList.add('has-mark'); afterTwoFrames(function () { subnav.classList.add('mark-moves'); }); }
    };
    var follow = function () { setActive(); moveMark(); };
    onScroll(follow);
    onResize(follow);
    follow();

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
    // The chips can widen after this first check (web fonts arriving late
    // on a slow line), with no resize or scroll to re-check: look again
    // whenever the strip or a chip changes size, when the fonts are in and at load.
    // (Phone Groups bar overflowed with its arrow hidden, 14 Dec 2026.)
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { window.requestAnimationFrame(markBar); });
      ro.observe(bar);
      new ResizeObserver(moveMark).observe(bar);
      Array.prototype.forEach.call(bar.children, function (li) { ro.observe(li); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(markBar);
    window.addEventListener('load', markBar);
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
    // One light for the four letters (Approach): it travels along the thread to the one chosen.
    // Home's big letters (.face--word) carry their own underline, counted by the letters' places in the rail
    // (face-compact.css), so nothing is added there: the light sat beside the letter and moved the underline
    // on by one (his bug, 23 Dec 2026).
    // Its own name: every var here shares one function, and `light` is the deer's flying light on Home.
    var faceLight = face.classList.contains('face--word') ? null : document.createElement('i');
    if (faceLight) { faceLight.className = 'face__light'; faceLight.setAttribute('aria-hidden', 'true'); rail.insertBefore(faceLight, rail.firstChild); }
    var moveLight = function (i) {
      if (!faceLight) return;
      faceLight.classList.toggle('is-out', i < 0);
      if (i < 0) return;
      faceLight.classList.toggle('is-gold', btns[i].classList.contains('face__btn--gold'));
      faceLight.style.transform = 'translate3d(' + btns[i].offsetLeft + 'px,' + btns[i].offsetTop + 'px,0)';
    };
    if ('ResizeObserver' in window) new ResizeObserver(function () { moveLight(current); }).observe(rail);   // letters move when the words change height
    else onResize(function () { moveLight(current); });
    var open = function (i) {
      // the words arrive from the side the chosen letter lies on (site.css: face-word)
      face.style.setProperty('--face-from', i < 0 || current < 0 ? '0' : i > current ? '1' : '-1');
      current = i;
      btns.forEach(function (b, k) {
        b.setAttribute('aria-expanded', k === i ? 'true' : 'false');
        panels[k].hidden = k !== i;
      });
      if (!rail.hidden) moveLight(i);
      face.dispatchEvent(new Event('toggle'));   // round 13: beacon.js sets the shine up again for the panel now shown
    };
    // 21 Dec 2026 (Vinay, second look: "when I click, it's rigid until I hover again"): one rule with a mouse.
    // The letter the pointer rests on is the step that shows, and it stays when the pointer leaves. A click does
    // the same thing at once. There is no second "chosen" state to fall back to, so nothing snaps or locks.
    // A short rest (110 ms) is needed, so crossing letters on the way to the words does not flick through them.
    // Touch keeps tap to open, tap again to close.
    var canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    var faceRest = 0;
    btns.forEach(function (b, i) {
      b.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !canHover.matches) return;
        clearTimeout(faceRest); faceRest = setTimeout(function () { if (current !== i) open(i); }, 110);
      });
      b.addEventListener('pointerleave', function () { clearTimeout(faceRest); });
      b.addEventListener('click', function () {
        clearTimeout(faceRest);
        if (canHover.matches) { if (current !== i) open(i); }
        else open(current === i ? -1 : i);
      });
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
    if (faceLight) afterTwoFrames(function () { faceLight.classList.add('is-ready'); });   // set in place first, travels after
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
    head.innerHTML = '<div class="steps-top"><p class="steps-count" aria-live="polite"></p><button type="button" class="text-cta steps-back"><span aria-hidden="true">&larr;</span> Back</button></div><div class="steps-bar" aria-hidden="true"><i></i></div>';
    form.insertBefore(head, form.firstChild);
    var nav = document.createElement('div');
    nav.className = 'steps-nav';
    nav.innerHTML = '<button type="button" class="btn btn--solid steps-next">Next <span aria-hidden="true">&rarr;</span></button>';
    form.appendChild(nav);
    var back = head.querySelector('.steps-back'), next = nav.querySelector('.steps-next');
    var count = head.querySelector('.steps-count'), bar = head.querySelector('.steps-bar i');
    var at = 0;
    function fields(step) { return step.querySelectorAll('input:not([type="hidden"]), textarea, select'); }
    function show(n, focus) {
      var was = at;
      at = Math.max(0, Math.min(n, steps.length - 1));
      var last = at === steps.length - 1;
      steps.forEach(function (s, k) { s.hidden = k !== at; });
      tail.forEach(function (el) { el.hidden = !last; });
      back.hidden = at === 0;
      next.hidden = last;
      count.textContent = 'Question ' + (at + 1) + ' of ' + steps.length;
      bar.style.width = (100 * (at + 1) / steps.length) + '%';
      steps.forEach(function (s) { s.classList.remove('steps-in'); });
      if (focus) {
        if (at !== was) { steps[at].style.setProperty('--dir', at > was ? 1 : -1); steps[at].classList.add('steps-in'); }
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
  /* "What is the best way to reach you?": one box that takes an email or a
     phone number. The form tells which it is (an "@" means email) and sends it
     as "email" or "whatsapp", so the mail looks the same as before. */
  var reachKind = function (v) { return v.indexOf('@') > -1 ? 'email' : 'tel'; };
  document.querySelectorAll('input[data-reach-one]').forEach(function (inp) {
    var check = function () {
      var v = inp.value.trim(), msg = '';
      if (v) {
        if (reachKind(v) === 'email') { if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'That email does not look complete. Please check it, or give a phone number.'; }
        else if (v.replace(/\D/g, '').length < 7 || /[^\d\s().+-]/.test(v)) msg = 'Please give an email, or a phone number with your country code.';
      }
      inp.setCustomValidity(msg);
    };
    inp.addEventListener('input', check); check();
  });

  /* ---------------------------------------------------------------------
     7c. The controls, one family (22 Dec 2026). Where the pointer meets a
         button is where its light starts. An answered field keeps its gold
         line. A field that needs another look says so under itself, in the
         browser's own words or the page's, instead of in a floating bubble.
     --------------------------------------------------------------------- */
  ['pointerover', 'pointerdown'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var b = e.target.closest && e.target.closest('.btn');
      if (!b || (ev === 'pointerover' && e.relatedTarget && b.contains(e.relatedTarget))) return;
      var r = b.getBoundingClientRect();
      b.style.setProperty('--px', (e.clientX - r.left) + 'px');
      b.style.setProperty('--py', (e.clientY - r.top) + 'px');
    }, { passive: true });
  });
  document.querySelectorAll('.form .finput').forEach(function (f, i) {
    var note = null, described = f.getAttribute('aria-describedby') || '';
    var clear = function () {
      if (!note) return;
      note.remove(); note = null; f.removeAttribute('aria-invalid');
      if (described) f.setAttribute('aria-describedby', described); else f.removeAttribute('aria-describedby');
    };
    var mark = function () { f.classList.toggle('is-answered', !!f.value.trim() && f.validity.valid); };
    f.addEventListener('input', function () { mark(); if (f.validity.valid) clear(); });
    f.addEventListener('change', mark);
    f.addEventListener('invalid', function (e) {
      e.preventDefault();
      if (!note) {
        note = document.createElement('span'); note.className = 'ferror'; note.id = 'ferror-' + i; note.setAttribute('role', 'alert');
        f.insertAdjacentElement('afterend', note);
      }
      note.textContent = f.validationMessage;
      f.setAttribute('aria-invalid', 'true');
      f.setAttribute('aria-describedby', (note.id + ' ' + described).trim());
      var first = Array.prototype.find.call(f.form.elements, function (el) { return el.willValidate && !el.validity.valid; });
      if (first === f) window.setTimeout(function () { f.focus(); }, 0);   // after the steps have shown the right question
    });
    mark();
  });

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
        if (el.hasAttribute('data-reach-one')) {      // one box, email or number: send under the field name the inbox already uses
          var rv = el.value.trim();
          if (reachKind(rv) === 'email') data.append('email', rv); else data.append('whatsapp', rv.replace(/[\s().-]/g, ''));
          return;
        }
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
  var CHOICES = [['One to one', 'alignment.html'], ['Groups', 'group-interest.html'], ['Collaboration', 'collaborate.html'], ['Say hello', 'connect.html']];
  var sheet = document.createElement('dialog');
  if (typeof sheet.showModal === 'function') {
    sheet.className = 'contact-sheet';
    sheet.setAttribute('aria-labelledby', 'contact-q');
    sheet.innerHTML = '<div class="contact-sheet__panel">' +
      '<button type="button" class="contact-sheet__close" aria-label="Close"><span aria-hidden="true">&times;</span></button>' +
      '<h2 class="contact-sheet__q" id="contact-q">What brings you here?</h2>' +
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
    var started = false, done = false, headOn = false, headEarly = false, raf = 0, failT = 0, hero = [], timers = [];
    var later = function (fn, ms) { timers.push(window.setTimeout(fn, ms)); };
    var setMask = function (el, g) {
      el.style.webkitMaskImage = g; el.style.maskImage = g;
      if (g) { el.style.webkitMaskRepeat = 'no-repeat'; el.style.maskRepeat = 'no-repeat'; el.style.webkitMaskSize = '100% 100%'; el.style.maskSize = '100% 100%'; }
      else ['webkitMaskRepeat', 'maskRepeat', 'webkitMaskSize', 'maskSize'].forEach(function (p) { el.style[p] = ''; });
    };
    var f1 = function (v) { return v.toFixed(1) + 'px'; };
    var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, sine = function (x) { return .5 - .5 * Math.cos(Math.PI * cl(x)); }, ss = function (x) { x = cl(x); return x * x * (3 - 2 * x); };
    /* ---- 2 Dec, OPEN-1: the deer is the beacon. The world is there from the first frame, soft (two blurred copies
       of the hero's own ground, .hero-night; they follow whatever ground the hero has). One point of light at the
       brow. The deer DRAWS ITSELF out of that point: a small grey "reveal map" (assets/images/sigil-reveal.webp,
       made by tools/mk-reveal-map.mjs) says when each part of the real picture appears; a tiny WebGL program shows
       the parts whose moment has come and brightens the newest (the bright tip). As the drawing finishes
       (and over its breath) ONE wave from the brow clears the words, the sky and the header, nearest first. No filter is ever
       animated (iPhone Safari). No WebGL, a weak phone, a late map, or slow frames: the round-19 way below (the
       deer fades in from the brow as a mist and the words come with it); the words never wait for the map. ---- */
    var night = document.querySelector('.hero-night'), nightI = night ? Array.prototype.slice.call(night.children) : [];
    var NP = 80, sky = null, skyOver = false;
    var skySet = function (cx, cy) { if (!night) return; var hr = night.getBoundingClientRect(); if (hr.width) sky = { x: cx - hr.left + NP, y: cy - hr.top + NP }; };
    var skyDraw = function (R) {   // a soft hole opens in each blurred copy from the brow: the strong blur first, the light blur just behind
      if (!sky || skyOver) return;
      for (var i = 0; i < nightI.length; i++) {
        setMask(nightI[i], 'radial-gradient(circle ' + f1(Math.max(1, R * (i ? 1 : .78))) + ' at ' + f1(sky.x) + ' ' + f1(sky.y) + ', transparent 0%, transparent 42%, rgba(0,0,0,.5) 70%, #000 100%)');
      }
    };
    var skyEnd = function () { if (skyOver || !night) return; skyOver = true; night.classList.add('hero-night--out'); window.setTimeout(function () { night.style.display = 'none'; }, 950); };
    var nav = window.navigator, force = /[?&]rm=1/.test(location.search);
    var weak = !force && (/[?&]rm=0/.test(location.search) || (nav.connection && nav.connection.saveData) || (nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2));
    var wrap = document.querySelector('.hero-sigil-wrap'), pt = document.querySelector('.bc-sun__point'), gate = document.querySelector('.bc-sun__gate');
    var mapImg = null, rm = null;
    /* 3 Dec, MOTION-1 step 3: the drawing is "one unbroken climb" (open-R1, his pick). It starts as one small point at the
       chin tip and climbs; the lines are blue-white from their first frame, colour follows each line, the glow deepens
       last, nothing peaks. The order lives in the map (tools/mk-reveal-map-r1.mjs: left half when, right half how).
       ?rmv=0 plays the 2 Dec drawing (from the brow) for comparison. */
    var R1 = !/[?&]rmv=0/.test(location.search);
    if (!weak && mistEl && wrap && pt && gate && root.classList.contains('bc-op')) { mapImg = new Image(); mapImg.src = R1 ? 'assets/images/sigil-flow.png?v=202612092200p22e' : 'assets/images/sigil-reveal.webp?v=202612022300'; window.__rmMap = mapImg; }   // p22: beacon.js lets the opening begin once the map is in (a short, bounded wait), so a first visit draws the deer too instead of the stand-in
    // p10 o23: the tip lights (one bright dot on each growing end of the line art; tools/mk-reveal-map-r1.mjs writes the track)
    // p15: the tip lights come from the flow map itself (no track file): a small star on every growing line end, and stars that rest on the last ends until the glow arrives
    // p20 (his note 2): a tip light comes only once its own antler end is fully drawn (TIP_AT past the front reaching it), and each hands over to the gems as the gem wave reaches it (no timer)
    var TIP_AT = .045;
    // p16: glints sit only on the ends of the antlers (each point snapped to the picture's own line end; fractions of the picture)
    /* p21c: the SIXTEEN true ends of the antlers, eight a side, found in the art as the spots where the ink ends (the last place the drawing
       reaches on each antler). The old list had a ninth each side, [.0663, .1377] and its mirror: that is the outer edge of a beam, not an
       end ("the horn on the right, it's not looking right"), and four others were being timed off a jewel or a beam beside them. */
    var ANTLER_TIPS = [[.3367, .0096], [.1307, .0386], [.0267, .1722], [.0398, .3715], [.1595, .2116], [.4068, .1689], [.408, .2815], [.2239, .2969],
                       [.6652, .0096], [.8693, .0386], [.9716, .1711], [.9625, .3675], [.8409, .2108], [.5943, .1689], [.5943, .2815], [.7761, .2991]];
    if (R1 && mapImg) root.classList.add('r1');   // the waiting point sits at the chin from the first frame
    /* p22h (his yes, 9 Dec: the hybrid "feels like R1", "get it ready"): this is now THE opening of Home; ?rmh=0 plays the drawn one.
       No clip is asked for at all with reduced motion (no opening), Save-Data or a weak phone (the stand-in), or a very slow line (2g:
       the drawn opening). A clip that fails, is refused or comes too late (any slow line: the wait is bounded in beacon.js): the drawn
       opening, on time, and the clip is kept for the next visit. One that plays but shows nothing, or stalls: the drawn deer takes over.
       Only 2g is ruled out by name: Opera called this Mac's own line "3g" after six reloads (9 Dec), so "3g" is no proof of a slow line.
       p22f (his answer, 9 Dec: the code match "looks completely different": open-R1 grows a tall slim head whose
       lines climb and then WIDEN into the antlers, and a map can only uncover the finished wide art). So the forming is played by
       open-R1's own clip (assets/video/open-r1.mp4, the clip cut to the deer's area), laid so its finished deer lies on the site's deer
       (HY_BOX: the deer's box inside the clip's frame, fitted to a quarter pixel and steady from 3.0 s on). The clip's own sky is taken
       away in a small shader, so only its light is laid on the hero, whatever the hero's ground is. From HX0 to HX1 it fades into
       the sharp drawn deer: the clip's lights at the antler points fade where they are, the deer's own glow comes (G0..G1), and the
       rest (hand-over, wave, header) is the drawn opening unchanged. The clip is the clock while it plays. No clip, no autoplay,
       a stall: the drawn opening plays as before.
       p22j (his note, 10 Dec: "the colours on the video are different from the actual sigil"): the clip FILE is colour-graded to the sigil's
       art (measured on this page, after this shader): same hues, the art's fuller blues, cyans, pink and gold, the white lines' grey rim turned
       to the art's azure, and the art's blue glow around every white line. Nothing here changed; the grade is in the file
       (rounds/r-2026-12-03-motion/compare-1/loop-p6/p22j/tools/grade.py, apply.py). It works on the light above the shader's k only. */
    var slowNet = !!window.__slowNet || /(^|-)2g$/.test((nav.connection && nav.connection.effectiveType) || '');   // slow-line fix (his yes, 12 Dec): the head script's own test (2g or 3g) decides, so a slow line gets the drawn 8 Dec opening and no clip
    var HY = R1 && !!mapImg && (force || !slowNet) && !/[?&]rmh=0/.test(location.search), vid = null;
    /* OPENING-HANDOVER (his note, 12 Dec 2026: "between the video and the final sigil, it temporarily changes to a sigil with a different
       colour gradient"). Measured (Chrome, desktop): the clip ends at about .6 (antlers) to .8 (face) of the picture's own light, same hue; the drawn
       deer then took over at .5 with its lines whitened grey (the drawn opening's own fresh-line look), so the deer dipped darker and greyer before
       climbing to the picture. After the clip the drawn deer now starts at the clip's level (HY_KD0), unwhitened (p = 2 puts every line past its
       fresh moment), and rises from the centre to the picture as before. The drawn opening without the clip is unchanged. */
    var HY_KD0 = .93, HY_CA = .75;
    var HY_BOX = [.1292, .14, .7417, .733], HY_AR = 500 / 480, HX0 = 3600, HX1 = 4000, HY_G0 = 3850, HY_G1 = 4400, HY_E0 = 3700, HY_E1 = 4500, HY_W0 = 3800, HY_SHARP = .9;   // the clip's deer has settled onto the site's by 3.6 s; its antler lights dim 3.6 to 3.9 and its glow starts at 3.9, so the drawn glow and the wave move with it
    /* p22h live fix 2 (9 Dec, his note: "what is live is not what I have been watching being tested"): on a first visit the clip was asked for only
       once this file had arrived, and came about a second after the opening had begun. Home's head script now asks for it at once (window.__rmVid,
       with the quiet first play that makes a phone load it); this file only takes it over, or makes it itself when the head did not (?rm=1). */
    if (HY) try { vid = window.__rmVid || null;
      if (!vid) { vid = document.createElement('video'); vid.muted = true; vid.defaultMuted = true; vid.playsInline = true; vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.preload = 'auto';
        if (!vid.canPlayType || !vid.canPlayType('video/mp4; codecs="avc1.64001f"')) throw 0;   // a browser that cannot play it never asks for it
        vid.src = 'assets/video/open-r1.mp4?v=202612111200p23'; vid.load(); window.__rmVid = vid;
        var wp = vid.play(); if (wp && wp.then) wp.then(function () { if (vid && !vid.__go) vid.pause(); }, function (e) {
          if (vid && e && e.name === 'NotAllowedError') { vid.__no = true; try { vid.dispatchEvent(new Event('rmno')); } catch (x) {} } }); }
    } catch (e) { vid = null; window.__rmVid = null; }
    else window.__rmVid = null;   // the head asked for a clip this file will not use: nothing waits for it
    /* EVERY timing of the drawn opening, in ms from its start (3 Dec, OPEN-TRIM: one movement, about 7 s, was 10.5).
       Retime here only. d0/dT the deer draws; w0/wT the one wave (words, sky, header), starting while the deer
       finishes; wP its easing power, wK how far past the screen it travels (x the reach; lower = less unseen tail);
       b0/bT the breath, under the wave; litAt/litT the brow's halo comes up; ptS the point's swell, ptOut its fade
       after the hand-over; h0/hT canvas hands over to the real picture; fail the stuck-run net (the two
       safety nets in site.css, "2 Dec, OPEN-1", mirror it). */
    var RM = { aR: 700, aT: 1425, aG: 475, rT: 2375, d0: 475, dT: 4275, g0: 3250, gT: 850, w0: 3500, wT: 2600, wP: 1.25, wK: 1.9, b0: 3800, bT: 1600, litAt: 3400, litT: 1100, ptS: 2000, ptOut: 950, h0: 4000, hT: 950, cvOut: 475, fail: 10000 };   // p21, one pulse (beat 950): d0 half a beat (was 400), dT four beats, hT one (was 900), cvOut half (was 350); h0 keeps the gems one and a half beats from the last tip. The wave (w0, wT) is his approved pace, untouched.
    //   // p19 (his note 2): half a second longer. g0/gT: the gems come in after the head and antlers, out from the brow
    // p20 (his note 1: "a gap before the second layer of colours"): g0/gT are now only the latest the gems may start. Their real start is read from the drawing itself (rm.g0, in go()):
    // the moment the last antler tip is reached; they then flow without a pause into the hand-over's glow (rm.gT).
    /* p22e: the drawing on open-R1's own clock (ms from the start = seconds on the clip x 1000; REPLICATION.md o1..o10).
       P: the point at the chin (o1, 0 to .5 s, a wide soft halo drawing in to a small point). L0..L1: the line front, chin to the
       antler tips (o2 to o7; the map's line time runs with height, so the brow comes at about 2.1 s as in the clip). FL: the colour
       one beat behind its line (o8). J0..J1: the seven jewel lines rise (o8). S0..S1: a small light on the brow as the lines reach
       it (o5). A0..A1: the lights resting on the antler ends fade where they are (his note, 9 Dec: they never travel); G0..G1: as
       they dim, the deer's own glow comes (o10). */
    var R1T = { P: 500, L0: 250, L1: 3250, FL: 650, J0: 2600, J1: 3500, S0: 1900, S1: 2850, A0: 3350, A1: 3900, G0: 3550, G1: 4250 };
    var frontAt = function (t) { var x = cl((t - R1T.L0) / (R1T.L1 - R1T.L0)); return .8 * x * (1.2 - .2 * x) + .2 * sine(x); };   // steady, a soft start, easing out at the tips (o7)
    var F_K = 1.46, drawE = function (x) { return .6 * x + .4 * sine(x); }, gemE = function (u) { u = cl(u); return 1 - Math.pow(1 - u, 1.5); };   // the drawing's front; the gem wave (no slow start, a soft landing)
    var gemAt = function (fx, fy, asp) { var gx = fx - .5, gy = (fy - .5364) * asp; return cl((Math.sqrt(gx * gx + gy * gy) - .05) / .55) * .8; };   // when the gem wave reaches a spot (the shader's own rule)
    var rmMake = function () {
      if (!mapImg || !mapImg.complete || !mapImg.naturalWidth || !deer.complete || !deer.naturalWidth) return null;
      mistEl.style.position = 'relative';
      var w = deer.offsetWidth, h = deer.offsetHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return null;
      var cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: !force });
      if (!gl) return null;
      var sh = function (type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('rm shader'); return o; };
      /* p22f part 2: the ears' lift (see "the ears are a little bit lower" below). Two faults were seen at zoom in the first try: a stair-stepped
         top edge, and a faint second line above the clip's ear. Causes: the ear shape's soft edge was five steps wide and ran THROUGH the
         ear's own white outline; and the ear was slid, where R1 turns it. Now: every spot within M of the outline moves whole (the outline and
         its halo with it); past that the shape eases off, briefly above (RC, RT: the antler's glow is 5 px away) and over a longer stretch on
         the side the ear moves towards (FF: the search then has one answer); towards the head (XA to XB) it eases to nothing, so the ear
         hinges at its root; and the eased-off band is drawn dark while the ear is away, or the halo in it would show stretched. */
      // EARS: for each ear (left, right), where R1's clip holds it before it comes home: a turn about its root. c = the root (fractions of the picture),
      // B = the turn (matrix minus one, by rows; px are square), t = a small slide (fractions of the width, + = right / down).
      var EARS = [{ c: [.36, .56], B: [-.03, .159, -.234, -.025], t: [-.00456, -.00386] }, { c: [.64, .56], B: [-.01, -.1765, .204, -.02], t: [.00492, .00211] }];
      var rmEarMask = function (ek, EAR, EARS) {
        var W = ek.width, H = ek.height, x2 = ek.getContext('2d'), im = x2.createImageData(W, H), px = im.data, n = EAR.length;
        var M = .009 * W, RT = .011 * W, XA = .336, XB = .372, FF = 2.4, RC = .006 * W, NT = 8;
        for (var i = 3; i < px.length; i += 4) px[i] = 255;
        var P = EAR.map(function (q) { return [q[0] * W, q[1] * H]; });
        var bx0 = W, by0 = H, by1 = 0; P.forEach(function (q) { bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]); });
        // SITE-OPT-2 (13 Dec): the same numbers with less work at the opening's first frame. The nearest-edge search does not depend on the ear, so it runs once
        // per spot and serves both ears; and a spot above the ceiling (h = 0) stays 0 for both, as the blank picture already is, so it is skipped before the search.
        var pad = Math.ceil(.15 * W), SD = EARS.map(function (E, side) {   // worked in the left ear's frame; the right ear is its mirror
          var sg = side ? -1 : 1; return { cx: (side ? 1 - E.c[0] : E.c[0]) * W, cy: E.c[1] * H, b0: E.B[0], b1: sg * E.B[1], b2: sg * E.B[2], b3: E.B[3], tx: sg * E.t[0] * W, ty: E.t[1] * W }; });
        for (var y = Math.max(0, Math.floor(by0 - pad)); y < Math.min(H, by1 + pad); y++) for (var x = Math.max(0, Math.floor(bx0 - pad)); x < Math.min(W, XB * W + 1); x++) {
          var qx = x + .5, qy = y + .5, best = 1e9, nx = 0, ny = 0, ins = false;
          var yc = P[0][1] + Math.max(0, P[0][0] - qx) * 1.2; for (var g = 0; g < NT; g++) if (qx >= P[g][0] && qx < P[g + 1][0]) yc = P[g][1] + (P[g + 1][1] - P[g][1]) * (qx - P[g][0]) / (P[g + 1][0] - P[g][0]);   // the ceiling: nothing above the ear's top edge may move (the antler's glow is 5 px away); left of the tip it slopes down, so the shape's edge stays in the dark
          var h = (qy - (yc - M - RC)) / RC; h = h < 0 ? 0 : h > 1 ? 1 : h; if (!h) continue;
          var hk = h * h * (3 - 2 * h);
          for (var a = 0, b = n - 1; a < n; b = a++) { var ax = P[a][0], ay = P[a][1], ex = P[b][0] - ax, ey = P[b][1] - ay;
            if ((ay > qy) !== (P[b][1] > qy) && qx < ex * (qy - ay) / ey + ax) ins = !ins;
            var t = ((qx - ax) * ex + (qy - ay) * ey) / (ex * ex + ey * ey); t = t < 0 ? 0 : t > 1 ? 1 : t; var ux = qx - ax - t * ex, uy = qy - ay - t * ey, dd = ux * ux + uy * uy; if (dd < best) { best = dd; nx = ux; ny = uy; } }
          var d = Math.sqrt(best), r = (qx / W - XA) / (XB - XA); r = r < 0 ? 0 : r > 1 ? 1 : r;
          var kr = 1 - r * r * (3 - 2 * r);
          for (var side = 0; side < SD.length; side++) { var S = SD[side], ko = 1;
            if (!ins && d > M) { var hx = qx - nx - S.cx, hy = qy - ny - S.cy, dx = S.b0 * hx + S.b1 * hy + S.tx, dy = S.b2 * hx + S.b3 * hy + S.ty;   // how far the nearest bit of the ear's edge travels
              var dl = Math.sqrt(dx * dx + dy * dy), c = dl ? ((nx * dx + ny * dy) / d / dl + .4) : 0; c = c < 0 ? 0 : c > 1 ? 1 : c; var R = RT + Math.max(0, FF * dl - RT) * c * c * (3 - 2 * c), u = (d - M) / R; ko = u >= 1 ? 0 : 1 - u * u * (3 - 2 * u); }
            ko *= hk;
            var o = (y * W + (side ? W - 1 - x : x)) * 4, fd = Math.min(1, 12 * (1 - ko)) * Math.max(0, Math.min(1, 10 * (ko - .005))) * kr;
            px[o + side] = Math.round(255 * ko * kr); px[o + 2] = Math.round(255 * (fd < 0 ? 0 : fd > 1 ? 1 : fd)); }   // blue: the eased-off band itself is drawn dark while the ear is away (what lies in it would show stretched)
        }
        x2.putImageData(im, 0, 0);
      };
      // the shader lines that turn v (where we draw) into w (where to read the deer), for e = 1 (at the clip's place) to 0 (home). A = height / width.
      var rmEarGLSL = function (EARS, A) {
        var f = function (n) { var s = n.toFixed(5); return s.indexOf('.') < 0 ? s + '.' : s; }, cc = function (E) { return 'vec2(' + f(E.c[0]) + ',' + f(E.c[1] * A) + ')'; }, bb = function (E) { return 'vec4(' + E.B.map(f).join(',') + ')'; }, tt = function (E) { return 'vec2(' + f(E.t[0]) + ',' + f(E.t[1]) + ')'; };
        return { fn: 'vec2 sr(vec2 u,float s,vec2 c,vec4 B,vec2 t){vec4 n=vec4(1.+s*B.x,s*B.y,s*B.z,1.+s*B.w);vec2 r=u-c-s*t;return c+vec2(n.w*r.x-n.y*r.y,n.x*r.y-n.z*r.x)/(n.x*n.w-n.y*n.z);}vec2 tv(vec2 u){return vec2(u.x,1.-u.y/' + f(A) + ');}',
          main: 'vec2 u=vec2(v.x,(1.-v.y)*' + f(A) + ');vec2 ba=vec2(0.),bz=vec2(1.);for(int i=0;i<8;i++){vec2 md=(ba+bz)*.5;vec2 gg=vec2(texture2D(k,tv(sr(u,md.x*e,' + cc(EARS[0]) + ',' + bb(EARS[0]) + ',' + tt(EARS[0]) + '))).r,texture2D(k,tv(sr(u,md.y*e,' + cc(EARS[1]) + ',' + bb(EARS[1]) + ',' + tt(EARS[1]) + '))).g)-md;vec2 sp=step(0.,gg);ba=mix(ba,md,sp);bz=mix(md,bz,sp);}vec2 kk=(ba+bz)*.5;kk*=step(.006,kk);vec2 w=tv(mix(mix(u,sr(u,kk.x*e,' + cc(EARS[0]) + ',' + bb(EARS[0]) + ',' + tt(EARS[0]) + '),step(.006,kk.x)),sr(u,kk.y*e,' + cc(EARS[1]) + ',' + bb(EARS[1]) + ',' + tt(EARS[1]) + '),step(.006,kk.y)));float fd=1.-texture2D(k,w).b*min(1.,e*4.);' };
      };
      var EG = rmEarGLSL(EARS, cv.height / cv.width);
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
      // d = the deer, m = the map (when each part appears), p = how far the drawing has come, b = the breath's lift.
      // s: this part has appeared. k: it has only just appeared (the bright tip).
      // R1: h = how this spot appears (a line, a line with the bright tip, colour, glow), w = how long it takes to come up
      /* p22c (his note, 8 Dec: "a greyish blur as the sigil is forming ... not feeling like ASMR"). The fog was this shader's own
         leading edge: (1) a ring of eight samples that laid a grey-blue haze (.55,.78,1) around every freshly drawn spot, strongest on the
         antlers; (2) the fresh-line whitening and the tip gain (up to x4.5) fell on the blue fill and on the art's soft, half-clear
         edges too, and white at half strength over the night sky is grey. Now nothing is painted outside the deer's own ink, and only a
         solid, already-white line (wl) is whitened or brightened; the fill and the soft edges arrive in their own blues, a touch brighter. */
      /* p22e (his pick, 9 Dec: "R1 is the ideal. R1 is the perfect"; open-R1.mp4 move by move). p = the line front (white strokes
         only, chin to antler tips); f = the colour front, one beat behind it, so the lines are seen white first (o8); g = the deer's own
         glow (o10): the colour comes in a little dim and reaches its full blues only as the glow comes; j = the seven jewel lines, rising
         from the forehead to the top (o8, the dotted lines between the antlers in the clip, 2.9 to 3.9 s). Nothing outside the ink. */
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, R1 ? '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform sampler2D d,m,k;uniform float p,b,g,f,j,e,z;varying vec2 v;' + EG.fn + 'void main(){' + EG.main + 'vec4 c=texture2D(d,w)*fd;vec4 mm=texture2D(m,w);float t=mm.r;vec3 un=c.rgb/max(c.a,.01);float hi=max(un.r,max(un.g,un.b));float lo=min(un.r,min(un.g,un.b));float wl=smoothstep(.62,.8,hi)*smoothstep(.55,.75,lo/max(hi,.01))*smoothstep(.55,.85,c.a);float sl=smoothstep(t,t+.02,p);float sf=smoothstep(t,t+.07,f);float s=mix(sf,max(sl,sf),wl);float gm=smoothstep(.3,.7,mm.b);float jt=clamp((v.y-.5)/.5,0.,1.);float sj=smoothstep(jt,jt+.1,j);s=mix(s,sj,gm);float ag=p-t;float hd=wl*sl*(1.-smoothstep(0.,.025,ag))*(1.-gm);float cool=1.-smoothstep(.03,.3,ag);float gr=1.-smoothstep(g*1.05-.3,g*1.05,length(w-vec2(.5)));float kd=mix(mix(z+(1.-z)*gr,1.,wl),1.,gm);vec3 q=mix(c.rgb,vec3(.86,.94,1.)*c.a,wl*cool*.6);vec4 o=vec4(q*(kd+b)+vec3(.84,.93,1.)*c.a*hd*.9,c.a)*s;o=min(o,1.);o.a=max(o.a,max(o.r,max(o.g,o.b)));gl_FragColor=o;}' : 'precision mediump float;uniform sampler2D d,m;uniform float p,b;varying vec2 v;void main(){vec4 c=texture2D(d,v);float t=texture2D(m,v).r*1.02;float s=smoothstep(t,t+.03,p);float k=s*(1.-smoothstep(0.,.1,p-t));gl_FragColor=vec4(c.rgb*(1.+1.3*k+b)+vec3(.55,.75,1.)*c.a*k*.55,c.a)*s;}'));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('rm link'); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      // the deer at the size it is shown, resampled by the browser itself, so the hand-over to the picture is pixel for pixel
      var c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; c2.getContext('2d').drawImage(deer, 0, 0, cv.width, cv.height);
      var tex = function (unit, src, pre) {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre ? 1 : 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      };
      tex(0, c2, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); tex(1, mapImg, false);
      gl.uniform1i(gl.getUniformLocation(pr, 'd'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'm'), 1);
      /* p22f, his note on the test (9 Dec): "the ears are a little bit lower than the final sigil. There just needs to be a subtle transition of
         the ears moving position so that it's not suddenly changing". Measured on R1's own frames (tools/fit2.mjs): each ear in the clip is the
         sigil's ear TURNED about its root, tip about 16 px lower and 7 px further out, root in place (EARS, above); the clip itself lifts them
         home between 3.7 and 4.5 s on an eased curve. So the drawn deer's ears start turned as the clip's are and lift the same way
         (e: 1 = at the clip's place, 0 = home). k = which spots belong to an ear (red: left, green: right; blue: the band drawn dark),
         worked out by rmEarMask from the ear's own outline; the shader finds, for each spot, the place in the ear that lands there. */
      if (R1) { var EAR = [[.1703, .4358], [.1967, .441], [.2233, .4491], [.25, .4572], [.2767, .4685], [.3033, .4798], [.33, .4928], [.3533, .5074], [.37, .5236], [.4, .5236], [.4, .6159], [.3467, .5939], [.3333, .5916], [.3067, .5906], [.28, .5884], [.2567, .5835], [.2367, .5754], [.22, .5624], [.205, .5462], [.1917, .5252], [.1817, .5025], [.175, .4798], [.1707, .4572]];   // the left ear's outline (the middle of its white line), fractions of the picture; its root end is cut by XB
        var ek = document.createElement('canvas'); ek.width = 550; ek.height = Math.round(550 * cv.height / cv.width); rmEarMask(ek, EAR, EARS);
        tex(2, ek, false); gl.uniform1i(gl.getUniformLocation(pr, 'k'), 2); gl.uniform1f(gl.getUniformLocation(pr, 'e'), 0); }
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (gl.getError()) throw new Error('rm gl');
      cv.className = 'rm-cv'; cv.setAttribute('aria-hidden', 'true');
      var dR = deer.getBoundingClientRect(), mR = mistEl.getBoundingClientRect();   // the picture's own (fractional) box, so the canvas lies on it to the hair
      cv.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop).toFixed(2) + 'px;width:' + dR.width.toFixed(2) + 'px;height:' + dR.height.toFixed(2) + 'px';
      mistEl.appendChild(cv);
      // p16: the glints' own canvas, wider than the deer by a margin so a glint on an outer tip is never cut
      var tc = null, tm = Math.ceil(dR.width * .1); if (R1) { tc = document.createElement('canvas'); tc.width = Math.round((dR.width + 2 * tm) * dpr); tc.height = Math.round((dR.height + 2 * tm) * dpr); tc.className = 'rm-cv'; tc.setAttribute('aria-hidden', 'true');
        tc.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft - tm).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop - tm).toFixed(2) + 'px;width:' + (dR.width + 2 * tm).toFixed(2) + 'px;height:' + (dR.height + 2 * tm).toFixed(2) + 'px'; mistEl.appendChild(tc); }
      var hyb = null;
      if (vid && !vid.error && !vid.__no) try {   // p22f: the clip's own canvas, over the drawing. p22h live fix (9 Dec, his note: "what is live is not what I have been watching"): no readyState test here; on a real line the clip is still arriving when this is built, and the start (wait for play, bounded at 700 ms) already decides
        var vW = dR.width / HY_BOX[2], vH = vW * HY_AR, vc = document.createElement('canvas'); vc.width = Math.round(vW * dpr); vc.height = Math.round(vH * dpr);
        var g2 = vc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (g2) { var sh2 = function (type, src) { var o = g2.createShader(type); g2.shaderSource(o, src); g2.compileShader(o); if (!g2.getShaderParameter(o, g2.COMPILE_STATUS)) throw new Error('hy shader'); return o; };
          var p2 = g2.createProgram(); g2.attachShader(p2, sh2(g2.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
          // s = the clip's frame; x = one clip pixel; k = the clip's own sky (taken away); h = a light sharpening (the clip is 480 wide)
          g2.attachShader(p2, sh2(g2.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D s;uniform vec2 x;uniform float h;varying vec2 v;void main(){vec3 c=texture2D(s,v).rgb;vec3 n=(texture2D(s,v+vec2(x.x,0.)).rgb+texture2D(s,v-vec2(x.x,0.)).rgb+texture2D(s,v+vec2(0.,x.y)).rgb+texture2D(s,v-vec2(0.,x.y)).rgb)*.25;c=max(c+h*(c-n),0.);vec3 k=vec3(.04,.075,.12);vec3 q=max(c-k,0.)/(1.-k);float e=smoothstep(0.,.1,v.x)*smoothstep(0.,.1,1.-v.x)*smoothstep(0.,.08,v.y)*smoothstep(0.,.1,1.-v.y);q=min(q*e,1.);gl_FragColor=vec4(q,max(q.r,max(q.g,q.b)));}'));
          g2.linkProgram(p2); if (!g2.getProgramParameter(p2, g2.LINK_STATUS)) throw new Error('hy link'); g2.useProgram(p2);
          g2.bindBuffer(g2.ARRAY_BUFFER, g2.createBuffer()); g2.bufferData(g2.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g2.STATIC_DRAW);
          var a2 = g2.getAttribLocation(p2, 'a'); g2.enableVertexAttribArray(a2); g2.vertexAttribPointer(a2, 2, g2.FLOAT, false, 0, 0);
          g2.activeTexture(g2.TEXTURE0); g2.bindTexture(g2.TEXTURE_2D, g2.createTexture()); g2.pixelStorei(g2.UNPACK_FLIP_Y_WEBGL, 1);
          g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_MIN_FILTER, g2.LINEAR); g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_MAG_FILTER, g2.LINEAR);
          g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_WRAP_S, g2.CLAMP_TO_EDGE); g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_WRAP_T, g2.CLAMP_TO_EDGE);
          g2.uniform1i(g2.getUniformLocation(p2, 's'), 0); g2.uniform2f(g2.getUniformLocation(p2, 'x'), 1 / (vid.videoWidth || 480), 1 / (vid.videoHeight || 500)); g2.uniform1f(g2.getUniformLocation(p2, 'h'), HY_SHARP);
          g2.viewport(0, 0, vc.width, vc.height); g2.clearColor(0, 0, 0, 0); g2.clear(g2.COLOR_BUFFER_BIT);
          vc.className = 'rm-cv'; vc.setAttribute('aria-hidden', 'true');
          vc.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft - HY_BOX[0] * vW).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop - HY_BOX[1] * vH).toFixed(2) + 'px;width:' + vW.toFixed(2) + 'px;height:' + vH.toFixed(2) + 'px';
          mistEl.appendChild(vc); hyb = { cv: vc, gl: g2, on: false, pt: 0, lv: -1, lt: 0, x0: HX0, seen: 0 }; }
      } catch (e) { hyb = null; }
      var tp = null;
      if (tc) try {   // each tip's moment: when the drawing reaches the antler's own end. p21c: its light is cut from the antler itself.
        /* p21c (his second note, 7 Dec: "not placed appropriately to the horn, and they're too circular. They need to just be the tips of the
           horn, so that kind of horned shape of light"; "less circular" was first asked in the part 19 voice note). No round sprite any more:
           each light is the antler's own last stretch. From the true end of the ink (the latest spot the drawing reaches there, jewels left
           out) it spreads back ALONG THE ANTLER, through the ink only and inside a narrow wedge, fading with the distance travelled: a white
           heart about .045 of the deer long, a blue haze about .085. So it has the horn's pointed shape and sits on the horn by construction. */
        var mw = mapImg.naturalWidth, mh = mapImg.naturalHeight, kc = document.createElement('canvas'); kc.width = mw; kc.height = mh;
        var kx = kc.getContext('2d', { willReadFrequently: true }); kx.drawImage(mapImg, 0, 0); var md = kx.getImageData(0, 0, mw, mh).data;
        kx.clearRect(0, 0, mw, mh); kx.drawImage(deer, 0, 0, mw, mh); var dd = kx.getImageData(0, 0, mw, mh).data;
        /* p22d (his words via the chief, 8 Dec: "one light becomes many ... absorbed"): each antler end, once drawn, rests as the SAME
           small glow as the first point at the chin (the gradient of .bc-sun__point in site.css, in the deer's own blues), and later
           slides back down its own antler, through the ink, into the body and fades (the way home is the drawing's road walked back:
           from the end, always to the neighbouring spot of ink the drawing reached a little earlier). */
        var RS = Math.max(3, Math.round(.009 * mw));
        var inkAt = function (x, y) { if (x < 0 || y < 0 || x >= mw || y >= mh) return false; var i = (y * mw + x) * 4; return dd[i + 3] >= 110 && md[i + 2] <= 127; };   // the deer's ink; never a jewel line (the map's blue mark)
        var gb = ((getComputedStyle(root).getPropertyValue('--glow-blue') || '').trim() || '96,164,255'), db = ((getComputedStyle(root).getPropertyValue('--deep-blue-rgb') || '').trim() || '42,113,170');
        var GS = 128, glow = document.createElement('canvas'); glow.width = GS; glow.height = GS; var gx2 = glow.getContext('2d'), gr = gx2.createRadialGradient(GS / 2, GS / 2, 0, GS / 2, GS / 2, GS / 2);
        gr.addColorStop(0, 'rgba(232,246,255,.98)'); gr.addColorStop(.06, 'rgba(150,214,250,.62)'); gr.addColorStop(.16, 'rgba(' + gb + ',.26)'); gr.addColorStop(.32, 'rgba(' + db + ',.1)'); gr.addColorStop(.62, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        gx2.fillStyle = gr; gx2.fillRect(0, 0, GS, GS);
        var ends = ANTLER_TIPS.map(function (tpt) {
          var tx0 = Math.floor(tpt[0] * mw), ty0 = Math.floor(tpt[1] * mh), bestR = -1, sx = tx0, sy = ty0, ex, ey;
          for (ey = -RS; ey <= RS; ey++) for (ex = -RS; ex <= RS; ex++) { if (ex * ex + ey * ey > RS * RS || !inkAt(tx0 + ex, ty0 + ey)) continue;
            var rv = md[((ty0 + ey) * mw + tx0 + ex) * 4]; if (rv > bestR) { bestR = rv; sx = tx0 + ex; sy = ty0 + ey; } }
          if (bestR < 0) bestR = md[(Math.min(mh - 1, ty0) * mw + Math.min(mw - 1, tx0)) * 4];
          var R2 = Math.round(.03 * mw), tR = bestR; for (ey = -R2; ey <= R2; ey++) for (ex = -R2; ex <= R2; ex++) if (ex * ex + ey * ey <= R2 * R2 && inkAt(sx + ex, sy + ey)) tR = Math.max(tR, md[((sy + ey) * mw + sx + ex) * 4]);   // p22d: it lights once the whole end is drawn, never ahead of its line
          return [tR / 255, (sx + .5) / mw, (sy + .5) / mh, Math.random() * 6.2832, 0]; });
        /* p22e (o9, the clip's small bright light on the head of every growing line): the heads are read from the map itself. The line
           front at a moment is the white-stroke ink whose drawing time is that moment (one map value, 0..255); its separate pieces are
           the heads. Each value keeps its heads (centre, size), largest first, at most four. */
        var wlAt = function (i) { var a = dd[i + 3] / 255; if (a < .55 || md[i + 2] > 127) return false; var r = dd[i] / 255 / a, g = dd[i + 1] / 255 / a, b = dd[i + 2] / 255 / a, hi = Math.max(r, g, b); return hi > .7 && Math.min(r, g, b) / hi > .65; };
        var heads = []; for (var hv0 = 0; hv0 < 256; hv0++) heads.push([]);
        var HJ = 7;   // pieces closer than this (map px) are one head
        for (var hy = 0; hy < mh; hy++) for (var hx = 0; hx < mw; hx++) { var hi0 = (hy * mw + hx) * 4; if (!wlAt(hi0)) continue;
          var hb = heads[md[hi0]], hk = -1; for (var hc = 0; hc < hb.length; hc++) if (Math.abs(hb[hc][0] / hb[hc][2] - hx) < HJ && Math.abs(hb[hc][1] / hb[hc][2] - hy) < HJ) { hk = hc; break; }
          if (hk < 0) hb.push([hx, hy, 1]); else { hb[hk][0] += hx; hb[hk][1] += hy; hb[hk][2]++; } }
        heads = heads.map(function (hb) { return hb.filter(function (q) { return q[2] >= 3; }).sort(function (a2, b2) { return b2[2] - a2[2]; }).slice(0, 4).map(function (q) { return [(q[0] / q[2] + .5) / mw, (q[1] / q[2] + .5) / mh]; }); });
        tp = { ends: ends, heads: heads, glow: glow, gs: GS, k: dR.width * dpr / mw, m: tm * dpr, w: dR.width * dpr, h: dR.height * dpr };
      } catch (e) { tp = null; }
      return { hy: hyb, tp: tp, tc: tc, tx: tc && tc.getContext('2d'), cv: cv, gl: gl, p: gl.getUniformLocation(pr, 'p'), b: gl.getUniformLocation(pr, 'b'), g: R1 ? gl.getUniformLocation(pr, 'g') : null, f: R1 ? gl.getUniformLocation(pr, 'f') : null, j: R1 ? gl.getUniformLocation(pr, 'j') : null, e: R1 ? gl.getUniformLocation(pr, 'e') : null, z: R1 ? gl.getUniformLocation(pr, 'z') : null };
    };
    var rmDropGl = function () {
      if (!rm || !rm.cv) return;
      try { var x = rm.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      if (rm.cv.parentNode) rm.cv.parentNode.removeChild(rm.cv); rm.cv = null;
    };
    var rmDropTips = function () { if (!rm || !rm.tc) return; if (rm.tc.parentNode) rm.tc.parentNode.removeChild(rm.tc); rm.tc = null; rm.tx = null; };   // p15: the stars outlive the drawing, so each goes on its own
    var hyDrop = function () { if (!rm || !rm.hy) return; var h = rm.hy; rm.hy = null;
      try { var x = h.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      if (h.cv.parentNode) h.cv.parentNode.removeChild(h.cv); try { vid.pause(); } catch (e) {}
      var v0 = vid, rel = function () { try { v0.removeAttribute('src'); v0.load(); if (window.__rmVid === v0) window.__rmVid = null; } catch (e) {} };   // p23: the clip's memory is let go, not only paused, in idle time
      whenQuiet(rel);
      if (rm.cv) rm.cv.style.opacity = ''; if (rm.tc) rm.tc.style.opacity = ''; };
    // SITE-SWEEP-A (his phone, 13 Dec: "when I'm swiping down too early, the ball ... stutters once and jumps"; his clip: the whole screen froze ~1.5 s with the light just under the header):
    // a scroll mid-opening ended it, and its teardown (two WebGL contexts lost, the clip let go, the page's opening classes removed) ran on fixed timers that landed in the flight.
    // Idle time is not enough: the GPU's share runs outside the script. Teardown now waits until no flight is on and the page has been still for a moment (8 s at most).
    var lastSc = 0; window.addEventListener('scroll', function () { lastSc = performance.now(); }, { passive: true });
    var whenQuiet = function (fn) {
      var t0 = performance.now(), tick = function () {
        var d = window.__deer && window.__deer.state(), n = performance.now();
        if (n - t0 < 8000 && ((d && (d.flying || d.handing)) || n - lastSc < 400)) { window.setTimeout(tick, 200); return; }
        if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 500 }); else fn();
      };
      window.setTimeout(tick, 280);
    };
    var HY_WAIT = 1500;   // how long the start waits for the clip to begin playing (was 700: too short for a first visit on an ordinary line)
    var rmNet = function () { window.clearTimeout(failT); failT = window.setTimeout(function () { if (!done) finish(true); }, RM.fail); };   // the stuck-run net counts from the real start, after any wait for the clip
    var rmDrop = function () { hyDrop(); rmDropGl(); rmDropTips(); };
    var rmSkip = function (now) { rmDrop(); rm.t0 = Math.min(rm.t0, now - RM.w0); rm.h0 = now - rm.t0; };   // frames too slow: the deer simply fades in and the wave starts now, or carries on (the clock never goes back)
    var rmEnd = function (fly) {   // the map's part is over, whatever state it was in: the real picture, whole
      if (!rm) return;
      if (fly) {   // p23 (his note, 11 Dec, a phone flick; Codex): a flick mid-opening took the forming deer away in one frame while the flying copy faded up (a pop).
        // Now the opening's own layers fade out over a quarter-beat under the copy, frozen where they were, and the hero's glow goes with them (the flight owns the deer from here).
        var lay = [rm.hy && rm.hy.cv, rm.cv, rm.tc, pt].filter(Boolean), r0 = rm;
        lay.forEach(function (el) { el.style.transition = 'opacity 240ms linear'; });
        window.requestAnimationFrame(function () { lay.forEach(function (el) { el.style.opacity = '0'; }); });
        wrap.style.setProperty('--rm-g', '0'); wrap.style.setProperty('--rm-gs', '1'); gate.style.opacity = '1'; gate.style.transform = '';
        var drop = function () { var k = rm; rm = r0; rmDrop(); rm = k; lay.forEach(function (el) { el.style.transition = ''; }); };
        whenQuiet(drop);   // measured: the drop is 69 ms at 4x CPU, and on a phone its GPU share froze the flight ~1.5 s: never mid-flight, never under a moving page
        return;
      }
      rmDrop();
      pt.style.opacity = '0'; gate.style.opacity = '1'; gate.style.transform = ''; wrap.style.setProperty('--rm-g', '1'); wrap.style.setProperty('--rm-gs', '1');
    };
    var frameMap = function (now) {
      if (done || heroDone) return;
      try {
        var t = now - rm.t0, hy = rm.hy, hx = 1;
        if (hy) {   // p22f: the clip is the clock while it plays; the drawing waits under it
          if (!hy.on) {
            if (vid.currentTime > 0 && !vid.paused) { hy.on = true; hy.lt = now; rmNet(); rm.t0 = now - vid.currentTime * 1000; if (rm.tc) rmDropTips(); root.classList.add('rmh');
              rm.hyOn = true; rm.G0 = HY_G0; rm.G1 = HY_G1; rm.w0 = HY_W0; rm.h0 = HY_E1 - 50;   /* the real picture comes up only once the ears are home */ rm.end = rm.h0 + RM.hT + RM.cvOut + 60; }
            else if (hy.fail || vid.error || now - hy.ask > HY_WAIT) { hyDrop(); hy = null; rm.t0 = now; root.classList.add('rmh-no'); rmNet(); if (dec8.swap(now)) return; }   // BACKUP-ANIM: the 8 Dec drawing   // no clip: the drawn opening, from its start
            else rm.t0 = now;
            t = now - rm.t0;
          }
          if (hy && hy.on) {
            if (!hy.cut) { var vt = vid.currentTime * 1000;
              t = Math.max(hy.pt, Math.min(t, vt + 50)); rm.t0 = now - t;   // never more than a frame ahead of the clip, never back
              if (vt !== hy.lv) { hy.lv = vt; hy.lt = now; } else if (now - hy.lt > 400) { hy.cut = true; hy.x0 = Math.min(hy.x0, t); root.classList.add('rmh-cut'); }   // the clip stalled: the drawn deer takes over now, on the page's own clock
            }
            hy.pt = t; hx = ss((t - hy.x0) / (HX1 - HX0));
            if (hx >= 1) { hyDrop(); hy = null; root.classList.add('rmh-x'); }
            else { try { var g2 = hy.gl, vn = vid.currentTime; if (vid.readyState >= 2 && vn !== hy.up) { hy.up = vn;   /* p23 (Codex): a new decoded frame only, never every display frame */ g2.texImage2D(g2.TEXTURE_2D, 0, g2.RGBA, g2.RGBA, g2.UNSIGNED_BYTE, vid); g2.clear(g2.COLOR_BUFFER_BIT); g2.drawArrays(g2.TRIANGLE_STRIP, 0, 4);
                if (!hy.seen && !hy.cut && t > 700 && vid.currentTime > .6) {   // p22h: once, is the clip's light really on the canvas? (the point and its first lines are at the chin by now.) A clip that plays but draws nothing would leave the hero empty for three seconds.
                  var cw = hy.cv.width, ch = hy.cv.height, bw = Math.max(1, Math.round(cw * .2)), bh = Math.max(1, Math.round(ch * .35)), px = new Uint8Array(bw * bh * 4), top = 0;
                  g2.readPixels(Math.round(cw * .4), Math.round(ch * .1), bw, bh, g2.RGBA, g2.UNSIGNED_BYTE, px);
                  for (var qi = 3; qi < px.length; qi += 16) if (px[qi] > top) top = px[qi];
                  hy.seen = 1; if (top < 40) { hy.cut = true; hy.x0 = Math.min(hy.x0, t); root.classList.add('rmh-cut'); } } } } catch (e) { hy.x0 = Math.min(hy.x0, t); }
              hy.cv.style.opacity = (1 - hx).toFixed(3); if (rm.cv) rm.cv.style.opacity = (hx / (1 - HY_CA * (1 - hx))).toFixed(3); }   /* OPENING-HANDOVER: with plain opacities (was hx) two half-clear layers let the light sag mid-fade (face 62 -> 52); the clip covers about HY_CA of the deer, so this weight keeps the sum of the two at one all through the fade */
          } else if (hy) { hy.cv.style.opacity = '0'; }
        }
        if (rm.cv && !force && t > RM.d0 && t < RM.d0 + RM.dT) {   // the watchdog: two runs of twelve frames, one after the other, each slower than 20 frames a second
          if (rm.last) { rm.sum += now - rm.last; if (++rm.n === 12) { if (rm.sum / 12 > 50) { if (++rm.slow === 2) { rmSkip(now); t = now - rm.t0; } } else rm.slow = 0; rm.n = 0; rm.sum = 0; } }
        }
        rm.last = now;
        var x = cl((t - RM.d0) / RM.dT), e = .75 * x + .25 * sine(x),   /* steady, so the lines are seen travelling; a soft start and landing */ br = Math.sin(Math.PI * cl((t - RM.b0) / RM.bT)), lit = ss((t - (R1 ? rm.lit0 : RM.litAt)) / RM.litT), hv = ss((t - rm.h0) / RM.hT);
        if (R1) { e = frontAt(t); br = 0; lit = ss((t - (rm.G0 || R1T.G0)) / ((rm.G1 || R1T.G1) - (rm.G0 || R1T.G0))); }   // p22e: lit is the deer's own glow (o10)
        var gU = R1 ? 1.1 * sine((t - R1T.J0) / (R1T.J1 - R1T.J0)) : 1.04 * gemE((t - rm.g0) / rm.gT);   // p20: the gem wave, on the drawing's own clock; p22e: the jewel lines rise
        var bS = R1 ? (rm.G0 || R1T.G0) - 100 : RM.litAt, bl = cl((t - bS) / (R1 ? 1600 : RM.litT));   // p24: the glow's clock (below), shared by the drawn deer's own glow
        if (rm.cv && !(hy && hy.on && hx <= 0)) { var gl = rm.gl;   /* p23: under the clip the drawn deer is unseen (opacity 0): drawn from its first visible frame */
          if (R1) { gl.uniform1f(rm.p, rm.hyOn ? 1 : e); gl.uniform1f(rm.f, rm.hyOn ? 1 : frontAt(t - R1T.FL)); gl.uniform1f(rm.j, rm.hyOn ? 1.1 : gU); gl.uniform1f(rm.e, rm.hyOn ? 1 - ss((t - HY_E0) / (HY_E1 - HY_E0)) : 0);   /* p22f: under the clip the drawn deer waits whole */ gl.uniform1f(rm.g, bl); gl.uniform1f(rm.b, 0); gl.uniform1f(rm.z, rm.hyOn ? HY_KD0 : .5); if (rm.hyOn) gl.uniform1f(rm.p, 2); }   /* p24 (his note: "from no glow to the full glow", spreading out): the picture's own soft glow comes up from the deer's centre outward on the glow's 1.6 s clock (was: evenly, in 0.55 s); it ends at full, as before */
          else { gl.uniform1f(rm.p, e * 1.15); gl.uniform1f(rm.b, .14 * br); if (rm.g) gl.uniform1f(rm.g, gU); }
          gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        var tipEnd = R1 ? rm.end : rm.g0 + rm.gT + 60;
        if (rm.tx && rm.tp) {   // p22e: a small light on the head of every growing line (o9); each antler end keeps its light, which fades where it is (his note, 9 Dec)
          var tx = rm.tx, F = e, tq = rm.tp, gw0 = tq.w * .2;   // the first point's own size (.bc-sun__point at scale .2)
          tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, rm.tc.width, rm.tc.height);
          tx.globalCompositeOperation = 'lighter';     // added onto the line's own light, never pasted over it
          var dot = function (fx, fy, al, sz) { if (al <= .002) return; tx.globalAlpha = Math.min(1, al); tx.drawImage(tq.glow, tq.m + fx * tq.w - sz / 2, tq.m + fy * tq.h - sz / 2, sz, sz); };
          if (tq.heads && F > 0 && F < 1) {   // the heads: the newest two map values, the newest brightest, so a head glides
            var fv = F * 255, v0 = Math.floor(fv), hOn = ss((t - R1T.L0) / 300) * (1 - ss((F - .97) / .03));
            for (var hv2 = v0; hv2 > v0 - 2 && hv2 >= 0; hv2--) { var hw = (1 - (fv - hv2) / 2) * hOn, hl = tq.heads[hv2];
              for (var hi2 = 0; hi2 < hl.length; hi2++) dot(hl[hi2][0], hl[hi2][1], hw * .95, gw0 * .9); }
          }
          for (var ei = 0; ei < tq.ends.length; ei++) { var en = tq.ends[ei], ain = ss((F - en[0] + .01) / .04);   // lit as its end is drawn
            if (ain <= 0) continue;
            var u = ss((t - R1T.A0 - en[4]) / (R1T.A1 - R1T.A0));   // then it fades where it is
            dot(en[1], en[2], ain * (.88 + .12 * Math.sin(t / 1100 + en[3])) * (1 - u), gw0); }
          tx.setTransform(1, 0, 0, 1, 0, 0);
          tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
          if (t >= tipEnd) rmDropTips();
        }
        if (R1 && hy && !hy.on) { pt.style.translate = ''; pt.style.opacity = '1'; pt.style.transform = 'scale(' + (.095 - .025 * Math.cos(Math.PI * now / 2200)).toFixed(3) + ')'; }   // LIVE BUG fix (12 Dec, his "a little pulse of light, and then only it starts"): while the clip is asked for, the waiting point stays lit and breathing as site.css had it (bc-point-wait, .07-.12), never a dark gap before the clip
        else if (R1 && hy && hy.on) { if (!hy.on0) hy.on0 = now; pt.style.opacity = (1 - ss((now - hy.on0) / 240)).toFixed(3); }   // p22f: the clip has its own first point and brow light; the waiting point hands over to it in a quarter second (was off at once)
        else if (R1) {
          // o1: the point at the chin tip, a wide soft halo drawing in to a small point, giving way as the first lines leave it; o5: a small light on the brow as the lines reach it
          if (t < R1T.S0) { pt.style.translate = ''; pt.style.opacity = (ss(t / 120) * (1 - ss((t - R1T.L0 - 150) / 450))).toFixed(3);
            pt.style.transform = 'scale(' + (.2 + .45 * (1 - ss(t / 300))).toFixed(3) + ')'; }
          else { var sb = (t - R1T.S0) / (R1T.S1 - R1T.S0); pt.style.translate = '0 0'; pt.style.opacity = (.85 * ss(sb / .25) * (1 - ss((sb - .3) / .7))).toFixed(3); pt.style.transform = 'scale(' + (.15 + .05 * sb).toFixed(3) + ')'; }
        } else {
        // the point of light: it swells as the deer grows out of it, then gives way to the brow's own halo
        pt.style.opacity = ((1 - .8 * lit + .12 * br) * (1 - ss((t - rm.h0) / RM.ptOut))).toFixed(3);
        pt.style.transform = 'scale(' + (.1 + .3 * sine(t / RM.ptS) + .08 * br).toFixed(3) + ')';
        }
        // p24 (his notes, 11 Dec: the glow "just appearing from nothing altogether ... it should just radiate out"; "I wanted to go
        // from no glow to the full glow that was there"): the round glow behind the deer (the brow's halo and the pool) is the same
        // glow as before, grown from the brow outward: none as the clip ends, then it spreads from small at the centre to its full
        // size over 1.6 s, its light coming up over the first 40%, slowing as it lands. It ends exactly the glow it was (scale 1,
        // opacity 1, nothing clipped; a mask, tried in 24c, cut the glow's soft rim and left it dimmer). The wave still ends at 6.4 s.
        // Transform and opacity only (the pool's scale is a number in site.css), written only while it changes.
        var gO = ss(bl / .4), gS = .2 + .8 * (1 - (1 - bl) * (1 - bl));
        if (rm.gw !== bl) { rm.gw = bl; gate.style.opacity = gO.toFixed(3); gate.style.transform = bl < 1 ? 'scale(' + gS.toFixed(3) + ')' : ''; wrap.style.setProperty('--rm-g', gO.toFixed(3)); wrap.style.setProperty('--rm-gs', gS.toFixed(3)); }
        // the hand-over: the real picture comes up under the canvas (the same pixels; only its glow arrives), then the canvas goes
        mistEl.style.setProperty('--bc-fm', (1 - hv).toFixed(3));
        if (hv >= 1 && rm.cv) { var cf = 1 - ss((t - rm.h0 - RM.hT) / RM.cvOut); rm.cv.style.opacity = cf.toFixed(3); if (cf <= 0) rmDropGl(); }   // p13: the drawing fades off the real picture over 0.35 s (it used to vanish in one frame: a visible step)
        // the one wave: words, sky, header, nearest first
        var k = cl((t - (rm.w0 || RM.w0)) / RM.wT);
        if (k > 0 && !rm.waveDone) {
          var R = rm.R1 * Math.pow(k, RM.wP), seen = R * EDGE * .81;
          hero.forEach(function (h) { setMask(h.el, revealMask(h, R, t)); });
          skyDraw(R * 1.15);
          if (!headOn && seen >= rm.headR) headerIn(false);
        }
        if (k < 1) { raf = window.requestAnimationFrame(frameMap); return; }
        if (!rm.waveDone) { rm.waveDone = true; if (!headOn) headerIn(false);
          hero.forEach(function (h) { setMask(h.el, ''); }); skyEnd(); }
        if (rm.tx && t < tipEnd) { raf = window.requestAnimationFrame(frameMap); return; }   // the stars finish their fade
        rm.allDone = true;
        if (rm.headDone) finish();
      } catch (x) { finish(true); }
    };
    /* BACKUP-ANIM (his words, 12 Dec 2026: "the dec 8 version exactly must be used"): when no clip plays, the drawn opening is the one
       live on 8 Dec (git 4c8d5f9), restored as it was. Between the two DEC8 marks below, every line is 4c8d5f9's site.js lines 1744 to 1925,
       copied unchanged, with one exception: the map is its own 8 Dec file, saved as sigil-flow-dec8.png (today's sigil-flow.png stays for the
       clip's hand-over). Without the 8 Dec grey fog (his answer, 12 Dec): the shader's haze ring (gw) is gone and only solid white lines (wl) are whitened or
       brightened at the drawing's front, as p22c did on 8 Dec; nothing else differs. It runs when no clip is asked for (HY false)
       and at the rmh-no switch (the clip failed, was refused or came too late). The clip opening and its hand-over are untouched. */
    var dec8 = (function () {
    var mapImg = null;   // LIVE BUG fix (12 Dec): on 8 Dec mapImg was declared outside the copied lines, so without this the 8 Dec map overwrote today's: the clip's drawing then had no map in time and Home fell to the stand-in
    var TIP_FADE = 600;   // his answer, 12 Dec 2026: "Yes, implement the 0.6s fade out same way it fades in (just for the backup animation)": each tip light rises and falls on one curve in 0.6 s (ms)
    // DEC8 start (verbatim 4c8d5f9, less the grey fog: his answer, 12 Dec 2026, "Yes, but without the grey fog")
    var R1 = !/[?&]rmv=0/.test(location.search);
    if (!weak && mistEl && wrap && pt && gate && root.classList.contains('bc-op')) { if (R1 && window.__rmDec8) mapImg = window.__rmDec8; else { mapImg = new Image(); mapImg.src = R1 ? 'assets/images/sigil-flow-dec8.png?v=202612072300p21c' : 'assets/images/sigil-reveal.webp?v=202612022300'; } }   // slow-line fix part 4: reuse the map the head script asked for early
    // p10 o23: the tip lights (one bright dot on each growing end of the line art; tools/mk-reveal-map-r1.mjs writes the track)
    // p15: the tip lights come from the flow map itself (no track file): a small star on every growing line end, and stars that rest on the last ends until the glow arrives
    // p20 (his note 2): a tip light comes only once its own antler end is fully drawn (TIP_AT past the front reaching it), and each hands over to the gems as the gem wave reaches it (no timer)
    var TIP_AT = .045;
    // p16: glints sit only on the ends of the antlers (each point snapped to the picture's own line end; fractions of the picture)
    /* p21c: the SIXTEEN true ends of the antlers, eight a side, found in the art as the spots where the ink ends (the last place the drawing
       reaches on each antler). The old list had a ninth each side, [.0663, .1377] and its mirror: that is the outer edge of a beam, not an
       end ("the horn on the right, it's not looking right"), and four others were being timed off a jewel or a beam beside them. */
    var ANTLER_TIPS = [[.3367, .0096], [.1307, .0386], [.0267, .1722], [.0398, .3715], [.1595, .2116], [.4068, .1689], [.408, .2815], [.2239, .2969],
                       [.6652, .0096], [.8693, .0386], [.9716, .1711], [.9625, .3675], [.8409, .2108], [.5943, .1689], [.5943, .2815], [.7761, .2991]];
    var TIP_HEART = 1.8, TIP_HAZE = 1.4;   // how strong the white heart and the blue haze of each tip light are (softer, not gone: L070)
    if (R1 && mapImg) root.classList.add('r1');   // the waiting point sits at the chin from the first frame
    /* EVERY timing of the drawn opening, in ms from its start (3 Dec, OPEN-TRIM: one movement, about 7 s, was 10.5).
       Retime here only. d0/dT the deer draws; w0/wT the one wave (words, sky, header), starting while the deer
       finishes; wP its easing power, wK how far past the screen it travels (x the reach; lower = less unseen tail);
       b0/bT the breath, under the wave; litAt/litT the brow's halo comes up; ptS the point's swell, ptOut its fade
       after the hand-over; h0/hT canvas hands over to the real picture; fail the stuck-run net (the two
       safety nets in site.css, "2 Dec, OPEN-1", mirror it). */
    var RM = { d0: 475, dT: 3800, g0: 3250, gT: 850, w0: 3500, wT: 2600, wP: 1.25, wK: 1.9, b0: 3800, bT: 1600, litAt: 3400, litT: 1100, ptS: 2000, ptOut: 950, h0: 4000, hT: 950, cvOut: 475, fail: 10000 };   // p21, one pulse (beat 950): d0 half a beat (was 400), dT four beats, hT one (was 900), cvOut half (was 350); h0 keeps the gems one and a half beats from the last tip. The wave (w0, wT) is his approved pace, untouched.
    //   // p19 (his note 2): half a second longer. g0/gT: the gems come in after the head and antlers, out from the brow
    // p20 (his note 1: "a gap before the second layer of colours"): g0/gT are now only the latest the gems may start. Their real start is read from the drawing itself (rm.g0, in go()):
    // the moment the last antler tip is reached; they then flow without a pause into the hand-over's glow (rm.gT).
    var F_K = 1.46, drawE = function (x) { return .6 * x + .4 * sine(x); }, gemE = function (u) { u = cl(u); return 1 - Math.pow(1 - u, 1.5); };   // the drawing's front; the gem wave (no slow start, a soft landing)
    var gemAt = function (fx, fy, asp) { var gx = fx - .5, gy = (fy - .5364) * asp; return cl((Math.sqrt(gx * gx + gy * gy) - .05) / .55) * .8; };   // when the gem wave reaches a spot (the shader's own rule)
    var rmMake = function () {
      if (!mapImg || !mapImg.complete || !mapImg.naturalWidth || !deer.complete || !deer.naturalWidth) return null;
      mistEl.style.position = 'relative';
      var w = deer.offsetWidth, h = deer.offsetHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return null;
      var cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: !force });
      if (!gl) return null;
      var sh = function (type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('rm shader'); return o; };
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
      // d = the deer, m = the map (when each part appears), p = how far the drawing has come, b = the breath's lift.
      // s: this part has appeared. k: it has only just appeared (the bright tip).
      // R1: h = how this spot appears (a line, a line with the bright tip, colour, glow), w = how long it takes to come up
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, R1 ? 'precision mediump float;uniform sampler2D d,m;uniform float p,b,g;varying vec2 v;float fr(vec2 u){return texture2D(m,clamp(u,0.,1.)).r;}void main(){vec4 c=texture2D(d,v);float t=fr(v);float lum=dot(c.rgb,vec3(.3,.55,.15))/max(c.a,.01);float ln=smoothstep(.3,.5,lum);vec3 un=c.rgb/max(c.a,.01);float hi=max(un.r,max(un.g,un.b));float lo=min(un.r,min(un.g,un.b));float wl=smoothstep(.62,.8,hi)*smoothstep(.55,.75,lo/max(hi,.01))*smoothstep(.55,.85,c.a);float tt=t+(1.-ln)*.1;float s=smoothstep(tt,tt+.06,p);float gm=smoothstep(.3,.7,texture2D(m,v).b);float dB=length((v-vec2(.5,.4636))*vec2(1.,' + (h / w).toFixed(4) + '));float gt=clamp((dB-.05)/.55,0.,1.)*.8;float sg=smoothstep(gt,gt+.12,g);float gk=sg*(1.-smoothstep(.02,.16,g-gt));s=mix(s,sg,gm);float ag=p-t;float tip=wl*s*(1.-smoothstep(0.,.07,ag));float cool=1.-smoothstep(.04,.32,ag);vec3 q=mix(c.rgb,vec3(.86,.94,1.)*c.a,wl*cool*.7);float tg=.45+1.75*smoothstep(.15,1.,t);vec4 o=vec4(q*(1.+1.6*tg*tip+b+1.5*gk*gm)+vec3(.9,.95,1.)*c.a*gk*gm*.35+vec3(.55,.75,1.)*c.a*tip*.6*tg,c.a)*s;o=min(o,1.);o.a=max(o.a,max(o.r,max(o.g,o.b)));gl_FragColor=o;}' : 'precision mediump float;uniform sampler2D d,m;uniform float p,b;varying vec2 v;void main(){vec4 c=texture2D(d,v);float t=texture2D(m,v).r*1.02;float s=smoothstep(t,t+.03,p);float k=s*(1.-smoothstep(0.,.1,p-t));gl_FragColor=vec4(c.rgb*(1.+1.3*k+b)+vec3(.55,.75,1.)*c.a*k*.55,c.a)*s;}'));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('rm link'); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      // the deer at the size it is shown, resampled by the browser itself, so the hand-over to the picture is pixel for pixel
      var c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; c2.getContext('2d').drawImage(deer, 0, 0, cv.width, cv.height);
      var tex = function (unit, src, pre) {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre ? 1 : 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      };
      tex(0, c2, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); tex(1, mapImg, false);
      gl.uniform1i(gl.getUniformLocation(pr, 'd'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'm'), 1);
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (gl.getError()) throw new Error('rm gl');
      cv.className = 'rm-cv'; cv.setAttribute('aria-hidden', 'true');
      var dR = deer.getBoundingClientRect(), mR = mistEl.getBoundingClientRect();   // the picture's own (fractional) box, so the canvas lies on it to the hair
      cv.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop).toFixed(2) + 'px;width:' + dR.width.toFixed(2) + 'px;height:' + dR.height.toFixed(2) + 'px';
      mistEl.appendChild(cv);
      // p16: the glints' own canvas, wider than the deer by a margin so a glint on an outer tip is never cut
      var tc = null, tm = Math.ceil(dR.width * .1); if (R1) { tc = document.createElement('canvas'); tc.width = Math.round((dR.width + 2 * tm) * dpr); tc.height = Math.round((dR.height + 2 * tm) * dpr); tc.className = 'rm-cv'; tc.setAttribute('aria-hidden', 'true');
        tc.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft - tm).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop - tm).toFixed(2) + 'px;width:' + (dR.width + 2 * tm).toFixed(2) + 'px;height:' + (dR.height + 2 * tm).toFixed(2) + 'px'; mistEl.appendChild(tc); }
      var tp = null;
      if (tc) try {   // each tip's moment: when the drawing reaches the antler's own end. p21c: its light is cut from the antler itself.
        /* p21c (his second note, 7 Dec: "not placed appropriately to the horn, and they're too circular. They need to just be the tips of the
           horn, so that kind of horned shape of light"; "less circular" was first asked in the part 19 voice note). No round sprite any more:
           each light is the antler's own last stretch. From the true end of the ink (the latest spot the drawing reaches there, jewels left
           out) it spreads back ALONG THE ANTLER, through the ink only and inside a narrow wedge, fading with the distance travelled: a white
           heart about .045 of the deer long, a blue haze about .085. So it has the horn's pointed shape and sits on the horn by construction. */
        var mw = mapImg.naturalWidth, mh = mapImg.naturalHeight, kc = document.createElement('canvas'); kc.width = mw; kc.height = mh;
        var kx = kc.getContext('2d', { willReadFrequently: true }); kx.drawImage(mapImg, 0, 0); var md = kx.getImageData(0, 0, mw, mh).data;
        kx.clearRect(0, 0, mw, mh); kx.drawImage(deer, 0, 0, mw, mh); var dd = kx.getImageData(0, 0, mw, mh).data;
        var RS = Math.max(3, Math.round(.009 * mw)), L1 = .045 * mw, L2 = .085 * mw, LM = L2 * 1.35, BX = Math.ceil(LM) + 5, NB = 2 * BX + 1;
        var hc = ((getComputedStyle(root).getPropertyValue('--glow-blue') || '').trim() || '96,164,255').split(',').map(Number); if (hc.length < 3 || hc.some(isNaN)) hc = [96, 164, 255];
        var inkAt = function (x, y) { if (x < 0 || y < 0 || x >= mw || y >= mh) return false; var i = (y * mw + x) * 4; return dd[i + 3] >= 110 && md[i + 2] <= 127; };   // the deer's ink; never a jewel line (the map's blue mark)
        var blur = function (src, taps) { var r = (taps - 1) / 2, t2 = new Float32Array(NB * NB), o = new Float32Array(NB * NB), x, y, k, sm0;
          for (y = 0; y < NB; y++) for (x = 0; x < NB; x++) { sm0 = 0; for (k = -r; k <= r; k++) { var xx = x + k; if (xx >= 0 && xx < NB) sm0 += src[y * NB + xx]; } t2[y * NB + x] = sm0 / taps; }
          for (y = 0; y < NB; y++) for (x = 0; x < NB; x++) { sm0 = 0; for (k = -r; k <= r; k++) { var yy = y + k; if (yy >= 0 && yy < NB) sm0 += t2[yy * NB + x]; } o[y * NB + x] = sm0 / taps; }
          return o; };
        var ends = ANTLER_TIPS.map(function (tpt) {
          var tx0 = Math.floor(tpt[0] * mw), ty0 = Math.floor(tpt[1] * mh), bestR = -1, sx = tx0, sy = ty0, ex, ey;
          for (ey = -RS; ey <= RS; ey++) for (ex = -RS; ex <= RS; ex++) { if (ex * ex + ey * ey > RS * RS || !inkAt(tx0 + ex, ty0 + ey)) continue;
            var rv = md[((ty0 + ey) * mw + tx0 + ex) * 4]; if (rv > bestR) { bestR = rv; sx = tx0 + ex; sy = ty0 + ey; } }
          if (bestR < 0) bestR = md[(Math.min(mh - 1, ty0) * mw + Math.min(mw - 1, tx0)) * 4];
          // how far each spot of ink is from the end, travelling through the ink and never past the end's own moment (a small heap; about a thousand spots)
          var D = new Float64Array(NB * NB).fill(1e9), hk = [0], hv = [BX * NB + BX], ox = sx - BX, oy = sy - BX; D[BX * NB + BX] = 0;
          while (hk.length) { var d0 = hk[0], v0 = hv[0], lk = hk.pop(), lv = hv.pop(), n = hk.length;
            if (n) { var i0 = 0; for (;;) { var c = 2 * i0 + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (lk <= hk[c]) break; hk[i0] = hk[c]; hv[i0] = hv[c]; i0 = c; } hk[i0] = lk; hv[i0] = lv; }
            if (d0 > D[v0]) continue; var bx = v0 % NB, by = (v0 / NB) | 0;
            for (ey = -1; ey <= 1; ey++) for (ex = -1; ex <= 1; ex++) { if (!ex && !ey) continue; var qx = bx + ex, qy = by + ey; if (qx < 0 || qy < 0 || qx >= NB || qy >= NB || !inkAt(ox + qx, oy + qy) || md[((oy + qy) * mw + ox + qx) * 4] > bestR + 1) continue;
              var nd = d0 + (ex && ey ? 1.4142 : 1), qi = qy * NB + qx; if (nd > LM || nd >= D[qi]) continue; D[qi] = nd;
              var j0 = hk.length; hk.push(nd); hv.push(qi); while (j0) { var pj = (j0 - 1) >> 1; if (hk[pj] <= nd) break; hk[j0] = hk[pj]; hv[j0] = hv[pj]; j0 = pj; } hk[j0] = nd; hv[j0] = qi; } }
          // which way the antler runs back from its end: toward the ink a little way down it
          var cxn = 0, cyn = 0, cn = 0, i, x, y;
          for (i = 0; i < NB * NB; i++) { if (D[i] < 7 || D[i] > .6 * L2) continue; x = i % NB; y = (i / NB) | 0; if (md[((oy + y) * mw + ox + x) * 4] >= bestR - 2) continue; cxn += x - BX; cyn += y - BX; cn++; }
          var un = Math.sqrt(cxn * cxn + cyn * cyn) || 1, ux = cn ? cxn / un : 0, uy = cn ? cyn / un : 1;
          var w1 = new Float32Array(NB * NB), w2 = new Float32Array(NB * NB);
          for (i = 0; i < NB * NB; i++) { if (D[i] > 1e8) continue; x = i % NB - BX; y = ((i / NB) | 0) - BX; var s = x * ux + y * uy, cr = Math.abs(x * uy - y * ux); if (s < -1.5 || cr > 2.5 + .42 * Math.max(s, 0)) continue;
            var di = ((oy + y + BX) * mw + ox + x + BX) * 4, hi = Math.max(dd[di], dd[di + 1], dd[di + 2]), lo = Math.min(dd[di], dd[di + 1], dd[di + 2]);
            w1[i] = Math.pow(Math.max(0, 1 - D[i] / L1), 1.5) * (hi >= 170 && hi - lo <= .45 * hi ? 1 : .55); w2[i] = Math.pow(Math.max(0, 1 - D[i] / L2), 2); }
          w1 = blur(w1, 3); w2 = blur(blur(w2, 5), 5);
          var sp = document.createElement('canvas'); sp.width = NB; sp.height = NB; var sx2 = sp.getContext('2d'), id = sx2.createImageData(NB, NB), px = id.data;
          for (i = 0; i < NB * NB; i++) { var h1 = Math.min(1, w1[i] * TIP_HEART), h2 = w2[i] * TIP_HAZE, r = Math.min(255, 255 * h1 + hc[0] * h2), g = Math.min(255, 255 * h1 + hc[1] * h2), b = Math.min(255, 255 * h1 + hc[2] * h2), al = Math.max(r, g, b) / 255;
            if (al > .004) { px[i * 4] = r / al; px[i * 4 + 1] = g / al; px[i * 4 + 2] = b / al; px[i * 4 + 3] = 255 * al; } }
          sx2.putImageData(id, 0, 0);
          return [bestR / 255, (sx + .5) / mw, (sy + .5) / mh, Math.random() * 6.2832, 0, gemAt(tpt[0], tpt[1], dR.height / dR.width), sp]; });
        tp = { ends: ends, nb: NB, k: dR.width * dpr / mw, m: tm * dpr, w: dR.width * dpr, h: dR.height * dpr };
      } catch (e) { tp = null; }
      return { tp: tp, tc: tc, tx: tc && tc.getContext('2d'), cv: cv, gl: gl, p: gl.getUniformLocation(pr, 'p'), b: gl.getUniformLocation(pr, 'b'), g: R1 ? gl.getUniformLocation(pr, 'g') : null };
    };
    var rmDropGl = function () {
      if (!rm || !rm.cv) return;
      try { var x = rm.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      if (rm.cv.parentNode) rm.cv.parentNode.removeChild(rm.cv); rm.cv = null;
    };
    var rmDropTips = function () { if (!rm || !rm.tc) return; if (rm.tc.parentNode) rm.tc.parentNode.removeChild(rm.tc); rm.tc = null; rm.tx = null; };   // p15: the stars outlive the drawing, so each goes on its own
    var rmDrop = function () { rmDropGl(); rmDropTips(); };
    var rmSkip = function (now) { rmDrop(); rm.t0 = Math.min(rm.t0, now - RM.w0); rm.h0 = now - rm.t0; };   // frames too slow: the deer simply fades in and the wave starts now, or carries on (the clock never goes back)
    var rmEnd = function () {   // the map's part is over, whatever state it was in: the real picture, whole
      if (!rm) return; rmDrop();
      pt.style.opacity = '0'; gate.style.opacity = '1'; wrap.style.setProperty('--rm-g', '1');
    };
    var frameMap = function (now) {
      if (done || heroDone) return;
      try {
        var t = now - rm.t0;
        if (rm.cv && !force && t > RM.d0 && t < RM.d0 + RM.dT) {   // the watchdog: two runs of twelve frames, one after the other, each slower than 20 frames a second
          if (rm.last) { rm.sum += now - rm.last; if (++rm.n === 12) { if (rm.sum / 12 > 50) { if (++rm.slow === 2) { rmSkip(now); t = now - rm.t0; } } else rm.slow = 0; rm.n = 0; rm.sum = 0; } }
        }
        rm.last = now;
        var x = cl((t - RM.d0) / RM.dT), e = .75 * x + .25 * sine(x),   /* steady, so the lines are seen travelling; a soft start and landing */ br = Math.sin(Math.PI * cl((t - RM.b0) / RM.bT)), lit = ss((t - RM.litAt) / RM.litT), hv = ss((t - rm.h0) / RM.hT);
        if (R1) { e = .6 * x + .4 * sine(x); br = 0; }   // p12: one steady climb along the lines (front 0..1 by ~70%), then colour settles behind it; nothing peaks
        var gU = 1.04 * gemE((t - rm.g0) / rm.gT);   // p20: the gem wave, on the drawing's own clock
        if (rm.cv) { var gl = rm.gl; gl.uniform1f(rm.p, R1 ? e * F_K : e * 1.15); gl.uniform1f(rm.b, R1 ? .25 * ss((t - (RM.h0 - 300)) / 700) * (1 - hv) : .14 * br); if (rm.g) gl.uniform1f(rm.g, gU); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        var tipEnd = rm.g0 + rm.gT + 60;   // p20: the last tip light has handed over once the gem wave has passed the outermost tip
        if (rm.tx && rm.tp) {   // p15: a light on each antler end; p19: it holds, bright, until the gems come; p20: it comes when its end is fully drawn and goes as the gems reach it
          var tx = rm.tx, F = e * F_K, nb = rm.tp.nb, k0 = rm.tp.k;
          tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, rm.tc.width, rm.tc.height);
          tx.globalCompositeOperation = 'lighter';     // p18 (his note 1): added onto the line's own light, never pasted over it
          for (var ei = 0; ei < rm.tp.ends.length; ei++) { var en = rm.tp.ends[ei], dd2 = F - en[0] - TIP_AT, ain = ss(dd2 / .046), tf = 1 - ss((gU - en[5] - .02) / .33);   /* p21: it comes up in an eighth of a beat (was ~90 ms; still a spark, not a fade) and hands over to the gems across half a beat */ if (ain <= 0 || tf <= 0) continue;
            if (en[7] == null) en[7] = t; var ld = t - en[7]; if (ld >= TIP_FADE) continue; var lf = Math.sin(Math.PI * ld / TIP_FADE);   // up and gone in 0.6 s, fading out the way it faded in
            // it flares as its end completes (brightest on the highest tips), then stays a clear white light
            var pk = Math.exp(-(dd2 - .03) * (dd2 - .03) / .0011), hiT = .55 + .45 * ss((en[0] - .55) / .4), set = ss(dd2 / .12);
            var tk = .5 + .5 * Math.sin(t / 700 + en[3]), ea = lf * tf * Math.max(hiT * (.45 + .75 * pk), set * (1.45 + .2 * tk));
            // p21c: the light is the antler's own end (its sprite was cut from the ink in rmMake); it swells a little about the very tip as it flares, never round
            var cx2 = rm.tp.m + en[1] * rm.tp.w, cy2 = rm.tp.m + en[2] * rm.tp.h, kk = k0 * (.92 + .1 * pk * hiT + .06 * set + .03 * tk * set), hf = nb * kk / 2;
            tx.globalAlpha = Math.min(1, ea); tx.drawImage(en[6], cx2 - hf, cy2 - hf, nb * kk, nb * kk);
            if (ea > 1) { tx.globalAlpha = Math.min(1, (ea - 1) * .7); tx.drawImage(en[6], cx2 - hf, cy2 - hf, nb * kk, nb * kk); } }   // while it holds: a second pass, so the heart is a clear white
          tx.setTransform(1, 0, 0, 1, 0, 0);
          tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
          if (t >= tipEnd) rmDropTips();
        }
        if (R1) {
          // the point of light: small, at the chin tip, there before any line; it gives way as the first lines leave it
          pt.style.opacity = (ss(t / (RM.d0 + .04 * RM.dT)) * (1 - ss((x - .1) / .18))).toFixed(3);
          pt.style.transform = 'scale(' + (.2 + .03 * sine(t / 900) + .28 * (1 - ss(t / 700))).toFixed(3) + ')';   // p10 o24: a wide soft halo first, drawing in to the chin point   // site.css (html.r1) holds it at the chin
        } else {
        // the point of light: it swells as the deer grows out of it, then gives way to the brow's own halo
        pt.style.opacity = ((1 - .8 * lit + .12 * br) * (1 - ss((t - rm.h0) / RM.ptOut))).toFixed(3);
        pt.style.transform = 'scale(' + (.1 + .3 * sine(t / RM.ptS) + .08 * br).toFixed(3) + ')';
        }
        gate.style.opacity = lit.toFixed(3); wrap.style.setProperty('--rm-g', lit.toFixed(3));
        // the hand-over: the real picture comes up under the canvas (the same pixels; only its glow arrives), then the canvas goes
        mistEl.style.setProperty('--bc-fm', (1 - hv).toFixed(3));
        if (hv >= 1 && rm.cv) { var cf = 1 - ss((t - rm.h0 - RM.hT) / RM.cvOut); rm.cv.style.opacity = cf.toFixed(3); if (cf <= 0) rmDropGl(); }   // p13: the drawing fades off the real picture over 0.35 s (it used to vanish in one frame: a visible step)
        // the one wave: words, sky, header, nearest first
        var k = cl((t - RM.w0) / RM.wT);
        if (k > 0 && !rm.waveDone) {
          var R = rm.R1 * Math.pow(k, RM.wP), seen = R * EDGE * .81;
          hero.forEach(function (h) { setMask(h.el, revealMask(h, R, t)); });
          skyDraw(R * 1.15);
          if (!headOn && seen >= rm.headR) headerIn(false);
        }
        if (k < 1) { raf = window.requestAnimationFrame(frameMap); return; }
        if (!rm.waveDone) { rm.waveDone = true; if (!headOn) headerIn(false);
          hero.forEach(function (h) { setMask(h.el, ''); }); skyEnd(); }
        if (rm.tx && t < tipEnd) { raf = window.requestAnimationFrame(frameMap); return; }   // the stars finish their fade
        rm.allDone = true;
        if (rm.headDone) finish();
      } catch (x) { finish(true); }
    };
    // DEC8 end
    if (!HY && mapImg) window.__rmMap = mapImg;   // no clip: beacon.js waits for this map before the opening begins, as it did on 8 Dec
    // what go() did on 8 Dec once rm was made (4c8d5f9 lines 2013 to 2018)
    var setup = function (r, now) {
      r.d8 = true; r.t0 = now; r.h0 = RM.h0; r.n = 0; r.sum = 0; r.slow = 0;
      var fTop = .78, xa = 0, xb = 1; if (r.tp) { fTop = 0; r.tp.ends.forEach(function (q) { fTop = Math.max(fTop, q[0]); }); }
      for (var bi = 0; bi < 22; bi++) { var xm = (xa + xb) / 2; if (F_K * drawE(xm) < fTop + .02) xa = xm; else xb = xm; }
      r.g0 = r.g ? Math.min(RM.g0, RM.d0 + xa * RM.dT) : RM.g0; r.gT = Math.max(RM.gT, RM.h0 + 100 - r.g0);
    };
    // the rmh-no switch: the clip is not coming, so today's drawing (made under it, nothing shown yet) gives way to the 8 Dec one from its start
    var swap = function (now) {
      var r = null; try { r = rmMake(); } catch (x) { r = null; }
      if (!r) return false;   // the 8 Dec map is not in: today's drawing carries on, as before this change
      rmDropGl(); rmDropTips();
      r.R1 = rm.R1; r.headR = rm.headR; r.headDone = rm.headDone; rm = r; setup(r, now);
      pt.style.translate = ''; gate.style.transform = ''; wrap.style.removeProperty('--rm-gs');   // today's waiting values, gone: 8 Dec never set them
      raf = window.requestAnimationFrame(frameMap); return true;
    };
    return { make: rmMake, setup: setup, swap: swap, frame: frameMap };
    }());
    /* the edge: slow lobes and finer billows, each drifting its own way (radius stays within 1 +/- .19) */
    var LOBES = [[3, .07], [5, .05], [7, .034], [11, .02], [17, .012]].map(function (l) {
      return { n: l[0], a: l[1], p: Math.random() * 6.2832, w: (Math.random() - .5) * .0016 };
    });
    var shape = function (th, t) { var s = 1; for (var i = 0; i < LOBES.length; i++) { var l = LOBES[i]; s += l.a * Math.sin(l.n * th + l.p + l.w * t); } return s; };
    var NL = 10, EDGE = .8;   // ten soft lobes; the eye reads the edge at about .8 of the outer reach
    var lobeTurn = Math.random() * 6.2832;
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
    var LINE_AT = 0, WORDS_AT = 240;   // p21: a quarter-beat (was 300);   // 2 Dec (his note: faster still): words 450 -> 300 ms after the line;   // 29 Nov (his note: header "a little too slow"): words 800 -> 450 ms after the line;   // round 20 (his note: "I just wanted that simple golden line to start from the centre"): no pulse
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
      later(function () { if (rm && !rm.allDone) { rm.headDone = true; return; } finish(); }, WORDS_AT + 900);   // with the reveal map the header may be in before the wave has reached the corners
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
      root.classList.remove('hw', 'hw-run', 'hw-fast', 'hw-line', 'rm');
      if (rm) { mistEl.style.position = ''; [pt, gate].forEach(function (el) { el.style.opacity = ''; el.style.transform = ''; el.style.translate = ''; }); wrap.style.removeProperty('--rm-g'); wrap.style.removeProperty('--rm-gs'); }
      if (night) night.style.display = 'none';
      items.forEach(function (el) { el.classList.remove('hw-in'); el.style.transitionDelay = ''; });
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { window.setTimeout(function () { root.classList.remove('hw-settle'); }, 50); }); });
    };
    var heroDone = false;
    var heroEnd = function (fly) {
      if (heroDone) return; heroDone = true;
      if (raf) window.cancelAnimationFrame(raf);
      hero.forEach(function (h) { setMask(h.el, ''); });
      if (mistEl) mistEl.style.setProperty('--bc-fm', '0');
      rmEnd(fly); skyEnd();
    };
    var finish = function (fast) {
      if (done) return; done = true; started = true;
      window.clearTimeout(failT);
      if (fast === true) { timers.forEach(window.clearTimeout); headOn = false; headerIn(true); }
      else headerIn(true);
      heroEnd(fast === true && window.scrollY > 2);
      window.setTimeout(function () { whenQuiet(cleanup); }, 1320);   // the classes leaving restyle the whole page: not under a flight either (SITE-SWEEP-A)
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
          try { rm = HY ? rmMake() : dec8.make(); } catch (x) { rm = null; }   // BACKUP-ANIM: no clip asked for, the 8 Dec drawing
 if (!rm) root.classList.remove('r1');
          if (rm) {
            var vw = window.innerWidth, vh = window.innerHeight;
            var reach = Math.max(Math.hypot(cx, cy), Math.hypot(vw - cx, cy), Math.hypot(cx, vh - cy), Math.hypot(vw - cx, vh - cy));
            rm.R1 = reach * RM.wK; rm.headR = Math.max(0, cy - lineY) * .95; if (headEarly) rm.headDone = true; rm.t0 = performance.now(); rm.h0 = RM.h0; rm.n = 0; rm.sum = 0; rm.slow = 0;
            // p20: the gems start as the drawing reaches the last antler tip (found by asking the drawing's own clock), never later than g0, and land as the hand-over's glow begins
            var fTop = .78, xa = 0, xb = 1; if (rm.tp) { fTop = 0; rm.tp.ends.forEach(function (q) { fTop = Math.max(fTop, q[0]); }); }
            for (var bi = 0; bi < 22; bi++) { var xm = (xa + xb) / 2; if (F_K * drawE(xm) < fTop + (R1 ? TIP_AT + .06 : .02)) xa = xm; else xb = xm; }
            if (!HY) dec8.setup(rm, rm.t0);   // BACKUP-ANIM: 8 Dec's own clock
            else if (R1) {   // p22d: the last antler end is lit; the lights rest (aR), go home (aT) as the radiance swells, the jewels come out on the breath out, then the hand-over
              rm.h0 = R1T.G1 - 150; rm.end = rm.h0 + RM.hT + RM.cvOut + 60;   // p22e: the canvas hands over to the real picture as the glow lands (the same pixels)
              if (rm.tp) rm.tp.ends.forEach(function (q) { q[4] = (.4 - q[2]) * 300; });   // the highest ends dim first, a little apart
              if (rm.hy) { rm.hy.ask = rm.t0; try { vid.__go = true; vid.currentTime = 0; var pl = vid.play(); if (pl && pl.catch) pl.catch(function () { if (rm && rm.hy) rm.hy.fail = true; }); } catch (e) { rm.hy.fail = true; } }
            } else { rm.g0 = rm.g ? Math.min(RM.g0, RM.d0 + xa * RM.dT) : RM.g0; rm.gT = Math.max(RM.gT, RM.h0 + 100 - rm.g0); }
            setMask(mistEl, 'none');
          }
          hero = (rm ? heroEls.filter(function (el) { return el !== mistEl; }) : heroEls).map(function (el) { var r = el.getBoundingClientRect(); return { el: el, x: cx - r.left, y: cy - r.top }; });
          hero.forEach(function (h) { setMask(h.el, 'radial-gradient(circle 1px at ' + f1(h.x) + ' ' + f1(h.y) + ', transparent 0%, transparent 100%)'); });
        }
        if (mistEl) mistEl.style.setProperty('--bc-fm', '1');
        skySet(cx, cy); if (weak) skyEnd();   // a weak phone: the soft sky simply fades to the sharp one
        root.classList.add('hw-run');
        if (rm) {
          root.classList.add('rm');
          window.clearTimeout(failT); failT = window.setTimeout(function () { if (!done) finish(true); }, RM.fail);
          raf = window.requestAnimationFrame(rm.d8 ? dec8.frame : frameMap); return;
        }
        var t0 = performance.now(), clear = 0;
        var frame = function (now) {
          if (done || heroDone) return;
          try {
            var t = now - t0, k = Math.min(1, t / T), R = R1 * Math.pow(k, 1.3), seen = R * EDGE * .81;
            hero.forEach(function (h) { setMask(h.el, revealMask(h, R, t)); });
            skyDraw(R * 1.15);   // the same wave clears the sky
            // the deer emerges: a soft blurred mist, clearing slowly and evenly (about 2.4 s), fully clear only once all of it is in
            var whole = Math.min(1, Math.max(0, seen * 1.01 / (dDeer * 1.05))), tc = Math.min(1, Math.max(0, (t - 200) / 2400));
            clear = Math.min(tc * tc * (3 - 2 * tc), whole);
            if (mistEl) mistEl.style.setProperty('--bc-fm', (1 - clear).toFixed(3));
            // the deer is clear and the title is in: the header's turn
            if (!headOn && clear > .4) headerIn(false);   // 2 Dec (his note: faster still): the header starts as the deer is half way to clear, without waiting for the title (was .8 and the title in)
            if (seen >= allR * 1.05 && clear >= 1) { heroEnd(); if (headEarly) finish(); return; }
            if (k < 1) raf = window.requestAnimationFrame(frame); else { heroEnd(); if (headEarly) finish(); }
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
    // p22 (his note, 8 Dec: "the animation just starts, and then immediately it flashes to the completely loaded page"; measured on the live site: a pointer crossing the header,
    // on its way from the tabs or the reload button, ended the WHOLE opening in one frame): a pointer or a key in the header brings the header in at once and nothing else.
    // The deer goes on drawing itself; the opening ends at its own end.
    var headNow = function () { if (done || headOn) return; headEarly = true; headerIn(true); if (rm) { rm.headDone = true; if (rm.allDone) finish(); } else if (heroDone) finish(); };
    window.addEventListener('scroll', function () { if (window.scrollY > 2) now(); }, { passive: true });
    head.addEventListener('pointerdown', headNow); head.addEventListener('focusin', headNow);   // a9 (Vinay, 12 Dec): the header waits for the deer even when the mouse passes over it; a tap or keyboard still brings it
    if (!failT) failT = window.setTimeout(now, 9000);   // the reveal map sets its own, longer one in go()
  }());
  window.__siteJs = true;                 // tells the inline head script site.js ran to the end (set last, so a throw anywhere above still lets its 4 s fail-open show the page)
}());
