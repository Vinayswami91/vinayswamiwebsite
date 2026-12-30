(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* 0. Shared helpers */
  /* Calls cb once the image is loaded and decoded (immediately if cached). */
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

  /* A picture that did not arrive: hide the browser's empty frame, ask again a few times, and once more when the internet is back. */
  var lost = [];
  var askAgain = function (img) {
    var a = (img.currentSrc || img.src).replace(/([?&])again=\d+&?/, '$1').replace(/[?&]$/, '');
    var box = img.parentNode;
    if (box && box.nodeName === 'PICTURE') box.querySelectorAll('source').forEach(function (s) { s.remove(); });
    img.removeAttribute('srcset');
    img.src = a + (a.indexOf('?') < 0 ? '?' : '&') + 'again=' + (img.__asked = (img.__asked || 0) + 1);
  };
  var isLost = function (img) {
    var src = img.currentSrc || img.src;
    if (!src || src.indexOf(window.location.origin + '/') !== 0) return;
    img.classList.add('is-lost');
    if (lost.indexOf(img) < 0) {
      lost.push(img);
      img.addEventListener('load', function () { img.classList.remove('is-lost'); lost = lost.filter(function (x) { return x !== img; }); }, { once: true });
    }
    var n = img.__asked || 0;
    if (n < 3) window.setTimeout(function () { askAgain(img); }, [500, 2000, 5000][n]);
  };
  document.addEventListener('error', function (e) { if (e.target && e.target.nodeName === 'IMG') isLost(e.target); }, true);
  Array.prototype.forEach.call(document.images, function (img) { if (img.complete && !img.naturalWidth && img.currentSrc) isLost(img); });
  window.addEventListener('online', function () { lost.slice().forEach(function (img) { img.__asked = 0; askAgain(img); }); });

  /* One scroll listener for the page. */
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
  /* One resize listener, the same way: every size-driven re-measure runs once per frame, together. */
  var resizeJobs = [], resizeQueued = false;
  var onResize = function (fn) { resizeJobs.push(fn); };
  /* Zoom. Browser zoom is a resize. A pinch is a magnifying glass over the page: while it is on, positions read wrong (Safari counts them from the glass),
     so nothing is measured and nothing flies; letting go is announced as a resize, and so is a change of screen sharpness alone. */
  var vv = window.visualViewport, pinched = window.__pinched = function () { return !!vv && vv.scale > 1.01; };
  var resized = function () { window.dispatchEvent(new Event('resize')); };
  if (vv) {
    var wasPinched = pinched(), unpinchT = 0;
    vv.addEventListener('resize', function () {
      var on = pinched(); window.clearTimeout(unpinchT);
      if (on === wasPinched) return;
      if (on) { wasPinched = true; resized(); } else unpinchT = window.setTimeout(function () { wasPinched = false; resized(); }, 80);
    });
  }
  (function watchSharpness() {
    var q = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    if (q.addEventListener) q.addEventListener('change', function () { resized(); watchSharpness(); }, { once: true });
  }());
  window.addEventListener('resize', function () {
    if (resizeQueued) return;
    resizeQueued = true;
    window.requestAnimationFrame(function () {
      resizeQueued = false;
      resizeJobs.forEach(function (fn) { fn(); });
    });
  }, { passive: true });
  /* Two frames later: after the browser has laid out and painted a change. */
  var afterTwoFrames = function (fn) {
    window.requestAnimationFrame(function () { window.requestAnimationFrame(fn); });
  };
  /* The element the URL's #hash names, if any. */
  var hashTarget = function () {
    if (!location.hash) return null;
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return null; }
  };
  var stickyH = 0;
  var measureSticky = function () {
    var head = document.getElementById('site-head');
    stickyH = (head ? head.offsetHeight : 0) + (parseFloat(getComputedStyle(document.body).getPropertyValue('--subnav-h')) || 0);
  };
  var stickyLine = function () { return stickyH; };
  measureSticky();
  onResize(measureSticky);
  window.addEventListener('load', measureSticky);

  var conn = navigator.connection || {};
  var lite = !!(conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''));
  var sheetEl = document.querySelector('link[rel="stylesheet"][href*="site.css"]');
  var cssBase = sheetEl ? sheetEl.href : location.href;
  var urlsIn = function (text, into) {
    (text || '').replace(/url\(["']?([^"')]+)["']?\)/g, function (m, u) { u = new URL(u, cssBase).href; if (into.indexOf(u) < 0) into.push(u); return m; });
    return into;
  };
  var decodedCache = {};
  var decoded = function (u) {
    if (!decodedCache[u]) decodedCache[u] = new Promise(function (ok) {
      /* fail open: a decode that never settles must not stall the queue (Safari) */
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
  var jobs = [], active = 0;
  var pump = function () {
    while (active < 2 && jobs.length) {
      var job = jobs.shift();
      active++;
      Promise.all(job.urls.map(decoded)).then((function (job) {
        return function () {
          active--;
          window.requestAnimationFrame(job.done);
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
      }, urgent);
    });
  };
  var onScreen = function (el) { var r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; };
  var firstScreen = fields.filter(onScreen);
  var assetsReady = new Promise(function (resolve) {
    var done = false;
    var finish = function () { if (done) return; done = true; root.classList.add('assets-ready'); resolve(); };
    setTimeout(finish, 400);
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all(firstScreen.map(function (el) { return loadField(el, true); }).concat(fonts)).then(finish);
  });
  /* The rest as they approach. */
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
      /* on the way to another page the menu stays as it is until that page is there */
      if (e.target.closest('a') && !root.classList.contains('nav-going')) closeNav(false);
    });
    mobileNav.addEventListener('touchstart', function () {}, { passive: true }); /* lets iPhones show the pressed row */
    window.addEventListener('pageshow', function (e) { if (e.persisted) setNav(false); });
    /* A tap anywhere outside the open panel (and its toggle) closes it, and that tap stops there. */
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
      if (outside) swallowUntil = Date.now() + 1500;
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

  /* Header: transparent at the top of the page; the translucent navy glass arrives once the page has scrolled a few pixels. */
  var siteHead = document.getElementById('site-head');
  if (siteHead) {
    var markScrolled = function () { siteHead.classList.toggle('is-scrolled', window.scrollY > 12); };
    onScroll(markScrolled);
    window.addEventListener('pageshow', markScrolled);
    markScrolled();
  }

  /* Horizon. */
  var hzHead = document.querySelector('.evo-v3 .site-head');
  var hzLit = function (on) { if (hzHead) hzHead.classList.toggle('hz-lit', !!on); };
  if (document.body && document.body.classList.contains('evo-v3')) {
    root.classList.add('hz');
    afterTwoFrames(function () { root.classList.add('hz-line'); });
    if (!document.querySelector('.page-home .home-hero__sigil')) {
      var hzGo = function () { afterTwoFrames(function () { hzLit(true); }); };
      hzGo();
    }
    var hzFoot = document.querySelector('.evo-v3 .site-foot');
    if (hzFoot && 'IntersectionObserver' in window) {
      var hzIo = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { hzFoot.classList.add('hz-lit'); hzIo.disconnect(); } });
      }, { threshold: .35 });
      hzIo.observe(hzFoot.querySelector('.foot__rise') || hzFoot);
    } else if (hzFoot) hzFoot.classList.add('hz-lit');
  }

  /* The other pages, once everything of their own is in: quietly bring the deer, so Home opens with it at once on slow internet. */
  if (!document.querySelector('.home-hero') && !(navigator.connection && navigator.connection.saveData)) window.addEventListener('load', function () {
    window.setTimeout(function () {
      var im = new Image(); im.fetchPriority = 'low'; im.sizes = '(max-width: 768px) 72vw, 360px';
      im.srcset = '/assets/images/sigil-720.webp 720w, /assets/images/sigil-900.webp 900w, /assets/images/sigil.webp 1100w'; /* the same as the picture in the hero */
      im = new Image(); im.fetchPriority = 'low'; im.src = '/assets/images/sigil-flow.webp';
    }, 1500);
  });

  /* Homepage. */
  var heroSig = document.querySelector('.page-home .home-hero__sigil');
  var brandImg = document.querySelector('.page-home .brand img');
  var brandName = document.querySelector('.page-home .brand__name');
  if (heroSig && brandImg && brandName) {
    var BREATH = 1.04;
    var sigWrap = heroSig.closest('.hero-sigil-wrap') || heroSig.parentNode;
    root.classList.add('d4c');
    var flyers = [];
    var makeFly = function (withPool) {
      var d = document.createElement('div'); d.className = 'deer-flight'; d.setAttribute('aria-hidden', 'true');
      if (withPool) { var pl = document.createElement('i'); pl.className = 'deer-flight__pool'; d.appendChild(pl); }
      var im = document.createElement('img'); im.alt = ''; d.appendChild(im);
      var pick = function () { var s = heroSig.currentSrc || heroSig.src; if (s && im.src !== s) im.src = s; };
      if (heroSig.currentSrc || heroSig.complete) pick(); else { heroSig.addEventListener('load', pick, { once: true }); heroSig.addEventListener('error', pick, { once: true }); }
      document.body.appendChild(d); flyers.push(d);
      return d;
    };
    var fly = makeFly(true), flyImg = fly.querySelector('img'), fpool = fly.querySelector('.deer-flight__pool');
    flyImg.className = 'deer-flight__art';
    flyImg.style.position = 'relative'; flyImg.style.zIndex = '2';
    var flyNb = document.createElement('div'); flyNb.className = 'is-glow'; flyNb.style.cssText = 'position:absolute;inset:-48px;z-index:1;opacity:1'; fly.appendChild(flyNb); var flyNbIn = document.createElement('div'); flyNbIn.className = 'deer-flight__art'; flyNbIn.style.cssText = 'position:absolute;inset:48px'; flyNb.appendChild(flyNbIn);
    var flySl = []; for (var si = 1; si <= 5; si++) { var sli = document.createElement('img'); sli.alt = ''; sli.src = 'assets/images/sigil-s' + si + '.webp?v=202612231400'; sli.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; flyNbIn.appendChild(sli); flySl.push(sli); }
    var flyLines = document.createElement('img'); flyLines.alt = ''; flyLines.className = 'deer-flight__lines'; flyLines.src = 'assets/images/sigil-lines.webp?v=202612041100'; flyLines.style.zIndex = '3'; fly.appendChild(flyLines); var flyLinesR = document.createElement('img'); flyLinesR.alt = ''; flyLinesR.className = 'deer-flight__lines deer-flight__art'; flyLinesR.src = 'assets/images/sigil-lines-r.webp?v=202612041100'; flyLinesR.style.zIndex = '3'; fly.appendChild(flyLinesR);
    var flyRing = document.createElement('img'); flyRing.alt = ''; flyRing.src = 'assets/images/sigil-ring.webp?v=202612041200'; flyRing.style.cssText = 'position:absolute;left:37.5%;top:41.31%;width:25%;height:24.31%;z-index:3'; fly.appendChild(flyRing);
    var ec = null, ecMap = null;
    if (!((window.navigator.connection && window.navigator.connection.saveData) || (window.navigator.deviceMemory && window.navigator.deviceMemory <= 2))) { ecMap = new Image(); ecMap.src = 'assets/images/sigil-flow.webp'; }
    var pot = function (src, n) { var c = document.createElement('canvas'); c.width = n; c.height = n; c.getContext('2d').drawImage(src, 0, 0, n, n); return c; };
    var mkEc = function (img, w, h, host) {
      try {
        var dpr = Math.min(w > 200 ? 2 : 3, window.devicePixelRatio || 1), cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (!gl) return null;
        var sh = function (type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('ec shader'); return o; };
        var pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D d,m;uniform float r,z,k,j,f;varying vec2 v;void main(){vec2 b=vec2(.5,.4636);vec2 u=b+(v-b)/z;vec4 c=texture2D(d,u);vec4 mm=texture2D(m,u);float g=mm.g;float lum=dot(c.rgb,vec3(.3,.55,.15))/max(c.a,.01);float ln=smoothstep(.3,.5,lum);float dr=clamp(length((u-b)*vec2(1.,' + (h / w).toFixed(4) + '))/.6,0.,1.);float od=mix(g,dr,k);float gm=.26+.3*(1.-od)+.03*ln;float a=1.-smoothstep(gm-.06,gm+.006,r);float lo=.03+.12*(1.-od);float run=smoothstep(lo,lo+.1,r);float rim=smoothstep(gm-.13,gm-.006,r)*a;float fa=mix(1.-run,1.,ln);float gem=smoothstep(.3,.7,mm.b)*j;float gq=.02+.1*(1.-dr);float ga=1.-smoothstep(gq,gq+.045,r);float gf=smoothstep(gq-.012,gq+.01,r)*ga;vec3 q=mix(c.rgb,vec3(.82,.93,1.)*c.a,max(rim*.85,run*.8*ln));vec4 o=(vec4(q*(1.+1.5*rim*rim+1.4*gf*gem),c.a)+vec4(.5,.76,1.,1.)*c.a*rim*rim*.3)*a*mix(fa,ga,gem);o=min(o,1.);o.a=max(o.a,max(o.r,max(o.g,o.b)));gl_FragColor=o*f*(step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.));}'));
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
        cv.addEventListener('webglcontextlost', function () { cv.style.display = 'none'; ecLost(cv); });
        var o = { gl: gl, cv: cv, r: gl.getUniformLocation(pr, 'r'), z: gl.getUniformLocation(pr, 'z'), k: gl.getUniformLocation(pr, 'k'), j: gl.getUniformLocation(pr, 'j'), f: gl.getUniformLocation(pr, 'f'), lr: -1, lz: -1, lk: -1, lj: -1, lf: -1, w: w, dpr: window.devicePixelRatio || 1 };
        o.draw = function (r, z, k, j, f) { k = k || 0; j = j === undefined ? 1 - k : j; f = f === undefined ? 1 : f; if (r === o.lr && z === o.lz && k === o.lk && j === o.lj && f === o.lf) return; o.lr = r; o.lz = z; o.lk = k; o.lj = j; o.lf = f; gl.uniform1f(o.j, j); gl.uniform1f(o.f, f); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(o.r, r); gl.uniform1f(o.z, z); gl.uniform1f(o.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
        return o;
      } catch (err) { return null; }
    };
    var es = null;
    var flyLayers = function (d) { [flyImg, flyRing, flyLines, flyLinesR].concat(flySl).forEach(function (el) { el.style.display = d; }); };
    fly.classList.add('is-pics');
    var ecMake = function () {
      if (ec || !ecMap || !ecMap.complete || !ecMap.naturalWidth || !heroSig.complete || !heroSig.naturalWidth || !g) return ec;
      ec = mkEc(heroSig, g.w, g.h, flyNbIn);
      if (!ec) return null;
      flyLayers('none'); fly.classList.remove('is-pics');
      if (!es && brandImg.complete && brandImg.naturalWidth) { es = mkEc(brandImg, g.sw, g.sh, smIn); if (es) flySm.style.display = 'none'; }
      return ec;
    };
    /* a new size or sharpness: the drawn deer (big and small) are made again */
    var ecDrop = function () {
      [ec, es].forEach(function (o) { if (!o) return; if (o.cv.parentNode) o.cv.parentNode.removeChild(o.cv); var x = o.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); });
      ec = es = null; flySm.style.display = ''; flyLayers(''); fly.classList.add('is-pics');
    };
    /* the phone took the drawing surface back (the browser was put away): the pictures take over, and the next trip draws anew */
    var ecLost = function (cv) { if (!(ec && ec.cv === cv) && !(es && es.cv === cv)) return; var on = fl; ecDrop(); if (on) interrupt(); };
    var ecStale = function () { return ec && (ec.w !== g.w || ec.dpr !== (window.devicePixelRatio || 1)); };
    var smR = function (pr) { return .6 * (1 - sm(.72, .95, .055 + .945 * pr)); };
    var ecDraw = function (rs, st) {
      if (!ec) return;
      if (st) {
        var h = 1 - rs, q = cl((h - .56) / .4), qe = .1 * cl(q / .04) + .9 * q;
           /* starts as the light reaches the brow (lamH 0 at h.6), at the centre's own threshold, then grows at an even pace */
        ec.draw(.62 * (1 - qe), .6 + .4 * (1 - (1 - q) * (1 - q)), 1); if (es) es.draw(.6 * sm(0, .15, h), 1, 0); return;
      }
      var m = fl && fl.mv !== undefined ? fl.mv : rs, zx = cl(m / MG), zs = cl((zx - .15) / .85), E = .25 * zx + .75 * zs * zs * (3 - 2 * zs);
      /* the last piece fades while it is still a face: the ring on the brow never stays behind on its own */
      var er = Math.min(1, .04 * sm(0, .06, m) + m * .58 / MG);
      ec.draw(er, 1 - .58 * E, fl && fl.k || 0, fl && fl.j !== undefined ? fl.j : undefined, 1 - sm(.45, .53, er)); if (es) es.draw(smR(rs), 1, 0); };
    var mk = function (cls, html) { var d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); if (html) d.innerHTML = html; document.body.appendChild(d); return d; };
    var nv = window.navigator, lite = (nv.connection && nv.connection.saveData) || (nv.deviceMemory && nv.deviceMemory <= 2) || (nv.hardwareConcurrency && nv.hardwareConcurrency <= 2);
    var spray = mk('lf-spray'), smBox = mk('lf-sm'), flySm = document.createElement('img');
    var smGlow = document.createElement('div'), smIn = document.createElement('div'); smGlow.style.cssText = 'position:absolute;inset:-48px'; smIn.style.cssText = 'position:absolute;inset:48px'; smGlow.appendChild(smIn); smBox.appendChild(smGlow);
    flySm.alt = ''; flySm.src = brandImg.currentSrc || brandImg.src; smIn.appendChild(flySm);
    var extras = [spray, smBox];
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
        var pg = document.createElement('canvas'); pg.className = 'lf-pg'; pg.setAttribute('aria-hidden', 'true'); pg.width = 256; pg.height = 256; pg.getContext('2d').drawImage(sp, 0, 0); pg.style.cssText = 'position:absolute;left:0;top:0;width:160px;height:160px;z-index:62;pointer-events:none;opacity:0;will-change:transform,opacity'; document.body.appendChild(pg);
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
      if (g && pinched()) return true;
      var h = heroSig.getBoundingClientRect(), m = brandImg.getBoundingClientRect();
      smBox.style.width = mw + 'px'; smBox.style.height = mh + 'px';
      g = { w: hw, h: hh, sw: mw, sh: mh, hx: h.left + h.width / 2, hy: h.top + h.height / 2, mx: m.left + m.width / 2, my: m.top + m.height / 2, hb: siteHead ? siteHead.getBoundingClientRect().bottom : m.bottom + 12, k: mw / hw,
            ns: Math.max(0, brandName.offsetLeft - brandImg.parentNode.offsetLeft) };
      g.py = g.hy + window.scrollY;
      g.by = g.py + hh * .0364;
      g.S = Math.max(240, Math.min(.85 * window.innerHeight, 1.1 * (g.by - g.my)));
      flyers.forEach(function (el) {
        el.style.width = hw + 'px'; el.style.height = hh + 'px';
        var im = el.querySelector('img'), src = heroSig.currentSrc;
        if (src && im.src !== src) im.src = src;
      });
      return true;
    };
    var past = function () { return window.scrollY > 2; };
    /* Only the visitor's own scrolling flies the deer. */
    var touched = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, function () { touched = true; }, { once: true, passive: true, capture: true });
    });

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
    var place = function () { if (g) fly.style.transform = 'translate3d(' + (g.hx - g.w / 2).toFixed(2) + 'px,' + (g.py - g.h / 2).toFixed(2) + 'px,0)'; };
    var stopFl = function () {
      if (fl) { fl.anims.forEach(kill); fl = null; }
      auto = null; trail.length = 0; motes.length = 0; pv = 0; light.on = 0;
      if (lc) { lc.cv.style.display = 'none'; lc.pg.style.opacity = '0'; lc.pg.style.transform = ''; }
    };
    /* the hero deer hides together with its glow: Safari wipes only the picture's own square and left slivers of glow around it */
    var heroGone = function (d) { heroSig.style.opacity = d ? '0' : ''; sigWrap.classList.toggle('is-gone', !!d); };
    /* at rest, with nothing moving */
    var rest = function (d) {
      stopFl(); p = pt = pe = d ? 1 : 0; b0 = 1; y0 = window.scrollY;
      fly.style.opacity = WARM; extras.forEach(function (el) { el.style.opacity = '0'; });
      place(); if (ec) { ec.lr = -1; ecDraw(p, 0); }
      kill(heroA); heroA = null;
      heroGone(d);
      brandImg.style.opacity = d ? '1' : '0';
      brandName.style.opacity = '1';
      brandName.style.transform = d || !g ? '' : 'translateX(' + (-g.ns) + 'px)';
      sigWrap.style.setProperty('--glow-o', d ? '0' : '1');
    };
    var BEAT = 950, JT = { out: BEAT, home: 1.5 * BEAT, follow: BEAT / 2, wait: BEAT / 4, self: 2 * BEAT, reform: BEAT, land: BEAT, tail: BEAT / 2, wake: BEAT / 8 };
    /* Travel. */
    var trv = function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; var a = .3, f = function (u) { return (u / 2 - a / 6.2832 * Math.sin(3.1416 * u / a)) / (1 - a); }; return x < a ? f(x) : x > 1 - a ? 1 - f(1 - x) : (x - a / 2) / (1 - a); };
    var after = null, landSt = 0;
    var arrive = function (d) {
      rest(d);
      kill(after); after = null;
      if (d && !handing && !landSt && brandImg.animate) after = brandImg.animate([
        { transform: 'scale(1.25)', filter: 'brightness(1.3) drop-shadow(0 0 10px rgba(110,180,255,.8))' },
        { transform: 'none', filter: 'brightness(1) drop-shadow(0 0 0px rgba(110,180,255,0))' }], { duration: JT.land, easing: 'cubic-bezier(.35,0,.25,1)' });
      if (d && !handing) {
        hzLit(true);
        kill(breathA); breathA = null;
        if (!after) breathA = brandImg.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + BREATH + ')', offset: .4 }, { transform: 'scale(1)' }], { duration: JT.land, easing: 'cubic-bezier(.445,.05,.55,.95)' });
      }
      finish(); guard();
    };
    /* no flight at all: Reduce Motion, a hidden tab, a changed window width, the browser placing the page */
    var hard = function (d) {
      rest(d);
      kill(after); after = null;
      kill(breathA); breathA = null;
      if (!handing) hzLit(d);
      finish();
    };
    var TA = JT.tail;
    var MG = .5, LEFT = .33;
    var lamH = function (h) { return 1 - trv((h - .12) / .48); };
    var ppOf = function (pr) { return ec ? .055 + .945 * pr : lin([[0, 0], [.34, .02], [.46, .075], [1, 1]], pr); };
    /* A flight begins. */
    /* keep: a flight already under way, carried on from the same point in a page that has just changed size */
    var start = function (toDock, keep) {
      if (!measure()) return false;
      if (!keep) { if (ecStale()) ecDrop(); ecMake(); }
      var st = keep ? keep.st : !toDock && ec && !lite ? 1 : 0, hm = st === 1, sO = 1, homeFade = null;
      if (ec) { ec.lr = -1; ecDraw(p, st); }
      place();
      if (keep) { /* the hero and the header are already as they should be */ }
      else if (toDock) {
        /* Scrolled during the hero's opening. */
        sO = Math.min(+getComputedStyle(sigWrap).opacity, +getComputedStyle(heroSig).opacity);
        sigWrap.style.transition = 'none'; sigWrap.classList.add('is-in');
        heroGone(1); sigWrap.style.setProperty('--glow-o', '0');
        kill(heroA); heroA = null;
      } else {
        var m = getComputedStyle(brandImg).transform; b0 = m && m !== 'none' ? parseFloat(m.split('(')[1]) || 1 : 1;
        kill(breathA); breathA = null; kill(after); after = null; brandImg.style.opacity = '0';
        hzLit(false);
      }
      /* What is drawn, all from p (the clip flight-3d.mp4, measured every 1/8 s, is where these windows come from). */
      var N = 60, kNb = [[], [], [], [], []], kLr = [], kT = [], kB = [], kL = [], kG = [], kR = [], kC = [], kN = [], kS = [], kSg = [], kY = [];
      var rp = function (r) { return (r - .3) / 3.1; };
      var box = function (q, w, h, sc) { return 'translate3d(' + (q.x - w / 2).toFixed(2) + 'px,' + (q.y - h / 2).toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')'; };
      var land = { x: g.mx, y: g.my };
      for (var i = 0; i <= N; i++) {
        var s = i / N, pr = s, pp = ppOf(pr), h = 1 - pr;
        var pd = Math.min(1, pr / .5), rs = pd * 3.1 + .3;
        if (!lite && !ec) {
          /* the lower edge fades out; on the art, inside its glow: on the box it would cut the glow off square */
          var ms = '200% 250%', mp = '50% ' + ((.45 + .25 * sm(1.7, 2.3, rs)) / 1.5 * 100).toFixed(2) + '%';
          kT.push({ maskSize: ms, webkitMaskSize: ms, maskPosition: mp, webkitMaskPosition: mp, offset: s }); }
        var fm = lite ? 1 - sm(.24, .78, pd) : 1 - sm(rp(2.2), rp(2.8), pd);
        kB.push({ opacity: hm ? (lite ? fm : 1 - sm(rp(1.2), rp(2.3), pd)) : (lite ? fm : 1) * (1 - sm(rp(.5), rp(1.15), pd)), offset: s });
        for (var q = 0; q < 5; q++) kNb[q].push({ opacity: lite ? fm : q < 4 ? 1 - sm(rp(1.2 + .2 * q), rp(1.5 + .2 * q), pd) : 1 - sm(rp(1.9), rp(2.4), pd), offset: s });
        kLr.push({ opacity: lite ? 0 : .75 * sm(rp(1.8), rp(2.1), pd) * (1 - sm(rp(2.2), rp(2.55), pd)), offset: s });
        kL.push({ opacity: 0, offset: s });
        var bu = sm(0, .07, pr) * (1 - sm(.1, .3, pr)), be = sm(.8, .9, h) * (1 - sm(.92, 1, h));
        if (hm) kC.push({ filter: 'saturate(1) brightness(' + (1 + .14 * be).toFixed(3) + ') drop-shadow(0 0 7px rgba(var(--glow-blue),' + (.4 * sm(.6, .95, h) + .2 * be).toFixed(3) + '))', offset: s });
        else kC.push({ filter: 'saturate(' + (1 - (ec ? 0 : .6) * sm(rp(1.3), rp(2.3), pd)).toFixed(3) + ') brightness(' + (1 + (ec ? .18 * bu : 0) - (ec ? 0 : .12) * sm(rp(1.3), rp(2.3), pd)).toFixed(3) + ') drop-shadow(0 0 7px rgba(var(--glow-blue),' + (.4 * (1 - .7 * sm(rp(1.3), rp(2.3), pd)) + (ec ? .35 * bu : 0)).toFixed(3) + '))', offset: s });
        kR.push({ opacity: 1 - sm(rp(1.4), rp(2.3), pd), offset: s });
        kG.push({ opacity: hm ? sm(.86, 1, h) : ec ? 1 - sm(0, .14, pr) : 1 - sm(rp(1.2), rp(2.0), pd), offset: s });
        if (hm) {
          kS.push({ transform: box(land, g.sw, g.sh, (1 + .12 * sm(0, .1, h)) * (1 + (b0 - 1) * (1 - cl(h / .15)))), opacity: 1 - sm(.14, .18, h), offset: s }); kSg.push({ filter: 'brightness(' + (1 + .5 * sm(0, .1, h)).toFixed(3) + ') drop-shadow(0 0 ' + (10 * sm(0, .1, h)).toFixed(1) + 'px rgba(110,180,255,' + (.9 * sm(0, .1, h)).toFixed(3) + '))', offset: s });
          kY.push({ transform: box(land, 64, 64, .9 + .7 * sm(0, .2, h)), opacity: sm(0, .06, h) * (1 - sm(.12, .24, h)), offset: s });
        } else {
          kS.push({ transform: box(land, g.sw, g.sh, (es ? 1 + .25 * sm(.74, .97, pp) : .4 + .85 * sm(.774, .97, pp)) * (1 + (b0 - 1) * cl((pp - .85) / .15))), opacity: es ? sm(.69, .72, pp) : sm(.77, .86, pp), offset: s }); kSg.push({ filter: 'brightness(' + (1.5 - .2 * sm(.8, 1, pp)).toFixed(3) + ') drop-shadow(0 0 ' + (12 - 2 * sm(.85, 1, pp)).toFixed(1) + 'px rgba(110,180,255,' + (.9 - .1 * sm(.88, 1, pp)).toFixed(3) + '))', offset: s });
          kY.push({ transform: box(land, 64, 64, .5 + 1.1 * sm(.72, .9, pp)), opacity: sm(.72, .79, pp) * (1 - .55 * sm(.86, 1, pp)), offset: s });
        }
        kN.push({ transform: 'translateX(' + (-g.ns * (hm ? sm(.04, .34, h) : 1 - sm(.6, .97, pp))).toFixed(2) + 'px)', offset: s });
      }
      var held = function (el, kf) { var a = el.animate(kf, { duration: 1000, easing: 'linear', fill: 'both' }); a.pause(); a.currentTime = p * 1000; return a; };
      var anims = ec ? [] : [held(flyImg, kB), held(flySl[0], kNb[0]), held(flySl[1], kNb[1]), held(flySl[2], kNb[2]), held(flySl[3], kNb[3]), held(flySl[4], kNb[4]), held(flyLines, kL), held(flyLinesR, kLr), held(flyRing, kR)];
      if (kT.length) [flyNbIn, flyImg, flyLinesR].forEach(function (el) { anims.push(held(el, kT)); });
      anims = anims.concat([held(fpool, kG), held(flyNb, kC), held(smBox, kS), held(smGlow, kSg), held(spray, kY), held(brandName, kN)]);
      if (sO < .99) {
        var kF = []; for (var f = 0; f <= N; f++) kF.push({ opacity: sO + (1 - sO) * sm(0, .12, f / N), offset: f / N });
        var fA = held(fly, kF); anims.push(fA);
        homeFade = function (p0) {
          var o0 = sO + (1 - sO) * sm(0, .12, p0), i = anims.indexOf(fA); if (i < 0) return;
          var kH = []; for (var f = 0; f <= N; f++) { var x = f / N; kH.push({ opacity: x >= p0 ? sO + (1 - sO) * sm(0, .12, x) : o0 + (1 - o0) * sm(0, 1, 1 - x / p0), offset: x }); }
          kill(fA); anims[i] = held(fly, kH);
        };
      }
      fly.style.opacity = '1'; extras.forEach(function (el) { el.style.opacity = '1'; });
      pe = p; fl = { st: st, m: p, hz: toDock ? 0 : -1, anims: anims, homeFade: homeFade, geo: { b: Math.random() * 2 - 1, w: .5 + .5 * Math.random(), ph: Math.random() * 6.2832 } };
      if (keep) { ['m', 'mv', 'k', 'j', 'dn', 'hz', 'geo'].forEach(function (q) { fl[q] = keep[q]; }); keep.anims.forEach(kill); if (lc) { lc.pg.style.opacity = '0'; lc.pg.style.transform = ''; } }
      trail.length = 0; motes.length = 0;
      if (lcMake()) lc.cv.style.display = 'block';
      return true;
    };
    /* the light: where it is for this p, and its tail (the places it has just been) */
    var drawLight = function (now) {
      var hm = fl.st === 1, G = fl.geo, h = 1 - p, pp = ppOf(p), lam, sc, op, ta;
      if (hm) {
        lam = lamH(h);
        sc = .66 * (.55 + .45 * sm(.02, .14, h)) * (1 + .7 * sm(.5, .62, h) * (1 - sm(.66, .9, h)));
        op = sm(0, .05, h) * (1 - sm(.8, .96, h)); ta = sm(.15, .22, h) * (1 - sm(.56, .66, h));
      } else {
        lam = ec ? trv((p - .08) / .75) : trv((pp - .05) / .78);
        sc = (.66 + .1 * sm(.02, .1, pp)) * (1 + .5 * sm(.03, .1, pp) * (1 - sm(.35, .6, pp))) * (es ? 1 - .45 * sm(.76, .93, pp) : 1);
        op = ec ? Math.max(sm(0, .035, p), pe > p ? sm(0, .06, pe) : 0, fl.dn && fl.mv !== undefined ? sm(0, .25, fl.mv) : 0) * (1 - sm(.8, .93, pp)) : sm(.02, .075, pp) * (1 - sm(.75, .81, pp)); ta = sm(.07, .11, pp) * (1 - sm(.76, .84, pp));
      }
      var env = Math.sin(3.1416 * lam);
      var sT = window.scrollY, sS = fl.sy === undefined ? sT : fl.sy, bw = g.by - (sT + (sS - sT) * sm(0, .3, lam)), fb = g.hb + 12, ad = bw - fb, ax = g.hx;
      var FT = 60, fDt = fl.fT === undefined ? 0 : Math.min(50, Math.max(0, now - fl.fT)), fV = fDt > 0 && fl.fB !== undefined ? Math.min(3.25, Math.max(0, (fl.fB - bw) / Math.max(fDt, fl.el))) : 0;
      fl.fF = Math.max(fV * FT, (fl.fF || 0) * Math.exp(-fDt / 400)); fl.fB = bw; fl.fT = now;
      var f14 = Math.max(14, fl.fF), f90 = Math.max(90, fl.fF), ay14 = ad > f14 ? bw : fb + f14 * Math.exp((ad - f14) / f14), ay = ay14 + ((ad > f90 ? bw : fb + f90 * Math.exp((ad - f90) / f90)) - ay14) * sm(0, .3, lam);
      var aG = ay;
      if (!hm && fl.aT !== undefined && fl.aY !== undefined) { var aDt = Math.min(50, Math.max(0, now - fl.aT)), aM = fl.mv !== undefined ? fl.mv : p, aCap = (.65 + 2.6 * (1 - sm(.12, .45, aM))) * Math.max(aDt, fl.el), aSt = (aG - fl.aG) + (fl.aG - fl.aY) * (1 - Math.exp(-aDt / JT.wake));
        ay = fl.aY + Math.max(-aCap, Math.min(aCap, aSt)); if (Math.abs(aG - ay) < .3) ay = aG; }
      fl.aY = ay; fl.aG = aG; fl.aT = now;
      var wf = Math.max(sm(.02, .35, lam), sm(2, 40, Math.abs(ay - (g.by - sT))));
      var dx = g.mx - ax, dy = g.my - ay, l1 = 1 - lam, c0 = l1 * l1 * l1, c1 = 3 * l1 * l1 * lam, c2 = 3 * l1 * lam * lam, c3 = lam * lam * lam;
      var nu = .035 * G.b * env + .015 * G.w * env * Math.sin(6.28 * lam + G.ph), nw = .01 * G.w * env * Math.cos(5 * lam + G.ph);
      var bb = Math.max(Math.min(150, .34 * Math.abs(dy)), Math.min(60, .12 * Math.abs(dx))), aa = Math.min(.8 * bb, .45 * Math.abs(dx)) * (dx < 0 ? 1 : -1);
      var kv = cl(Math.abs(dy) / (.5 * Math.abs(dx) + 1)), p1x = ax + (1 - kv) * .35 * dx;
      var X = c0 * ax + c1 * p1x + c2 * (g.mx + aa) + c3 * g.mx + dx * nu + 1.5 * env * Math.cos(now / 690 + G.ph);
      var Y = c0 * ay + c1 * (ay + .5 * dy) + c2 * (g.my + bb) + c3 * g.my + dy * nw + 2.5 * env * Math.sin(now / 520 + G.ph);
      light.x = X; light.y = Y; light.on = op; light.w = wf;
      trail.unshift({ x: X, y: Y, t: now, w: wf });
      while (trail.length > 1 && now - trail[trail.length - 1].t > TA) trail.pop();
      if (!lite && trail.length > 1 && op > .2) {
        var mvx = X - trail[1].x, mvy = Y - trail[1].y, sp = Math.sqrt(mvx * mvx + mvy * mvy);
        if (sp > .6 && motes.length < 36 && Math.random() < wf * Math.min(.85, sp / 6)) motes.push({ x: X, y: Y, vx: -mvx * .004 + (Math.random() - .5) * .012, vy: -mvy * .004 - .005 - Math.random() * .008, t: now, life: 700 + 600 * Math.random(), r: 5 + 7 * Math.random() });
      }
      while (motes.length && now - motes[0].t > motes[0].life) motes.shift();
      if (!lc) return;
      var cx = lc.cx, d = lc.dpr, z = 160 * sc, oP = op * (1 - wf);
      if (oP > .003) { lc.pg.style.transform = 'translate3d(' + (X - 80).toFixed(2) + 'px,' + (Y + sT - 80).toFixed(2) + 'px,0) scale(' + (z / 160).toFixed(4) + ')'; lc.pg.style.opacity = oP.toFixed(3); }
      else if (lc.pgO !== 0) { lc.pg.style.opacity = '0'; lc.pg.style.transform = ''; }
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
        var SM = [];
        for (var ks = 0; ks < n; ks++) { var tk = trail[ks].t, wn = Math.min(70, now - tk), sx = 0, sy = 0, sn = 0;
          for (var kj = ks; kj >= 0 && trail[kj].t - tk <= wn; kj--) { sx += trail[kj].x; sy += trail[kj].y; sn++; }
          for (var kq = ks + 1; kq < n && tk - trail[kq].t <= wn; kq++) { sx += trail[kq].x; sy += trail[kq].y; sn++; }
          SM.push({ x: sx / sn, y: sy / sn }); }
        cx.globalCompositeOperation = 'lighter';
        [[3.2, .16], [1, .9]].forEach(function (pass) {
          var L = [], R = [];
          for (var k = 0; k < n; k++) {
            var a = SM[Math.max(0, k - 1)], b = SM[Math.min(n - 1, k + 1)], tx = a.x - b.x, ty = a.y - b.y, tl = Math.sqrt(tx * tx + ty * ty) || 1;
            var hw = 1.3 * pass[0] * Math.pow(1 - cl((now - trail[k].t) / TA), 1.2), q = SM[k];
            L.push([q.x - ty / tl * hw, q.y + tx / tl * hw]); R.push([q.x + ty / tl * hw, q.y - tx / tl * hw]);
          }
          var al = pass[1] * op * ta * wf;
          for (var k1 = 0; k1 < n - 1; k1++) {
            var ag = cl((now - .5 * (trail[k1].t + trail[k1 + 1].t)) / TA), a1 = al * Math.pow(1 - ag, 1.5) * Math.min(trail[k1].w, trail[k1 + 1].w);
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
      if (reduce.matches || document.hidden) { lastT = 0; interrupt(); return; }
      var dt = lastT ? Math.min(64, Math.max(1, now - lastT)) : 16.7; lastT = now;
      if (auto) {
        var aS = dt / JT.self; if (Math.abs(auto.to - pt) <= aS) { pt = auto.to; auto = null; } else pt += auto.to > pt ? aS : -aS;
      } else if (pt > 0 && pt < 1 && !fingers && !handing && performance.now() - lastScroll > JT.wait) {
        var to = pt >= .3 || (g && window.scrollY >= .3 * g.S) ? 1 : 0;
        auto = { kind: 'settle', to: to }; docked = to === 1;
      }
      var lim = dt / (pt > pe ? JT.out : JT.home), de = pt - pe; pe += de > lim ? lim : de < -lim ? -lim : de;
      var om = 4.74 / JT.follow, xo = p - pe, ex = Math.exp(-om * dt), cc = pv + om * xo, p0 = p;
      p = pe + (xo + cc * dt) * ex; pv = (pv - om * cc * dt) * ex;
      if (p < 0) { p = 0; if (pv < 0) pv = 0; } else if (p > 1) { p = 1; if (pv > 0) pv = 0; }
      if (pe === pt && (pt === 0 || pt === 1) && Math.abs(pt - p) < .004) { p = pt; pv = 0; }
      if (fl.homeFade && p < p0) { fl.homeFade(p0); fl.homeFade = null; }
      if (!handing) { if (fl.hz === -1) { if (p < .8) fl.hz = 0; } else if (!fl.hz && p > .9 && pt > .9) { fl.hz = 1; hzLit(true); } else if (fl.hz === 1 && p < .8) { fl.hz = 0; hzLit(false); } }
      if (fl.st === 0 && ec) {
        var dp = p - p0;
        if (fl.m === undefined) fl.m = p0;
        if (dp > 0) { fl.m = Math.min(MG, Math.max(fl.m + dp, p, fl.mv || 0)); fl.dn = null; }
        else if (dp < 0) {
          if (!fl.dn) { fl.dn = { m: fl.m, p: p0 }; if (fl.m >= MG - .02) fl.k = 1;
            /* turned back with only a piece of the deer left: that piece goes, and the light brings the whole deer back */
            else if (fl.m > LEFT) fl.dn.go = true; }
          fl.m = Math.min(fl.m, (fl.dn.go ? MG : fl.dn.m) * sm(0, Math.min(.1, fl.dn.p), p));
        }
        if (fl.dn && fl.dn.go && p > .1) { fl.m = Math.min(MG, fl.m + dt * (MG - LEFT) / 280); if (fl.m >= MG) { fl.dn = { m: MG, p: fl.dn.p }; fl.k = 1; } }
        fl.mv = fl.mv === undefined ? fl.m : Math.max(fl.m, fl.mv - MG * dt / JT.reform); if (fl.mv < .002) fl.mv = 0;
        var jT = fl.k || fl.dn ? 0 : 1; fl.j = fl.j === undefined || fl.mv === 0 ? jT : fl.j + Math.max(-dt / 240, Math.min(dt / 240, jT - fl.j));
      }
      for (var i = 0; i < fl.anims.length; i++) fl.anims[i].currentTime = p * 1000;
      /* A phone can report the page's movement late, several frames in one lump (its address bar folding away under a swipe).
         fl.el is the time that movement really took, so the light keeps its place on the forehead instead of falling behind in one step. */
      var sY = window.scrollY; fl.el = dt;
      if (sY !== fl.lY) { if (fl.mT !== undefined) fl.el = Math.max(dt, Math.min(300, now - fl.mT)); fl.mT = now; fl.lY = sY; }
      fl.sy = fl.sy === undefined ? sY : fl.sy + (sY - fl.sy) * (1 - Math.exp(-fl.el / 120));
      ecDraw(p, fl.st); drawLight(now);
      if (!auto && pt === p && (p === 0 || p === 1) && !(p === 0 && fl.mv > 0)) { landSt = fl.st; lastT = 0; arrive(p === 1); return; }
      rafOn = true; window.requestAnimationFrame(frame);
    };
    var kick = function () { if (!rafOn) { rafOn = true; window.requestAnimationFrame(frame); } };
    /* page hand-offs (leaving for another page from the top; arriving from one): the same flight, on its own */
    var go = function (toDock, done) {
      doneCb = done || null;
      if (reduce.matches || document.hidden || pinched()) { hard(toDock); return; }
      var tgt = toDock ? 1 : 0;
      if (!fl && (p === tgt || !start(toDock))) { hard(toDock); return; }
      auto = { kind: 'go', to: tgt }; docked = toDock; kick();
    };
    var flying = function () { return !!fl; };

    /* Pinched in: each deer stays in its own place, so the one being looked at never leaves; only the ends of the trip swap them. */
    var pinchHold = function () {
      if (leaving) return;
      var y = window.scrollY, d = !g ? past() : y <= 2 ? false : y >= g.S ? true : fl ? pt >= .5 : docked;
      if (fl || d !== docked) { docked = d; hard(d); }
    };
    var lastR = window.devicePixelRatio, viewNew = function () { return !pinched() && (window.innerWidth !== lastW || window.devicePixelRatio !== lastR); };
    var check = function () {
      var y = window.scrollY, was = y0; y0 = y;
      if (handing) return;
      /* the page moved because it was zoomed: nobody scrolled */
      if (viewNew()) { lastScroll = performance.now(); return; }
      if (pinched()) { pinchHold(); return; }
      if (!touched && !fl) { docked = past(); measure(); hard(docked); return; }
      if (reduce.matches || document.hidden) { docked = past(); if (fl || p !== (docked ? 1 : 0)) hard(docked); return; }
      var tS = performance.now(), dS = tS - lastScroll; lastScroll = tS;
      if (touchUp && !fingers && g && pt > 0 && pt < 1 && y > 2 && y < g.S && dS > 0 && dS < 120 && tS - touchUp < 6000 && Math.abs(y - was) / g.S < dS / JT.self) {
        if (!auto) { var to0 = y > was && (pt >= .3 || y >= .3 * g.S) ? 1 : 0; auto = { kind: 'settle', to: to0 }; docked = to0 === 1; kick(); }
        else if (y < was && auto.to === 1) { auto.to = 0; docked = false; }
        guard(); return;
      }
      if (auto) auto = null;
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
    var guardT = 0, guard = function () {
      window.clearTimeout(guardT);
      guardT = window.setTimeout(function () {
        if (fl || handing || leaving || !g || pinched()) return;
        if (fingers || performance.now() - lastScroll < 300) { guard(); return; }
        var y = window.scrollY, want = y <= 2 ? 0 : y >= g.S ? 1 : -1;
        if (want < 0 || p === want) return;
        docked = want === 1;
        if (!touched || reduce.matches || document.hidden) hard(docked); else go(docked);
      }, 350);
    };
    window.addEventListener('scroll', function () { check(); guard(); }, { passive: true });
    window.addEventListener('touchend', guard, { passive: true });
    var warmN = 0;
    var warm = function () { if (root.classList.contains('hw') && !root.classList.contains('rmh')) { window.setTimeout(warm, 500); return; }
      if (root.classList.contains('hw') && window.requestIdleCallback && !warm.idle) { warm.idle = true; window.requestIdleCallback(function () { warm.idle = false; warmNow(); }, { timeout: 1500 }); return; }
      warmNow(); };
    var warmNow = function () {
      if (ec) return; if (fl || !ecMap || !ecMap.complete) { if (ecMap && warmN++ < 120) window.setTimeout(warm, 500); return; }
      if (!measure()) return; ecMake(); if (ec) { ec.lr = -1; ecDraw(p, 0); } place(); lcMake(); };
    if (ecMap) ecMap.addEventListener('load', function () { window.setTimeout(warm, 60); });
    window.addEventListener('load', function () { window.setTimeout(warm, 300); });
    window.setTimeout(warm, 4200);
    var settle = function () { handing = false; docked = past(); hard(docked); };
    /* a hidden tab, a new width or Reduce Motion part-way. */
    var interrupt = function () { if (leaving) { if (fl || doneCb) hard(true); return; } settle(); };
    window.addEventListener('visibilitychange', function () { if (document.hidden || !leaving) interrupt(); });
    var onReduce = function () { if (reduce.matches) interrupt(); };
    if (reduce.addEventListener) reduce.addEventListener('change', onReduce); else if (reduce.addListener) reduce.addListener(onReduce);
    onResize(function () {
      if (pinched()) { pinchHold(); return; }
      var same = !viewNew(); lastW = window.innerWidth; lastR = window.devicePixelRatio;
      if (same && fl && heroSig.offsetWidth === g.w && brandImg.offsetWidth === g.sw) return;
      if (same && !fl) { measure(); place(); return; }
      /* measured first, always: whatever is on screen is then put where the page now has it */
      if (!measure()) return;
      y0 = window.scrollY; lastScroll = performance.now();
      if (leaving || handing) interrupt();
      else if (fl) { if (!start(pt >= .5, fl)) interrupt(); }
      else if (!touched) { docked = past(); hard(docked); }
      else rest(docked);
      guard();
      window.clearTimeout(freshT); freshT = window.setTimeout(fresh, 260);
    });
    var freshT = 0, fresh = function () { if (fl) { freshT = window.setTimeout(fresh, 500); return; } if (ecStale() && !pinched()) { ecDrop(); warmNow(); } };
    var remeasure = function () { if (!fl) { measure(); place(); } };
    window.addEventListener('load', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    /* Late fonts and images change these boxes; re-measure exactly then (never under a flight). */
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { window.requestAnimationFrame(remeasure); });
      [heroSig, brandImg, brandName, siteHead].forEach(function (el) { if (el) ro.observe(el); });
    }

    /* Page switches. */
    var isHome = function (path) { return /(^|\/)(index\.html)?$/.test(path); };
    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a[href]');
      if (!link || leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-contact-open')) return;
      var url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
      if (isHome(url.pathname)) {
        if (url.hash || window.scrollY < 3) return;
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
        return;
      }
      /* the next page is asked for at once; where the browser can, the deer goes to its place in the header while that page is already there */
      if (docked || fl || reduce.matches || root.classList.contains('hw') || !('onpagereveal' in window) || !window.matchMedia('(min-width: 1100px)').matches) return;
      heroSig.style.viewTransitionName = 'deer'; brandName.style.viewTransitionName = 'deer-name';
      try { sessionStorage.setItem('deer-in', String(Date.now())); } catch (err) {}
      window.setTimeout(unname, 6000);
    });
    var unname = function () { heroSig.style.viewTransitionName = brandName.style.viewTransitionName = ''; };
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      unname(); leaving = false; doneCb = null; settle();
    });
    var cameFromPage = false;
    try {
      var ref = document.referrer ? new URL(document.referrer) : null;
      cameFromPage = !!ref && ref.origin === location.origin && !isHome(ref.pathname);
      /* Only a real link click from another page counts. */
      var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
      if (nav.type && nav.type !== 'navigate') cameFromPage = false;
    } catch (err) { cameFromPage = false; }
    docked = past();
    measure(); hard(docked);
    if (cameFromPage && !reduce.matches && !docked && !location.hash) {
      handing = true;
      rest(true);
      sigWrap.style.transition = 'none'; sigWrap.style.opacity = '1'; sigWrap.style.transform = 'none';
      var arriveHome = function () {
        if (!handing) return;
        if (!measure() || past()) return settle();
        docked = true;
        go(false, function () { handing = false; docked = past(); if (docked) go(true); });
      };
      var isIn = function (im) { return im && im.complete && im.naturalWidth; }, sent = false;
      var whenSettled = function () {
        if (sent) return; sent = true;
        assetsReady.then(function () { afterTwoFrames(arriveHome); });
      };
      if (document.readyState === 'complete') whenSettled();
      else {
        window.addEventListener('load', whenSettled, { once: true });
        /* slow internet: the deer does not wait for the rest of the page, only for its own pictures */
        var early = function () { if (sent) return; if (isIn(heroSig) && isIn(brandImg) && isIn(ecMap)) whenSettled(); else window.setTimeout(early, 200); };
        window.setTimeout(early, 1200);
      }
    }

    /* A quiet doorway in the hero sigil. Only this small listener loads with the page; the night itself is fetched when someone touches the deer. */
    (function () {
      var k = window.__deerNight = { sig: heroSig, wrap: sigWrap, reduce: reduce, ac: null }, asked = false, hush = 0;
      var resting = function () { return !docked && !flying() && !handing && !leaving && window.scrollY <= 40 && +window.getComputedStyle(sigWrap).opacity > .9 && +window.getComputedStyle(heroSig).opacity > .9 && !root.classList.contains('contact-open'); };
      var on = function (x, y) { var r = heroSig.getBoundingClientRect(), u = (x - r.left) / r.width, v = (y - r.top) / r.height; return u > 0 && v > 0 && u < 1 && v < .98 && Math.abs(u - .5) < (v < .5 ? .5 : .5 - (v - .5) * .72); };   /* the antlers' width above, narrowing to the chin */
      var fetchIt = function () {
        if (asked) return; asked = true;
        var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'assets/css/deer-night.css?v=1';
        var j = document.createElement('script'); j.src = 'assets/js/deer-night.js?v=1';
        j.onerror = function () { asked = false; k.asked = undefined; if (k.touch) k.touch.back(); };
        var e = document.createElement('link'); e.rel = 'preload'; e.as = 'script'; e.href = j.src; document.head.appendChild(e);      /* both at once, one wait instead of two */
        c.onload = function () { document.head.appendChild(j); }; c.onerror = j.onerror; document.head.appendChild(c);
      };
      /* The moment of touch. Wherever the deer is touched, its forehead sun wakes: the sun kindles, night spreads over the page from it, its light runs outward through the deer's own lines, and there the journey begins (deer-night.js takes over once it is ready, however long that takes). Only sizes and see-throughness move, so it stays smooth while the night is being fetched behind it. */
      var touch = function () {
        var r = heroSig.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, sx = r.left + r.width / 2, sy = r.top + r.height * .5385, x = sx, y = sy, all = [], timers = [], gone = false, me = { at: performance.now() };
        var el = function (into, css, tag) { var e = document.createElement(tag || 'i'); if (tag) { e.src = heroSig.currentSrc || heroSig.src; e.alt = ''; } e.style.cssText = 'position:absolute;pointer-events:none;' + css; into.appendChild(e); return e; };
        var layer = function (z) { var e = el(document.body, 'position:fixed;inset:0;overflow:hidden;z-index:' + z); e.setAttribute('aria-hidden', 'true'); return e; };
        var move = function (e, frames, ms, wait, ease) { var a = e.animate(frames, { duration: ms, delay: wait || 0, easing: ease || 'linear', fill: 'both' }); if (me.late) a.currentTime = performance.now() - me.at; all.push(a); return a; };
        var round = function (into, cx, cy, d, look) { return el(into, 'left:' + (cx - d / 2) + 'px;top:' + (cy - d / 2) + 'px;width:' + d + 'px;height:' + d + 'px;border-radius:50%;opacity:0;will-change:transform,opacity;' + look); };
        var under = layer(199), water = layer(201), over = layer(201), body = el(over, 'inset:0'), deer, lines, far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), at = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;max-width:none;';
        over.style.pointerEvents = 'auto'; over.style.cursor = 'pointer';
        /* the night */
        var end = 'scale(' + far / 118 + ')', slow = 'cubic-bezier(.5,.02,.5,1)';
        move(round(under, x, y, 512, 'background:radial-gradient(closest-side,#030819 46%,rgba(3,8,25,.93) 58%,rgba(3,8,25,.62) 72%,rgba(3,8,25,.22) 87%,rgba(3,8,25,0))'), [{ transform: 'scale(.05)', opacity: 0 }, { opacity: 1, offset: .12 }, { transform: end, opacity: 1 }], 1150, 30, slow);
        /* one drop on still water. As on a real pond every crest runs twice as fast as the ripple it belongs to: it is born small at the back, travels through, and dies away at the front, while the rings stand further apart the further out they are and lose height as they widen. The light comes from the upper left: on that side it lies on the outer slope of each ring, across the water on the inner one, with the shaded slope beside it */
        var rings = [], drop = function (ms, wait, high) {
          for (var n = 1; n < 7; n++) {
            var c = 1 / (1 + .5 / n), f = [], i, side = function (way, stops) { var o = 1.9 * way / n; return 'radial-gradient(circle 160px at ' + (50 - o * .57).toFixed(2) + '% ' + (50 - o * .82).toFixed(2) + '%' + stops.map(function (q) { return ',rgba(' + q[1] + ',' + q[2] + ') ' + (c * (1 + q[0] / n) * 100).toFixed(1) + '%'; }).join('') + ')'; };
            var look = side(1, [[-.13, '110,196,255', 0], [-.06, '86,184,255', .42], [0, '164,222,255', .94], [.05, '86,184,255', .48], [.14, '90,180,250', 0]]) + ',' + side(-1, [[-.26, '0,3,14', 0], [-.08, '0,3,14', .62], [.02, '0,3,14', .50], [.20, '0,3,14', 0]]) + ',' + side(.4, [[-.40, '40,120,200', 0], [-.12, '40,130,216', .34], [.04, '58,152,238', .42], [.38, '40,120,200', 0]]);
            var glint = 'conic-gradient(from -35deg,#000 0,rgba(0,0,0,.86) 9%,rgba(0,0,0,.40) 27%,rgba(0,0,0,.62) 43%,rgba(0,0,0,.74) 50%,rgba(0,0,0,.60) 57%,rgba(0,0,0,.36) 73%,rgba(0,0,0,.84) 91%,#000 100%)';
            var e = rings[n] = rings[n] || round(water, x, y, 320, 'background:' + look + ';-webkit-mask-image:' + glint + ';mask-image:' + glint + ';');
            for (i = 0; i <= 36; i++) { var t = i / 36, mid = 1.15 * t, at_ = 1.15 * 7 * t * t / n, off = (at_ - mid) / (.12 + .20 * t); f.push({ transform: 'scale(' + Math.max(.004, Math.min(1.7, at_) * far / (160 * c)) + ')', opacity: high * Math.exp(-off * off) * Math.min(1, t * 9) * (1 - t * t * t) / Math.sqrt(1 + 2.2 * mid) }); }
            move(e, f, ms, wait);
          }
        };
        drop(2000, 20, .46);
        /* light on the deer's lines: a round window grows from a place, the deer inside it stands still. lines: they stay lit behind it; else only its bright edge, where the passing water bends them a little */
        var wave = function (cx, cy, lines, ms, wait) {
          var d = 400, last = 1.5 * Math.max(Math.hypot(cx - r.left, cy - r.top), Math.hypot(r.right - cx, cy - r.top), Math.hypot(cx - r.left, r.bottom - cy), Math.hypot(r.right - cx, r.bottom - cy)) / (lines ? 95 : 150), a = [], b = [], i, n = 72;
          var ring = 'radial-gradient(closest-side,' + (lines ? '#000 34%,rgba(0,0,0,.72) 48%,rgba(0,0,0,.34) 66%,rgba(0,0,0,.09) 84%' : 'rgba(0,0,0,0) 30%,rgba(0,0,0,.4) 47%,#000 62%,rgba(0,0,0,.5) 76%,rgba(0,0,0,.14) 90%') + ',rgba(0,0,0,0))', g = round(body, cx, cy, d, 'overflow:hidden;-webkit-mask-image:' + ring + ';mask-image:' + ring);
          var lit = el(g, 'left:' + (r.left - cx + d / 2) + 'px;top:' + (r.top - cy + d / 2) + 'px;width:' + r.width + 'px;height:' + r.height + 'px;max-width:none;transform-origin:' + (cx - r.left) + 'px ' + (cy - r.top) + 'px;will-change:transform;filter:' + (lines ? 'drop-shadow(0 0 9px rgba(93,184,240,.5)) drop-shadow(0 0 24px rgba(42,145,220,.28))' : 'brightness(1.22) drop-shadow(0 0 9px rgba(93,184,240,.55))'), 'img');
          for (i = 0; i <= n; i++) { var t = i / n, s = .07 * Math.pow(last / .07, 1 - Math.pow(1 - t, 1.7)); a.push({ transform: 'scale(' + s + ')', opacity: lines ? Math.min(1, t * 6) : Math.min(.6, t * 3, (1 - t) * 1.6) }); b.push({ transform: 'scale(' + (lines ? 1 : 1 + .025 * Math.sin(Math.PI * Math.min(1, t * 1.4))) / s + ')' }); }
          move(g, a, ms, wait); move(lit, b, ms, wait); return g;
        };
        /* the deer sinks into the night too, all but a breath of it */
        var rest = function () { if (gone || me.off) return; me.late = true;
        deer = el(body, at + 'opacity:0;will-change:opacity;filter:drop-shadow(0 0 9px rgba(93,184,240,.5)) drop-shadow(0 0 24px rgba(42,145,220,.28))', 'img');
        move(deer, [{ opacity: 0 }, { opacity: .16 }], 420, 200);
        lines = wave(x, y, true, 940, 300); wave(x, y, false, 1080, 260); me.late = false; };
        window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { timers.push(window.setTimeout(rest, 40)); }); });      /* the star and the night move first; the deer's light is prepared behind them */
        /* the sun itself: it brightens where the deer already glowed, swells once as its light goes out, and softens into the journey */
        var glow = 'background:radial-gradient(closest-side,rgba(255,238,204,.94) 0,rgba(255,222,156,.84) 4%,rgba(255,198,100,.56) 11%,rgba(255,176,84,.20) 20%,rgba(120,190,250,.20) 34%,rgba(60,140,220,.09) 62%,rgba(42,113,190,0))', D = Math.max(190, r.width * .62), way = [], i;
        var star = round(over, sx, sy, D, glow);
        for (i = 0; i <= 80; i++) { var t = i / 80 * 2, born = 1 - Math.pow(1 - Math.min(1, t / .55), 3), swell = Math.exp(-Math.pow((t - .62) / .30, 2)), gone_ = Math.max(0, Math.min(1, (t - .85) / 1.15)); way.push({ transform: 'scale(' + (.34 + .34 * born + .16 * swell + .26 * gone_) + ')', opacity: .72 * born * (1 - gone_ * gone_ * (3 - 2 * gone_)) }); }
        move(star, way, 2000, 0);
        var sun = round(over, sx, sy, D, glow), beat = [{ transform: 'scale(.25)', opacity: 0 }, { transform: 'scale(.8)', opacity: .75, offset: .42 }, { transform: 'scale(1.3)', opacity: 0 }];
        /* slow internet: the sun keeps calling, a breath at a time, until the night has come */
        var breathe = function () { if (gone || me.off) return; move(sun, beat, 2600, 0, 'ease-in-out'); drop(2600, 500, .3); wave(sx, sy, false, 2300, 300); timers.push(window.setTimeout(breathe, 3000)); }; timers.push(window.setTimeout(breathe, 2300));
        var clear = me.clear = function () { gone = true; timers.forEach(window.clearTimeout); under.remove(); water.remove(); over.remove(); document.removeEventListener('keydown', esc, true); window.removeEventListener('resize', moved); if (k.touch === me) k.touch = null; };
        /* the window changed in the middle of the touch: its light moves with the deer, the night still reaches every corner */
        var moved = function (again) { if (gone) return; var q = heroSig.getBoundingClientRect(), n = q.width / r.width, wide = Math.max(1, Math.hypot(window.innerWidth, window.innerHeight) / far / n), to = function (n) { return 'translate(' + (q.left + q.width / 2) + 'px,' + (q.top + q.height * .5385) + 'px) scale(' + n + ') translate(' + -sx + 'px,' + -sy + 'px)'; }; [under, water, over].forEach(function (e) { e.style.overflow = 'visible'; e.style.transformOrigin = '0 0'; e.style.transform = to(e === under ? n * wide : n); }); if (again !== true) timers.push(window.setTimeout(moved, 350, true)); };
        window.addEventListener('resize', moved);
        /* the night is here: its own deer stands in the same place, so this one melts into it, already moving; the sun's light fades by itself */
        me.pass = function () { me.off = true; over.style.pointerEvents = 'none'; body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in-out', fill: 'both' }); timers.push(window.setTimeout(clear, 1400)); };
        /* touched by accident, touched again: everything folds back into the sun */
        me.back = function () { if (gone || me.folding) return; me.folding = me.off = true; if (k.still) k.still(.7); timers.forEach(window.clearTimeout); over.style.pointerEvents = 'none'; var now = performance.now() - me.at; all.forEach(function (a) { if (a.playState === 'finished' && now > 2000) a.currentTime = Math.min(a.currentTime, 2000); a.updatePlaybackRate(-2.2); a.play(); }); timers.push(window.setTimeout(clear, Math.min(now, 2000) / 2.2 + 60)); };
        /* the journey itself was turned round: the night thins as the deer comes back */
        me.fade = function (ms) { me.off = true; timers.forEach(window.clearTimeout); over.style.pointerEvents = 'none'; [under, water, over].forEach(function (e) { e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.max(300, ms), fill: 'both' }); }); timers.push(window.setTimeout(clear, Math.max(300, ms) + 30)); };
        var no = me.no = function () { if (performance.now() - me.at < 700 || me.off) return; if (k.cancel) k.cancel(); k.asked = undefined; me.back(); };
        var esc = function (e) { if (e.key === 'Escape' && !me.off) { e.preventDefault(); me.at -= 700; no(); } };
        over.addEventListener('click', function (e) { e.stopPropagation(); no(); }); ['wheel', 'touchmove'].forEach(function (n) { over.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); }); document.addEventListener('keydown', esc, true);
        return me;
      };
      /* the sound of the secret, kept low and soft: four slow breaths rise out of still water, each ring a little further apart and wider to the sides than the last, over a quiet ground that sways like the water and then grows still. Nothing in it strikes, nothing is higher than the flute. It rests on the notes of the night's own music (D and A), so the flute that follows answers it and the music comes up through it. Drawn on the spot, so nothing is fetched for it */
      var room = function (a) {      /* the space it sounds in, made once and ahead of time */
        if (k.room && k.room.context === a) return k.room; var n = a.sampleRate * 1.5 | 0, air = a.createBuffer(2, n, a.sampleRate), c, i, d, v = 1, m; k.room = a.createConvolver();
        for (c = 0; c < 2; c++) for (d = air.getChannelData(c), v = 1, m = Math.exp(-5.2 / n), i = 0; i < n; i++) { d[i] = (Math.random() * 2 - 1) * v * Math.min(1, i / 1800); v *= m; }
        k.room.buffer = air; return k.room;
      };
      var splash = function () {
        var a = k.ac; if (!a || k.quiet) return; if (k.still) k.still(.2);
        var t = a.currentTime + .02, G = function (v, to) { var g = a.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, low = function (f, to) { var b = a.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = .3; b.connect(to); return b; }, side = function (v, to) { if (!a.createStereoPanner) return to; var p = a.createStereoPanner(); p.pan.value = v; p.connect(to); return p; };
        var out = G(1, a.destination), far = room(a), wet = G(.7, out), dry = low(1100, G(.8, out)); far.connect(wet); dry.connect(far);
        /* each ring comes back, softer and duller, from one side and then the other */
        var L = a.createDelay(1), R = a.createDelay(1), ring = G(.32, L); L.delayTime.value = .41; R.delayTime.value = .47; L.connect(side(-.7, dry)); L.connect(low(700, G(.5, R))); R.connect(side(.7, dry)); R.connect(G(.4, L));
        var tone = function (f, at, rise, fall, loud, into) { var o = a.createOscillator(), g = G(0, into), b = t + at, n = 24, c = new Float32Array(n), i; for (i = 0; i < n; i++) c[i] = loud * (.5 - .5 * Math.cos(Math.PI * i / (n - 1))); o.frequency.value = f; for (i = 0; i < n; i++) g.gain[i ? 'linearRampToValueAtTime' : 'setValueAtTime'](c[i], b + rise * i / (n - 1)); g.gain.setTargetAtTime(0, b + rise, fall); o.connect(g); o.start(b); o.stop(b + rise + fall * 8); };
        [[146.8, 0, .16, .070, 0], [220, .34, .22, .050, -.25], [246.9, .74, .26, .042, .3], [293.7, 1.32, .32, .040, -.4]].forEach(function (q) { var e = side(q[4], dry); tone(q[0], q[1], q[2], .55, q[3], e); tone(q[0], q[1], q[2], .55, q[3], ring); });
        /* the ground */
        var pad = G(0, dry), wave = G(1, pad), lap = a.createOscillator(), deep = G(.22, wave.gain); pad.gain.setValueAtTime(0, t); pad.gain.linearRampToValueAtTime(1, t + 1.1); pad.gain.setTargetAtTime(0, t + 4, 1.15);
        lap.frequency.setValueAtTime(3, t); lap.frequency.exponentialRampToValueAtTime(.8, t + 3); deep.gain.setValueAtTime(.22, t); deep.gain.linearRampToValueAtTime(0, t + 3.6); lap.connect(deep); lap.start(t); lap.stop(t + 9);
        [[73.4, .026], [146.8, .030], [220, .022]].forEach(function (q, i) { var o = a.createOscillator(), g = G(q[1], wave); o.frequency.value = q[0]; o.detune.value = i % 2 ? 3 : -3; o.connect(g); o.start(t); o.stop(t + 9); });
        var gone = function () { out.disconnect(); dry.disconnect(); far.disconnect(wet); if (k.still === hold) k.still = null; }, over = window.setTimeout(gone, 9600), hold = k.still = function (sec) { window.clearTimeout(over); out.gain.setValueAtTime(out.gain.value, a.currentTime); out.gain.linearRampToValueAtTime(0, a.currentTime + sec); window.setTimeout(gone, sec * 1000 + 60); if (k.still === hold) k.still = null; };      /* muted, or turned round: it fades with everything else */
      };
      var go = function (key) {
        if (!resting() || k.touch) return;
        if (!reduce.matches && heroSig.animate) { k.touch = touch(); sigWrap.classList.remove('dn-near'); }
        var AC = window.AudioContext || window.webkitAudioContext, here = k.touch, wake = function () { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} if (AC && !k.ac) { try { k.ac = new AC({ latencyHint: 'playback' }); } catch (e) {} } try { if (k.ac && k.ac.state !== 'running') k.ac.resume(); splash(); } catch (e) {} if (k.ac && k.voiced) k.voiced(); };      /* whatever happens to the sound, the journey goes on */
             /* 'playback': the sound keeps a longer breath in hand, so a busy computer cannot make it crackle. audioSession: an iPhone with its side switch on silent still plays it, as it does a video */
        if (here && !/Apple/.test(navigator.vendor) && !k.ac) stir().then(function () { if (k.touch === here && !here.folding) wake(); }); else wake();      /* must happen inside the tap on Apple's browsers; the others allow it a little later, once the sound has been woken behind the picture */
        window.requestAnimationFrame(function () { window.setTimeout(function () { if (k.open) k.open(key); else { k.asked = !!key; fetchIt(); } }, 0); });      /* the light is on the screen first */
      };
      var box = heroSig.closest('.home-hero') || sigWrap;
      /* In a browser that has just been started, making the first sound engine stops the whole page for most of a second while the computer's sound is found. Asked for this way it is found in the background, and the engine is then there at once. (Nothing is recorded and nobody is asked anything.) */
      var stirred = null, stir = function () { return stirred || (stirred = new Promise(function (ok) { var m = navigator.mediaDevices; window.setTimeout(ok, 1500); if (!m || !m.enumerateDevices || !window.AudioContext) ok(); else m.enumerateDevices().then(ok, ok); })); };
      var voice = function () { if (/Apple/.test(navigator.vendor)) return; stir().then(function () { var AC = window.AudioContext; if (AC && !k.ac && !k.touch) try { k.ac = new AC({ latencyHint: 'playback' }); room(k.ac); } catch (x) {} }); };
      box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' && resting() && on(e.clientX, e.clientY)) voice(); }, { passive: true });      /* a finger has landed: ready by the time it lifts */
      box.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; if (!hush) { hush = 1; if (!/Apple/.test(navigator.vendor)) stir(); } var over = resting() && on(e.clientX, e.clientY); sigWrap.classList.toggle('dn-near', over); if (over && hush < 2) { hush = 2; voice(); } }, { passive: true });      /* a hand resting on the deer: its voice is made ready now, silently, so it is heard in the very instant of the touch */
      box.addEventListener('pointerleave', function () { sigWrap.classList.remove('dn-near'); });
      box.addEventListener('click', function (e) { if (on(e.clientX, e.clientY)) go(false); });
      heroSig.setAttribute('tabindex', '0'); heroSig.setAttribute('role', 'button'); heroSig.setAttribute('aria-label', 'Step into the night with the deer');
      heroSig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(true); } });
    })();
    window.__deer = { state: function () { return { docked: docked, flying: flying(), handing: handing, at: { p: p, m: fl && fl.m, st: fl && fl.st }, pt: pt, S: g ? g.S : 0, light: { x: light.x, y: light.y, on: light.on, w: light.w } }; } };
  }

  /* 3. Accordions — animate native <details> open and close (height, opacity and a 4px settle). */
  /* Some disclosures start open on wider screens only (1:1 Availability, Scope). */
  var wide = window.matchMedia('(min-width: 769px)');
  if (wide.matches) {
    document.querySelectorAll('details[data-open-desktop]').forEach(function (d) { d.open = true; });
  }
  /* Crossing the breakpoint (a resize, a rotation) switches state at once, without animating. */
  var staticSummaries = function (e) {
    document.querySelectorAll('details[data-static-desktop]').forEach(function (d) {
      var sm = d.querySelector(':scope > summary');
      if (wide.matches) { sm.setAttribute('tabindex', '-1'); sm.setAttribute('aria-disabled', 'true'); }
      else { sm.removeAttribute('tabindex'); sm.removeAttribute('aria-disabled'); }
      if (!e && !wide.matches) return;
      if (d._acc) d._acc(wide.matches, false); else d.open = wide.matches;
    });
  };
  var ACC_MS = 444, ACC_OUT = 333, ACC_EASE = 'cubic-bezier(.3,.7,.3,1)';
  var setAcc = function (d, open, animate) {
    if (d._acc) d._acc(open, animate); else d.open = open;
  };
  /* Opening one item closes the others in its group. */
  var closeSiblings = function (d, animate) {
    var group = d.parentElement && d.closest('[data-one-open]');
    if (!group) return;
    var line = d.querySelector(':scope > summary') || d;
    var before = line.getBoundingClientRect().top, shifted = false;
    root.style.overflowAnchor = 'none';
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
      var from = d.open ? body.getBoundingClientRect().height : 0;
      var pad = anim ? getComputedStyle(body).paddingBottom : null;
      if (anim) anim.cancel();
      var padFull = getComputedStyle(body).paddingBottom;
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
      if (d.hasAttribute('data-static-desktop') && wide.matches) return;
      var opening = !(d.open && !d.classList.contains('is-closing'));
      if (opening) closeSiblings(d, true);
      d._acc(opening, true);
    });
  });
  staticSummaries();
  if (wide.addEventListener) wide.addEventListener('change', staticSummaries);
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
  /* 3c. The Work (1:1). */
  Array.prototype.forEach.call(document.querySelectorAll('[data-pathways]'), function (group) {
    var cards = Array.prototype.slice.call(group.querySelectorAll('[data-pathway]'));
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

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) openForTarget(hashTarget(), true);
  });

  /* 4. Reveal engine — one mechanism for the whole site. */
  var T0 = performance.now();
  if (!reduce.matches && 'IntersectionObserver' in window) {
    root.classList.add('motion-ready');
    /* The blocks of each section, in reading order. */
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
    var SEQ_STEP = 170, seqCount = 0;
    document.querySelectorAll('main section').forEach(function (sec) {
      var lines = sec.querySelectorAll('[data-seq]');
      if (lines.length && !seqCount) seqCount = lines.length;
      /* A line may name its own moment (data-seq-at, ms). */
      lines.forEach(function (el, i) { el.style.setProperty('--sd', (el.hasAttribute('data-seq-at') ? +el.getAttribute('data-seq-at') : i * SEQ_STEP) + 'ms'); units.push(el); });
    });
    var OPENING_PHOTO = SEQ_STEP * Math.max(0, Math.min(seqCount, 5) - 1) + 160;
    /* Stagger index for list / grid items (capped so long lists stay calm). */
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
      /* its section has begun: photos waiting on it continue */
      var box = el.parentElement && el.parentElement.closest('[data-reveal]');
      if (box && !box.dataset.inAt) {
        box.dataset.inAt = el.dataset.inAt;
        if (box._onBegin) { box._onBegin.forEach(function (fn) { fn(); }); box._onBegin = null; }
      }
    };
    /* Several blocks at once: top to bottom, a beat apart. One layout read. */
    var revealAll = function (els) {
      els.map(function (el) { return [el.getBoundingClientRect().top, el]; })
        .sort(function (a, b) { return a[0] - b[0]; })
        .forEach(function (pair, i) { reveal(pair[1], Math.min(i, MAX_BEATS) * BEAT); });
    };
    var msOf = function (el) {
      var v = getComputedStyle(el).getPropertyValue('--rv-time').trim();
      return v ? parseFloat(v) * (/ms$/.test(v) ? 1 : 1000) : 555;
    };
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
    /* One observer. */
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
      /* A jump (a position the browser restores late or in steps, a jump link, a long fling) settles the same way. */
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
    assetsReady.then(function () {
      setTimeout(function () {
        afterTwoFrames(function () {
          T0 = performance.now();
          var seqShown = false;
          units.forEach(function (el) {
            if (!el.hasAttribute('data-seq')) return;
            var r = el.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) { reveal(el); seqShown = true; }
          });
          /* then everything else, as the last opening line begins */
          setTimeout(observe, seqShown ? SEQ_STEP * Math.max(0, Math.min(seqCount, 5) - 1) : 0);
        });
      }, document.querySelector('.page-home') ? 0 : 180);
    });
  } else {
    document.querySelectorAll('svg').forEach(function (svg) {
      if (svg.pauseAnimations) svg.pauseAnimations();
    });
  }

  /* Photographs keep their space and fade in once decoded (CSS holds them at 0). */
  Array.prototype.forEach.call(document.querySelectorAll('.editorial__media img, .story__portrait img'), function (img) {
    whenReady(img, function () { img.classList.add('is-loaded'); });
  });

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

  /* Approach graphics run only while on screen (CSS animations pause; the Movement field's SMIL morph pauses too). */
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

  /* 5. Interior pages — sticky section nav scroll-spy (no-op without one). */
  var subnav = document.querySelector('.subnav');
  /* Phones and tablets: tuck the section bar away on scroll down, bring it back on scroll up. */
  if (subnav && window.matchMedia) {
    var narrow = window.matchMedia('(max-width: 1099.98px)'), lastY = window.scrollY;
    onScroll(function () {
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
        if (!el || !el.getClientRects().length) return;
        var top = el.getBoundingClientRect().top;
        if (top < line || (atBottom && top < window.innerHeight * 0.6)) current = sectionIds[i];
      });
      subnavLinks.forEach(function (a) {
        var on = a.getAttribute('data-section') === current;
        if (on && a.getAttribute('aria-current') !== 'location') {
          /* Keep the active item in view in the horizontally scrolling bar. */
          var bar = a.closest('ul');
          if (bar && bar.scrollWidth > bar.clientWidth) {
            /* Move only as far as needed to bring the active item into view. */
            var pad = 20, padL = parseFloat(getComputedStyle(bar).paddingLeft) || pad, itemL = a.parentNode.offsetLeft - bar.offsetLeft, itemR = itemL + a.offsetWidth;
            var target = null;
            if (itemL - padL < bar.scrollLeft) target = itemL - padL;
            else if (itemR + pad + 36 > bar.scrollLeft + bar.clientWidth) target = itemR + pad + 36 - bar.clientWidth;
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
    /* Wide screens. */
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

    /* Phones / tablets. */
    var bar = subnav.querySelector('ul');
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'subnav__more';
    more.setAttribute('aria-label', 'More sections');
    more.innerHTML = '<span aria-hidden="true">&rsaquo;</span>';
    subnav.appendChild(more);
    var markBar = function () {
      var max = bar.scrollWidth - bar.clientWidth;
      /* When the chips overflow, the arrow gets its own lane (CSS). */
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

  /* 6. FACE (Approach) — desktop. */
  var face = document.querySelector('[data-face]');
  if (face) {
    var rail = face.querySelector('.face__rail');
    var hint = face.querySelector('.face__hint');
    var btns = Array.prototype.slice.call(face.querySelectorAll('.face__btn'));
    var panels = btns.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
    panels.forEach(function (p, i) { p.setAttribute('role', 'region'); p.setAttribute('aria-labelledby', btns[i].id); });
    var current = -1;
    /* One light for the four letters (Approach). */
    var faceLight = face.classList.contains('face--word') ? null : document.createElement('i');
    if (faceLight) { faceLight.className = 'face__light'; faceLight.setAttribute('aria-hidden', 'true'); rail.insertBefore(faceLight, rail.firstChild); }
    var moveLight = function (i) {
      if (!faceLight) return;
      faceLight.classList.toggle('is-out', i < 0);
      if (i < 0) return;
      faceLight.classList.toggle('is-gold', btns[i].classList.contains('face__btn--gold'));
      faceLight.style.transform = 'translate3d(' + btns[i].offsetLeft + 'px,' + btns[i].offsetTop + 'px,0)';
    };
    if ('ResizeObserver' in window) new ResizeObserver(function () { moveLight(current); }).observe(rail);
    else onResize(function () { moveLight(current); });
    var open = function (i) {
      /* the words arrive from the side the chosen letter lies on (site.css: face-word) */
      face.style.setProperty('--face-from', i < 0 || current < 0 ? '0' : i > current ? '1' : '-1');
      current = i;
      btns.forEach(function (b, k) {
        b.setAttribute('aria-expanded', k === i ? 'true' : 'false');
        panels[k].hidden = k !== i;
      });
      if (!rail.hidden) moveLight(i);
      face.dispatchEvent(new Event('toggle'));
    };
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
      b.addEventListener('keydown', function (e) {
        var n = btns.length, k = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') k = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') k = (i - 1 + n) % n;
        if (k !== null) { e.preventDefault(); btns[k].focus(); }
      });
    });
    rail.hidden = false;
    if (hint) hint.hidden = false;
    face.classList.add('is-js');
    open(0);
    if (faceLight) afterTwoFrames(function () { faceLight.classList.add('is-ready'); });
  }

  /* 7. Form helpers. */
  document.querySelectorAll('fieldset[data-require-one]').forEach(function (set) {
    var boxes = set.querySelectorAll('input[type="checkbox"]');
    var check = function () {
      var any = Array.prototype.some.call(boxes, function (b) { return b.checked; });
      boxes[0].setCustomValidity(any ? '' : set.getAttribute('data-require-one'));
    };
    boxes.forEach(function (b) { b.addEventListener('change', check); });
    check();
  });

  /* "I'm not sure yet" and the five specific areas are mutually exclusive. */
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

  /* Group interest. */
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

  /* 7a. Alignment form, one question at a time. */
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
    /* A single choice (radio) moves on by itself, except on the last question. */
    form.addEventListener('change', function (e) {
      if (e.target.type === 'radio' && at < steps.length - 1 && steps[at].contains(e.target)) {
        setTimeout(function () { if (valid()) show(at + 1, true); }, 250);
      }
    });
    /* If the browser blocks submission on a hidden invalid field, jump to it. */
    form.addEventListener('invalid', function (e) {
      for (var k = 0; k < steps.length; k++) { if (steps[k].contains(e.target) && k !== at) { show(k, true); break; } }
    }, true);
    show(0, false);
  })();

  /* 7b. Web3Forms — one submission handler for every form[data-web3] (Alignment Call, Group interest, Collaboration). */
  /* "What is the best way to reach you?". */
  var reachKind = function (v) { return v.indexOf('@') > -1 ? 'email' : 'tel'; };
  document.querySelectorAll('input[data-reach-one]').forEach(function (inp) {
    var check = function () {
      var v = inp.value.trim(), msg = '';
      if (v) {
        if (reachKind(v) === 'email') { if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'That email looks incomplete. Please check it, or give a phone number.'; }
        else if (v.replace(/\D/g, '').length < 7 || /[^\d\s().+-]/.test(v)) msg = 'Please give an email, or a phone number with your country code.';
      }
      inp.setCustomValidity(msg);
    };
    inp.addEventListener('input', check); check();
  });

  /* 7c. The controls, one family. */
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
      if (first === f) window.setTimeout(function () { f.focus(); }, 0);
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
      e.preventDefault();
      if (errors) errors.hidden = true;
      var bot = form.querySelector('input[name="botcheck"]');
      if (bot && bot.checked) return;
      if (btn) { btn.style.minWidth = btn.offsetWidth + 'px'; btn.disabled = true; btn.textContent = 'Sending…'; }
      /* Fields in form order. */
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
        if (el.hasAttribute('data-reach-one')) {
          var rv = el.value.trim();
          if (reachKind(rv) === 'email') data.append('email', rv); else data.append('whatsapp', rv.replace(/[\s().-]/g, ''));
          return;
        }
        /* Accept a phone number typed any way; send it without spaces, dashes or brackets. */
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

  /* 8. Get in touch — no floating button. */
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
      /* Focus the question (not a choice), so no option looks preselected. */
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
    sheet.addEventListener('cancel', function (e) { e.preventDefault(); closeSheet(); });
    sheet.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = Array.prototype.slice.call(sheet.querySelectorAll('a[href], button'));
      var i = f.indexOf(document.activeElement);
      if (i < 0 && e.shiftKey) i = 0;
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    });
    sheet.querySelector('.contact-sheet__close').addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    /* Leaving for a form, then coming back (bfcache): never return to an open sheet. */
    window.addEventListener('pageshow', function () { root.classList.remove('is-leaving'); if (sheet.open) { sheet.classList.remove('is-shown'); sheet.close(); root.classList.remove('contact-open'); } });
    /* Choosing an option: the sheet and page fade out, then the form opens (and fades in with its own page opening). */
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
    document.addEventListener('toggle', function () { window.requestAnimationFrame(measureMarks); }, true);
    if ('ResizeObserver' in window) new ResizeObserver(function () { window.requestAnimationFrame(measureMarks); }).observe(document.querySelector('main') || document.body);
    measureMarks();
  }

  /* 9. Hash landing. */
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
  window.addEventListener('hashchange', function () {
    var t = hashTarget();
    if (t && t.closest('details:not([open])')) land();
  });
  /* Home opening and header. */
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
    var night = document.querySelector('.hero-night'), nightI = night ? Array.prototype.slice.call(night.children) : [];
    var NP = 80, sky = null, skyOver = false;
    var skySet = function (cx, cy) { if (!night) return; var hr = night.getBoundingClientRect(); if (hr.width) sky = { x: cx - hr.left + NP, y: cy - hr.top + NP }; };
    var skyDraw = function (R) {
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
    if (!weak && mistEl && wrap && pt && gate && root.classList.contains('bc-op')) { mapImg = new Image(); mapImg.src = 'assets/images/sigil-flow.webp'; window.__rmMap = mapImg; }
    var TIP_AT = .045;
    var ANTLER_TIPS = [[.3367, .0096], [.1307, .0386], [.0267, .1722], [.0398, .3715], [.1595, .2116], [.4068, .1689], [.408, .2815], [.2239, .2969],
                       [.6652, .0096], [.8693, .0386], [.9716, .1711], [.9625, .3675], [.8409, .2108], [.5943, .1689], [.5943, .2815], [.7761, .2991]];
    if (mapImg) root.classList.add('r1');
    var slowNet = !!window.__slowNet || /(^|-)2g$/.test((nav.connection && nav.connection.effectiveType) || '');
    var HY = !!mapImg && (force || !slowNet) && !/[?&]rmh=0/.test(location.search), vid = null;
    var HY_KD0 = .93, HY_CA = .75;
    var HY_BOX = [.1292, .14, .7417, .733], HY_AR = 500 / 480, HX0 = 3600, HX1 = 4000, HY_G0 = 3850, HY_E0 = 3700, HY_E1 = 4500, HY_W0 = 3800, HY_SHARP = .9;
    if (HY) try { vid = window.__rmVid || null;
      if (!vid) { vid = document.createElement('video'); vid.muted = true; vid.defaultMuted = true; vid.playsInline = true; vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.preload = 'auto';
        if (!vid.canPlayType || !vid.canPlayType('video/mp4; codecs="avc1.64001f"')) throw 0;
        vid.src = 'assets/video/open-r1.mp4?v=202612231200c2'; vid.load(); window.__rmVid = vid;
        var wp = vid.play(); if (wp && wp.then) wp.then(function () { if (vid && !vid.__go) vid.pause(); }, function (e) {
          if (vid && e && e.name === 'NotAllowedError') { vid.__no = true; try { vid.dispatchEvent(new Event('rmno')); } catch (x) {} } }); }
    } catch (e) { vid = null; window.__rmVid = null; }
    else window.__rmVid = null;
    var RM = { d0: 475, dT: 4275, g0: 3250, gT: 850, w0: 3500, wT: 2600, wP: 1.25, wK: 1.9, h0: 4000, hT: 950, cvOut: 475, fail: 10000 };
    var R1T = { L0: 250, L1: 3250, FL: 650, J0: 2600, J1: 3500, S0: 1900, S1: 2850, A0: 3350, A1: 3900, G0: 3550, G1: 4250 };
    var frontAt = function (t) { var x = cl((t - R1T.L0) / (R1T.L1 - R1T.L0)); return .8 * x * (1.2 - .2 * x) + .2 * sine(x); };
    var F_K = 1.46, drawE = function (x) { return .6 * x + .4 * sine(x); };
    var rmMake = function () {
      if (!mapImg || !mapImg.complete || !mapImg.naturalWidth || !deer.complete || !deer.naturalWidth) return null;
      mistEl.style.position = 'relative';
      var w = deer.offsetWidth, h = deer.offsetHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return null;
      var cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: !force });
      if (!gl) return null;
      var sh = function (type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('rm shader'); return o; };
      /* EARS. */
      var EARS = [{ c: [.36, .56], B: [-.03, .159, -.234, -.025], t: [-.00456, -.00386] }, { c: [.64, .56], B: [-.01, -.1765, .204, -.02], t: [.00492, .00211] }];
      var rmEarMask = function (ek, EAR, EARS) {
        var W = ek.width, H = ek.height, x2 = ek.getContext('2d'), im = x2.createImageData(W, H), px = im.data, n = EAR.length;
        var M = .009 * W, RT = .011 * W, XA = .336, XB = .372, FF = 2.4, RC = .006 * W, NT = 8;
        for (var i = 3; i < px.length; i += 4) px[i] = 255;
        var P = EAR.map(function (q) { return [q[0] * W, q[1] * H]; });
        var bx0 = W, by0 = H, by1 = 0; P.forEach(function (q) { bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]); });
        var pad = Math.ceil(.15 * W), SD = EARS.map(function (E, side) {
          var sg = side ? -1 : 1; return { cx: (side ? 1 - E.c[0] : E.c[0]) * W, cy: E.c[1] * H, b0: E.B[0], b1: sg * E.B[1], b2: sg * E.B[2], b3: E.B[3], tx: sg * E.t[0] * W, ty: E.t[1] * W }; });
        for (var y = Math.max(0, Math.floor(by0 - pad)); y < Math.min(H, by1 + pad); y++) for (var x = Math.max(0, Math.floor(bx0 - pad)); x < Math.min(W, XB * W + 1); x++) {
          var qx = x + .5, qy = y + .5, best = 1e9, nx = 0, ny = 0, ins = false;
          var yc = P[0][1] + Math.max(0, P[0][0] - qx) * 1.2; for (var g = 0; g < NT; g++) if (qx >= P[g][0] && qx < P[g + 1][0]) yc = P[g][1] + (P[g + 1][1] - P[g][1]) * (qx - P[g][0]) / (P[g + 1][0] - P[g][0]);
          var h = (qy - (yc - M - RC)) / RC; h = h < 0 ? 0 : h > 1 ? 1 : h; if (!h) continue;
          var hk = h * h * (3 - 2 * h);
          for (var a = 0, b = n - 1; a < n; b = a++) { var ax = P[a][0], ay = P[a][1], ex = P[b][0] - ax, ey = P[b][1] - ay;
            if ((ay > qy) !== (P[b][1] > qy) && qx < ex * (qy - ay) / ey + ax) ins = !ins;
            var t = ((qx - ax) * ex + (qy - ay) * ey) / (ex * ex + ey * ey); t = t < 0 ? 0 : t > 1 ? 1 : t; var ux = qx - ax - t * ex, uy = qy - ay - t * ey, dd = ux * ux + uy * uy; if (dd < best) { best = dd; nx = ux; ny = uy; } }
          var d = Math.sqrt(best), r = (qx / W - XA) / (XB - XA); r = r < 0 ? 0 : r > 1 ? 1 : r;
          var kr = 1 - r * r * (3 - 2 * r);
          for (var side = 0; side < SD.length; side++) { var S = SD[side], ko = 1;
            if (!ins && d > M) { var hx = qx - nx - S.cx, hy = qy - ny - S.cy, dx = S.b0 * hx + S.b1 * hy + S.tx, dy = S.b2 * hx + S.b3 * hy + S.ty;
              var dl = Math.sqrt(dx * dx + dy * dy), c = dl ? ((nx * dx + ny * dy) / d / dl + .4) : 0; c = c < 0 ? 0 : c > 1 ? 1 : c; var R = RT + Math.max(0, FF * dl - RT) * c * c * (3 - 2 * c), u = (d - M) / R; ko = u >= 1 ? 0 : 1 - u * u * (3 - 2 * u); }
            ko *= hk;
            var o = (y * W + (side ? W - 1 - x : x)) * 4, fd = Math.min(1, 12 * (1 - ko)) * Math.max(0, Math.min(1, 10 * (ko - .005))) * kr;
            px[o + side] = Math.round(255 * ko * kr); px[o + 2] = Math.round(255 * (fd < 0 ? 0 : fd > 1 ? 1 : fd)); }
        }
        x2.putImageData(im, 0, 0);
      };
      var rmEarGLSL = function (EARS, A) {
        var f = function (n) { var s = n.toFixed(5); return s.indexOf('.') < 0 ? s + '.' : s; }, cc = function (E) { return 'vec2(' + f(E.c[0]) + ',' + f(E.c[1] * A) + ')'; }, bb = function (E) { return 'vec4(' + E.B.map(f).join(',') + ')'; }, tt = function (E) { return 'vec2(' + f(E.t[0]) + ',' + f(E.t[1]) + ')'; };
        return { fn: 'vec2 sr(vec2 u,float s,vec2 c,vec4 B,vec2 t){vec4 n=vec4(1.+s*B.x,s*B.y,s*B.z,1.+s*B.w);vec2 r=u-c-s*t;return c+vec2(n.w*r.x-n.y*r.y,n.x*r.y-n.z*r.x)/(n.x*n.w-n.y*n.z);}vec2 tv(vec2 u){return vec2(u.x,1.-u.y/' + f(A) + ');}',
          main: 'vec2 u=vec2(v.x,(1.-v.y)*' + f(A) + ');vec2 ba=vec2(0.),bz=vec2(1.);for(int i=0;i<8;i++){vec2 md=(ba+bz)*.5;vec2 gg=vec2(texture2D(k,tv(sr(u,md.x*e,' + cc(EARS[0]) + ',' + bb(EARS[0]) + ',' + tt(EARS[0]) + '))).r,texture2D(k,tv(sr(u,md.y*e,' + cc(EARS[1]) + ',' + bb(EARS[1]) + ',' + tt(EARS[1]) + '))).g)-md;vec2 sp=step(0.,gg);ba=mix(ba,md,sp);bz=mix(md,bz,sp);}vec2 kk=(ba+bz)*.5;kk*=step(.006,kk);vec2 w=tv(mix(mix(u,sr(u,kk.x*e,' + cc(EARS[0]) + ',' + bb(EARS[0]) + ',' + tt(EARS[0]) + '),step(.006,kk.x)),sr(u,kk.y*e,' + cc(EARS[1]) + ',' + bb(EARS[1]) + ',' + tt(EARS[1]) + '),step(.006,kk.y)));float fd=1.-texture2D(k,w).b*min(1.,e*4.);' };
      };
      var EG = rmEarGLSL(EARS, cv.height / cv.width);
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
      /* d = the deer, m = the map (when each part appears), p = how far the drawing has come, b = the breath's lift. */
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform sampler2D d,m,k;uniform float p,b,g,f,j,e,z;varying vec2 v;' + EG.fn + 'void main(){' + EG.main + 'vec4 c=texture2D(d,w)*fd;vec4 mm=texture2D(m,w);float t=mm.r;vec3 un=c.rgb/max(c.a,.01);float hi=max(un.r,max(un.g,un.b));float lo=min(un.r,min(un.g,un.b));float wl=smoothstep(.62,.8,hi)*smoothstep(.55,.75,lo/max(hi,.01))*smoothstep(.55,.85,c.a);float sl=smoothstep(t,t+.02,p);float sf=smoothstep(t,t+.07,f);float s=mix(sf,max(sl,sf),wl);float gm=smoothstep(.3,.7,mm.b);float jt=clamp((v.y-.5)/.5,0.,1.);float sj=smoothstep(jt,jt+.1,j);s=mix(s,sj,gm);float ag=p-t;float hd=wl*sl*(1.-smoothstep(0.,.025,ag))*(1.-gm);float cool=1.-smoothstep(.03,.3,ag);float gr=1.-smoothstep(g*1.05-.3,g*1.05,length(w-vec2(.5)));float kd=mix(mix(z+(1.-z)*gr,1.,wl),1.,gm);vec3 q=mix(c.rgb,vec3(.86,.94,1.)*c.a,wl*cool*.6);vec4 o=vec4(q*(kd+b)+vec3(.84,.93,1.)*c.a*hd*.9,c.a)*s;o=min(o,1.);o.a=max(o.a,max(o.r,max(o.g,o.b)));gl_FragColor=o;}'));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('rm link'); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      /* the deer at the size it is shown, resampled by the browser itself, so the hand-over to the picture is pixel for pixel */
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
      var EAR = [[.1703, .4358], [.1967, .441], [.2233, .4491], [.25, .4572], [.2767, .4685], [.3033, .4798], [.33, .4928], [.3533, .5074], [.37, .5236], [.4, .5236], [.4, .6159], [.3467, .5939], [.3333, .5916], [.3067, .5906], [.28, .5884], [.2567, .5835], [.2367, .5754], [.22, .5624], [.205, .5462], [.1917, .5252], [.1817, .5025], [.175, .4798], [.1707, .4572]];
        var ek = document.createElement('canvas'); ek.width = 550; ek.height = Math.round(550 * cv.height / cv.width); rmEarMask(ek, EAR, EARS);
        tex(2, ek, false); gl.uniform1i(gl.getUniformLocation(pr, 'k'), 2); gl.uniform1f(gl.getUniformLocation(pr, 'e'), 0);
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (gl.getError()) throw new Error('rm gl');
      cv.className = 'rm-cv'; cv.setAttribute('aria-hidden', 'true');
      var dR = deer.getBoundingClientRect(), mR = mistEl.getBoundingClientRect();
      cv.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop).toFixed(2) + 'px;width:' + dR.width.toFixed(2) + 'px;height:' + dR.height.toFixed(2) + 'px';
      mistEl.appendChild(cv);
      var tc = null, tm = Math.ceil(dR.width * .1); tc = document.createElement('canvas'); tc.width = Math.round((dR.width + 2 * tm) * dpr); tc.height = Math.round((dR.height + 2 * tm) * dpr); tc.className = 'rm-cv'; tc.setAttribute('aria-hidden', 'true');
        tc.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft - tm).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop - tm).toFixed(2) + 'px;width:' + (dR.width + 2 * tm).toFixed(2) + 'px;height:' + (dR.height + 2 * tm).toFixed(2) + 'px'; mistEl.appendChild(tc);
      var hyb = null;
      if (vid && !vid.error && !vid.__no) try {
        var vW = dR.width / HY_BOX[2], vH = vW * HY_AR, vc = document.createElement('canvas'); vc.width = Math.round(vW * dpr); vc.height = Math.round(vH * dpr);
        var g2 = vc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (g2) { var sh2 = function (type, src) { var o = g2.createShader(type); g2.shaderSource(o, src); g2.compileShader(o); if (!g2.getShaderParameter(o, g2.COMPILE_STATUS)) throw new Error('hy shader'); return o; };
          var p2 = g2.createProgram(); g2.attachShader(p2, sh2(g2.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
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
      if (tc) try {
        var mw = mapImg.naturalWidth, mh = mapImg.naturalHeight, kc = document.createElement('canvas'); kc.width = mw; kc.height = mh;
        var kx = kc.getContext('2d', { willReadFrequently: true }); kx.drawImage(mapImg, 0, 0); var md = kx.getImageData(0, 0, mw, mh).data;
        kx.clearRect(0, 0, mw, mh); kx.drawImage(deer, 0, 0, mw, mh); var dd = kx.getImageData(0, 0, mw, mh).data;
        var RS = Math.max(3, Math.round(.009 * mw));
        var inkAt = function (x, y) { if (x < 0 || y < 0 || x >= mw || y >= mh) return false; var i = (y * mw + x) * 4; return dd[i + 3] >= 110 && md[i + 2] <= 127; };
        var gb = ((getComputedStyle(root).getPropertyValue('--glow-blue') || '').trim() || '96,164,255'), db = ((getComputedStyle(root).getPropertyValue('--deep-blue-rgb') || '').trim() || '42,113,170');
        var GS = 128, glow = document.createElement('canvas'); glow.width = GS; glow.height = GS; var gx2 = glow.getContext('2d'), gr = gx2.createRadialGradient(GS / 2, GS / 2, 0, GS / 2, GS / 2, GS / 2);
        gr.addColorStop(0, 'rgba(232,246,255,.98)'); gr.addColorStop(.06, 'rgba(150,214,250,.62)'); gr.addColorStop(.16, 'rgba(' + gb + ',.26)'); gr.addColorStop(.32, 'rgba(' + db + ',.1)'); gr.addColorStop(.62, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        gx2.fillStyle = gr; gx2.fillRect(0, 0, GS, GS);
        var ends = ANTLER_TIPS.map(function (tpt) {
          var tx0 = Math.floor(tpt[0] * mw), ty0 = Math.floor(tpt[1] * mh), bestR = -1, sx = tx0, sy = ty0, ex, ey;
          for (ey = -RS; ey <= RS; ey++) for (ex = -RS; ex <= RS; ex++) { if (ex * ex + ey * ey > RS * RS || !inkAt(tx0 + ex, ty0 + ey)) continue;
            var rv = md[((ty0 + ey) * mw + tx0 + ex) * 4]; if (rv > bestR) { bestR = rv; sx = tx0 + ex; sy = ty0 + ey; } }
          if (bestR < 0) bestR = md[(Math.min(mh - 1, ty0) * mw + Math.min(mw - 1, tx0)) * 4];
          var R2 = Math.round(.03 * mw), tR = bestR; for (ey = -R2; ey <= R2; ey++) for (ex = -R2; ex <= R2; ex++) if (ex * ex + ey * ey <= R2 * R2 && inkAt(sx + ex, sy + ey)) tR = Math.max(tR, md[((sy + ey) * mw + sx + ex) * 4]);
          return [tR / 255, (sx + .5) / mw, (sy + .5) / mh, Math.random() * 6.2832, 0]; });
        var wlAt = function (i) { var a = dd[i + 3] / 255; if (a < .55 || md[i + 2] > 127) return false; var r = dd[i] / 255 / a, g = dd[i + 1] / 255 / a, b = dd[i + 2] / 255 / a, hi = Math.max(r, g, b); return hi > .7 && Math.min(r, g, b) / hi > .65; };
        var heads = []; for (var hv0 = 0; hv0 < 256; hv0++) heads.push([]);
        var HJ = 7;
        for (var hy = 0; hy < mh; hy++) for (var hx = 0; hx < mw; hx++) { var hi0 = (hy * mw + hx) * 4; if (!wlAt(hi0)) continue;
          var hb = heads[md[hi0]], hk = -1; for (var hc = 0; hc < hb.length; hc++) if (Math.abs(hb[hc][0] / hb[hc][2] - hx) < HJ && Math.abs(hb[hc][1] / hb[hc][2] - hy) < HJ) { hk = hc; break; }
          if (hk < 0) hb.push([hx, hy, 1]); else { hb[hk][0] += hx; hb[hk][1] += hy; hb[hk][2]++; } }
        heads = heads.map(function (hb) { return hb.filter(function (q) { return q[2] >= 3; }).sort(function (a2, b2) { return b2[2] - a2[2]; }).slice(0, 4).map(function (q) { return [(q[0] / q[2] + .5) / mw, (q[1] / q[2] + .5) / mh]; }); });
        tp = { ends: ends, heads: heads, glow: glow, gs: GS, k: dR.width * dpr / mw, m: tm * dpr, w: dR.width * dpr, h: dR.height * dpr };
      } catch (e) { tp = null; }
      return { hy: hyb, tp: tp, tc: tc, tx: tc && tc.getContext('2d'), cv: cv, gl: gl, p: gl.getUniformLocation(pr, 'p'), b: gl.getUniformLocation(pr, 'b'), g: gl.getUniformLocation(pr, 'g'), f: gl.getUniformLocation(pr, 'f'), j: gl.getUniformLocation(pr, 'j'), e: gl.getUniformLocation(pr, 'e'), z: gl.getUniformLocation(pr, 'z') };
    };
    var rmDropGl = function () {
      if (!rm || !rm.cv) return;
      try { var x = rm.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      if (rm.cv.parentNode) rm.cv.parentNode.removeChild(rm.cv); rm.cv = null;
    };
    var rmDropTips = function () { if (!rm || !rm.tc) return; if (rm.tc.parentNode) rm.tc.parentNode.removeChild(rm.tc); rm.tc = null; rm.tx = null; };
    var hyDrop = function () { if (!rm || !rm.hy) return; var h = rm.hy; rm.hy = null;
      try { var x = h.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      if (h.cv.parentNode) h.cv.parentNode.removeChild(h.cv); try { vid.pause(); } catch (e) {}
      var v0 = vid, rel = function () { try { v0.removeAttribute('src'); v0.load(); if (window.__rmVid === v0) window.__rmVid = null; } catch (e) {} };
      whenQuiet(rel);
      if (rm.cv) rm.cv.style.opacity = ''; if (rm.tc) rm.tc.style.opacity = ''; };
    var lastSc = 0; window.addEventListener('scroll', function () { lastSc = performance.now(); }, { passive: true });
    var whenQuiet = function (fn) {
      var t0 = performance.now(), tick = function () {
        var d = window.__deer && window.__deer.state(), n = performance.now();
        if (n - t0 < 8000 && ((d && (d.flying || d.handing)) || n - lastSc < 400)) { window.setTimeout(tick, 200); return; }
        if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 500 }); else fn();
      };
      window.setTimeout(tick, 280);
    };
    var HY_WAIT = 1500;
    var rmNet = function () { window.clearTimeout(failT); failT = window.setTimeout(function () { if (!done) finish(true); }, RM.fail); };
    var rmDrop = function () { hyDrop(); rmDropGl(); rmDropTips(); };
    var rmSkip = function (now) { rmDrop(); rm.t0 = Math.min(rm.t0, now - RM.w0); rm.h0 = now - rm.t0; };
    var rmEnd = function (fly) {
      if (!rm) return;
      if (fly) {
        var lay = [rm.hy && rm.hy.cv, rm.cv, rm.tc].filter(Boolean), r0 = rm;
        lay.forEach(function (el) { el.style.transition = 'opacity 240ms linear'; });
        window.requestAnimationFrame(function () { lay.forEach(function (el) { el.style.opacity = '0'; }); });
        gate.style.opacity = ''; gate.style.transform = '';
        var drop = function () { var k = rm; rm = r0; rmDrop(); rm = k; lay.forEach(function (el) { el.style.transition = ''; }); };
        whenQuiet(drop);
        return;
      }
      rmDrop();
      pt.style.opacity = '0'; gate.style.opacity = ''; gate.style.transform = ''; wrap.style.setProperty('--rm-g', '1'); wrap.style.setProperty('--rm-gs', '1');
    };
    var frameMap = function (now) {
      if (done || heroDone) return;
      try {
        var t = now - rm.t0, hy = rm.hy, hx = 1;
        if (hy) {
          if (!hy.on) {
            if (vid.currentTime > 0 && !vid.paused) { hy.on = true; hy.lt = now; rmNet(); rm.t0 = now - vid.currentTime * 1000; if (rm.tc) rmDropTips(); root.classList.add('rmh');
              rm.hyOn = true; rm.G0 = HY_G0; rm.w0 = HY_W0; rm.h0 = HY_E1 - 50; rm.end = rm.h0 + RM.hT + RM.cvOut + 60; }
            else if (hy.fail || vid.error || now - hy.ask > HY_WAIT) { hyDrop(); hy = null; rm.t0 = now; root.classList.add('rmh-no'); rmNet(); if (dec8.swap(now)) return; }
            else rm.t0 = now;
            t = now - rm.t0;
          }
          if (hy && hy.on) {
            if (!hy.cut) { var vt = vid.currentTime * 1000;
              t = Math.max(hy.pt, Math.min(t, vt + 50)); rm.t0 = now - t;
              if (vt !== hy.lv) { hy.lv = vt; hy.lt = now; } else if (now - hy.lt > 400) { hy.cut = true; hy.x0 = Math.min(hy.x0, t); root.classList.add('rmh-cut'); }
            }
            hy.pt = t; hx = ss((t - hy.x0) / (HX1 - HX0));
            if (hx >= 1) { hyDrop(); hy = null; root.classList.add('rmh-x'); }
            else { try { var g2 = hy.gl, vn = vid.currentTime; if (vid.readyState >= 2 && vn !== hy.up) { hy.up = vn; g2.texImage2D(g2.TEXTURE_2D, 0, g2.RGBA, g2.RGBA, g2.UNSIGNED_BYTE, vid); g2.clear(g2.COLOR_BUFFER_BIT); g2.drawArrays(g2.TRIANGLE_STRIP, 0, 4);
                if (!hy.seen && !hy.cut && t > 700 && vid.currentTime > .6) {
                  var cw = hy.cv.width, ch = hy.cv.height, bw = Math.max(1, Math.round(cw * .2)), bh = Math.max(1, Math.round(ch * .35)), px = new Uint8Array(bw * bh * 4), top = 0;
                  g2.readPixels(Math.round(cw * .4), Math.round(ch * .1), bw, bh, g2.RGBA, g2.UNSIGNED_BYTE, px);
                  for (var qi = 3; qi < px.length; qi += 16) if (px[qi] > top) top = px[qi];
                  hy.seen = 1; if (top < 40) { hy.cut = true; hy.x0 = Math.min(hy.x0, t); root.classList.add('rmh-cut'); } } } } catch (e) { hy.x0 = Math.min(hy.x0, t); }
              hy.cv.style.opacity = (1 - hx).toFixed(3); if (rm.cv) rm.cv.style.opacity = (hx / (1 - HY_CA * (1 - hx))).toFixed(3); }
          } else if (hy) { hy.cv.style.opacity = '0'; }
        }
        if (rm.cv && !force && t > RM.d0 && t < RM.d0 + RM.dT) {
          if (rm.last) { rm.sum += now - rm.last; if (++rm.n === 12) { if (rm.sum / 12 > 50) { if (++rm.slow === 2) { rmSkip(now); t = now - rm.t0; } } else rm.slow = 0; rm.n = 0; rm.sum = 0; } }
        }
        rm.last = now;
        var e = frontAt(t), hv = ss((t - rm.h0) / RM.hT);
        var gU = 1.1 * sine((t - R1T.J0) / (R1T.J1 - R1T.J0));
        var bS = (rm.G0 || R1T.G0) - 100, bl = cl((t - bS) / 1600);
        if (rm.cv && !(hy && hy.on && hx <= 0)) { var gl = rm.gl;
          gl.uniform1f(rm.p, rm.hyOn ? 1 : e); gl.uniform1f(rm.f, rm.hyOn ? 1 : frontAt(t - R1T.FL)); gl.uniform1f(rm.j, rm.hyOn ? 1.1 : gU); gl.uniform1f(rm.e, rm.hyOn ? 1 - ss((t - HY_E0) / (HY_E1 - HY_E0)) : 0); gl.uniform1f(rm.g, bl); gl.uniform1f(rm.b, 0); gl.uniform1f(rm.z, rm.hyOn ? HY_KD0 : .5); if (rm.hyOn) gl.uniform1f(rm.p, 2);
          gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        var tipEnd = rm.end;
        if (rm.tx && rm.tp) {
          var tx = rm.tx, F = e, tq = rm.tp, gw0 = tq.w * .2;
          tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, rm.tc.width, rm.tc.height);
          tx.globalCompositeOperation = 'lighter';
          var dot = function (fx, fy, al, sz) { if (al <= .002) return; tx.globalAlpha = Math.min(1, al); tx.drawImage(tq.glow, tq.m + fx * tq.w - sz / 2, tq.m + fy * tq.h - sz / 2, sz, sz); };
          if (tq.heads && F > 0 && F < 1) {
            var fv = F * 255, v0 = Math.floor(fv), hOn = ss((t - R1T.L0) / 300) * (1 - ss((F - .97) / .03));
            for (var hv2 = v0; hv2 > v0 - 2 && hv2 >= 0; hv2--) { var hw = (1 - (fv - hv2) / 2) * hOn, hl = tq.heads[hv2];
              for (var hi2 = 0; hi2 < hl.length; hi2++) dot(hl[hi2][0], hl[hi2][1], hw * .95, gw0 * .9); }
          }
          for (var ei = 0; ei < tq.ends.length; ei++) { var en = tq.ends[ei], ain = ss((F - en[0] + .01) / .04);
            if (ain <= 0) continue;
            var u = ss((t - R1T.A0 - en[4]) / (R1T.A1 - R1T.A0));
            dot(en[1], en[2], ain * (.88 + .12 * Math.sin(t / 1100 + en[3])) * (1 - u), gw0); }
          tx.setTransform(1, 0, 0, 1, 0, 0);
          tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
          if (t >= tipEnd) rmDropTips();
        }
        if (hy && !hy.on) { pt.style.translate = ''; pt.style.opacity = '1'; pt.style.transform = 'scale(' + (.095 - .025 * Math.cos(Math.PI * now / 2200)).toFixed(3) + ')'; }
        else if (hy && hy.on) { if (!hy.on0) hy.on0 = now; pt.style.opacity = (1 - ss((now - hy.on0) / 240)).toFixed(3); }
        else {
          if (t < R1T.S0) { pt.style.translate = ''; pt.style.opacity = (ss(t / 120) * (1 - ss((t - R1T.L0 - 150) / 450))).toFixed(3);
            pt.style.transform = 'scale(' + (.2 + .45 * (1 - ss(t / 300))).toFixed(3) + ')'; }
          else { var sb = (t - R1T.S0) / (R1T.S1 - R1T.S0); pt.style.translate = '0 0'; pt.style.opacity = (.85 * ss(sb / .25) * (1 - ss((sb - .3) / .7))).toFixed(3); pt.style.transform = 'scale(' + (.15 + .05 * sb).toFixed(3) + ')'; }
        }
        var gO = ss(bl / .4), gS = .2 + .8 * (1 - (1 - bl) * (1 - bl));
        if (rm.gw !== bl) { rm.gw = bl; gate.style.opacity = gO.toFixed(3); gate.style.transform = bl < 1 ? 'scale(' + gS.toFixed(3) + ')' : ''; wrap.style.setProperty('--rm-g', gO.toFixed(3)); wrap.style.setProperty('--rm-gs', gS.toFixed(3)); }
        /* the hand-over: the real picture comes up under the canvas (the same pixels; only its glow arrives), then the canvas goes */
        mistEl.style.setProperty('--bc-fm', (1 - hv).toFixed(3));
        if (hv >= 1 && rm.cv) { var cf = 1 - ss((t - rm.h0 - RM.hT) / RM.cvOut); rm.cv.style.opacity = cf.toFixed(3); if (cf <= 0) rmDropGl(); }
        /* the one wave: words, sky, header, nearest first */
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
        if (rm.tx && t < tipEnd) { raf = window.requestAnimationFrame(frameMap); return; }
        rm.allDone = true;
        if (rm.headDone) finish();
      } catch (x) { finish(true); }
    };
    var dec8 = (function () {
    var mapImg = null;
    var TIP_FADE = 600;
    if (!weak && mistEl && wrap && pt && gate && root.classList.contains('bc-op')) { if (window.__rmDec8) mapImg = window.__rmDec8; else { mapImg = new Image(); mapImg.src = 'assets/images/sigil-flow-dec8.webp'; } }
    var TIP_AT = .045;
    var ANTLER_TIPS = [[.3367, .0096], [.1307, .0386], [.0267, .1722], [.0398, .3715], [.1595, .2116], [.4068, .1689], [.408, .2815], [.2239, .2969],
                       [.6652, .0096], [.8693, .0386], [.9716, .1711], [.9625, .3675], [.8409, .2108], [.5943, .1689], [.5943, .2815], [.7761, .2991]];
    var TIP_HEART = 1.8, TIP_HAZE = 1.4;
    if (mapImg) root.classList.add('r1');
    var RM = { d0: 475, dT: 3800, g0: 3250, gT: 850, w0: 3500, wT: 2600, wP: 1.25, wK: 1.9, litAt: 3400, litT: 1100, h0: 4000, hT: 950, cvOut: 475, fail: 10000 };
    var F_K = 1.46, drawE = function (x) { return .6 * x + .4 * sine(x); }, gemE = function (u) { u = cl(u); return 1 - Math.pow(1 - u, 1.5); };
    var gemAt = function (fx, fy, asp) { var gx = fx - .5, gy = (fy - .5364) * asp; return cl((Math.sqrt(gx * gx + gy * gy) - .05) / .55) * .8; };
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
      /* d = the deer, m = the map (when each part appears), p = how far the drawing has come, b = the breath's lift. */
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D d,m;uniform float p,b,g;varying vec2 v;float fr(vec2 u){return texture2D(m,clamp(u,0.,1.)).r;}void main(){vec4 c=texture2D(d,v);float t=fr(v);float lum=dot(c.rgb,vec3(.3,.55,.15))/max(c.a,.01);float ln=smoothstep(.3,.5,lum);vec3 un=c.rgb/max(c.a,.01);float hi=max(un.r,max(un.g,un.b));float lo=min(un.r,min(un.g,un.b));float wl=smoothstep(.62,.8,hi)*smoothstep(.55,.75,lo/max(hi,.01))*smoothstep(.55,.85,c.a);float tt=t+(1.-ln)*.1;float s=smoothstep(tt,tt+.06,p);float gm=smoothstep(.3,.7,texture2D(m,v).b);float dB=length((v-vec2(.5,.4636))*vec2(1.,' + (h / w).toFixed(4) + '));float gt=clamp((dB-.05)/.55,0.,1.)*.8;float sg=smoothstep(gt,gt+.12,g);float gk=sg*(1.-smoothstep(.02,.16,g-gt));s=mix(s,sg,gm);float ag=p-t;float tip=wl*s*(1.-smoothstep(0.,.07,ag));float cool=1.-smoothstep(.04,.32,ag);vec3 q=mix(c.rgb,vec3(.86,.94,1.)*c.a,wl*cool*.7);float tg=.45+1.75*smoothstep(.15,1.,t);vec4 o=vec4(q*(1.+1.6*tg*tip+b+1.5*gk*gm)+vec3(.9,.95,1.)*c.a*gk*gm*.35+vec3(.55,.75,1.)*c.a*tip*.6*tg,c.a)*s;o=min(o,1.);o.a=max(o.a,max(o.r,max(o.g,o.b)));gl_FragColor=o;}'));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('rm link'); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      /* the deer at the size it is shown, resampled by the browser itself, so the hand-over to the picture is pixel for pixel */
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
      var dR = deer.getBoundingClientRect(), mR = mistEl.getBoundingClientRect();
      cv.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop).toFixed(2) + 'px;width:' + dR.width.toFixed(2) + 'px;height:' + dR.height.toFixed(2) + 'px';
      mistEl.appendChild(cv);
      var tc = null, tm = Math.ceil(dR.width * .1); tc = document.createElement('canvas'); tc.width = Math.round((dR.width + 2 * tm) * dpr); tc.height = Math.round((dR.height + 2 * tm) * dpr); tc.className = 'rm-cv'; tc.setAttribute('aria-hidden', 'true');
        tc.style.cssText = 'left:' + (dR.left - mR.left - mistEl.clientLeft - tm).toFixed(2) + 'px;top:' + (dR.top - mR.top - mistEl.clientTop - tm).toFixed(2) + 'px;width:' + (dR.width + 2 * tm).toFixed(2) + 'px;height:' + (dR.height + 2 * tm).toFixed(2) + 'px'; mistEl.appendChild(tc);
      var tp = null;
      if (tc) try {
        var mw = mapImg.naturalWidth, mh = mapImg.naturalHeight, kc = document.createElement('canvas'); kc.width = mw; kc.height = mh;
        var kx = kc.getContext('2d', { willReadFrequently: true }); kx.drawImage(mapImg, 0, 0); var md = kx.getImageData(0, 0, mw, mh).data;
        kx.clearRect(0, 0, mw, mh); kx.drawImage(deer, 0, 0, mw, mh); var dd = kx.getImageData(0, 0, mw, mh).data;
        var RS = Math.max(3, Math.round(.009 * mw)), L1 = .045 * mw, L2 = .085 * mw, LM = L2 * 1.35, BX = Math.ceil(LM) + 5, NB = 2 * BX + 1;
        var hc = ((getComputedStyle(root).getPropertyValue('--glow-blue') || '').trim() || '96,164,255').split(',').map(Number); if (hc.length < 3 || hc.some(isNaN)) hc = [96, 164, 255];
        var inkAt = function (x, y) { if (x < 0 || y < 0 || x >= mw || y >= mh) return false; var i = (y * mw + x) * 4; return dd[i + 3] >= 110 && md[i + 2] <= 127; };
        var blur = function (src, taps) { var r = (taps - 1) / 2, t2 = new Float32Array(NB * NB), o = new Float32Array(NB * NB), x, y, k, sm0;
          for (y = 0; y < NB; y++) for (x = 0; x < NB; x++) { sm0 = 0; for (k = -r; k <= r; k++) { var xx = x + k; if (xx >= 0 && xx < NB) sm0 += src[y * NB + xx]; } t2[y * NB + x] = sm0 / taps; }
          for (y = 0; y < NB; y++) for (x = 0; x < NB; x++) { sm0 = 0; for (k = -r; k <= r; k++) { var yy = y + k; if (yy >= 0 && yy < NB) sm0 += t2[yy * NB + x]; } o[y * NB + x] = sm0 / taps; }
          return o; };
        var ends = ANTLER_TIPS.map(function (tpt) {
          var tx0 = Math.floor(tpt[0] * mw), ty0 = Math.floor(tpt[1] * mh), bestR = -1, sx = tx0, sy = ty0, ex, ey;
          for (ey = -RS; ey <= RS; ey++) for (ex = -RS; ex <= RS; ex++) { if (ex * ex + ey * ey > RS * RS || !inkAt(tx0 + ex, ty0 + ey)) continue;
            var rv = md[((ty0 + ey) * mw + tx0 + ex) * 4]; if (rv > bestR) { bestR = rv; sx = tx0 + ex; sy = ty0 + ey; } }
          if (bestR < 0) bestR = md[(Math.min(mh - 1, ty0) * mw + Math.min(mw - 1, tx0)) * 4];
          var D = new Float64Array(NB * NB).fill(1e9), hk = [0], hv = [BX * NB + BX], ox = sx - BX, oy = sy - BX; D[BX * NB + BX] = 0;
          while (hk.length) { var d0 = hk[0], v0 = hv[0], lk = hk.pop(), lv = hv.pop(), n = hk.length;
            if (n) { var i0 = 0; for (;;) { var c = 2 * i0 + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (lk <= hk[c]) break; hk[i0] = hk[c]; hv[i0] = hv[c]; i0 = c; } hk[i0] = lk; hv[i0] = lv; }
            if (d0 > D[v0]) continue; var bx = v0 % NB, by = (v0 / NB) | 0;
            for (ey = -1; ey <= 1; ey++) for (ex = -1; ex <= 1; ex++) { if (!ex && !ey) continue; var qx = bx + ex, qy = by + ey; if (qx < 0 || qy < 0 || qx >= NB || qy >= NB || !inkAt(ox + qx, oy + qy) || md[((oy + qy) * mw + ox + qx) * 4] > bestR + 1) continue;
              var nd = d0 + (ex && ey ? 1.4142 : 1), qi = qy * NB + qx; if (nd > LM || nd >= D[qi]) continue; D[qi] = nd;
              var j0 = hk.length; hk.push(nd); hv.push(qi); while (j0) { var pj = (j0 - 1) >> 1; if (hk[pj] <= nd) break; hk[j0] = hk[pj]; hv[j0] = hv[pj]; j0 = pj; } hk[j0] = nd; hv[j0] = qi; } }
          /* which way the antler runs back from its end: toward the ink a little way down it */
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
      return { tp: tp, tc: tc, tx: tc && tc.getContext('2d'), cv: cv, gl: gl, p: gl.getUniformLocation(pr, 'p'), b: gl.getUniformLocation(pr, 'b'), g: gl.getUniformLocation(pr, 'g') };
    };
    var rmDropGl = function () {
      if (!rm || !rm.cv) return;
      try { var x = rm.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      if (rm.cv.parentNode) rm.cv.parentNode.removeChild(rm.cv); rm.cv = null;
    };
    var rmDropTips = function () { if (!rm || !rm.tc) return; if (rm.tc.parentNode) rm.tc.parentNode.removeChild(rm.tc); rm.tc = null; rm.tx = null; };
    var rmDrop = function () { rmDropGl(); rmDropTips(); };
    var rmSkip = function (now) { rmDrop(); rm.t0 = Math.min(rm.t0, now - RM.w0); rm.h0 = now - rm.t0; };
    var frameMap = function (now) {
      if (done || heroDone) return;
      try {
        var t = now - rm.t0;
        if (rm.cv && !force && t > RM.d0 && t < RM.d0 + RM.dT) {
          if (rm.last) { rm.sum += now - rm.last; if (++rm.n === 12) { if (rm.sum / 12 > 50) { if (++rm.slow === 2) { rmSkip(now); t = now - rm.t0; } } else rm.slow = 0; rm.n = 0; rm.sum = 0; } }
        }
        rm.last = now;
        var x = cl((t - RM.d0) / RM.dT), e = .6 * x + .4 * sine(x), lit = ss((t - RM.litAt) / RM.litT), hv = ss((t - rm.h0) / RM.hT);
        var gU = 1.04 * gemE((t - rm.g0) / rm.gT);
        if (rm.cv) { var gl = rm.gl; gl.uniform1f(rm.p, e * F_K); gl.uniform1f(rm.b, .25 * ss((t - (RM.h0 - 300)) / 700) * (1 - hv)); if (rm.g) gl.uniform1f(rm.g, gU); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        var tipEnd = rm.g0 + rm.gT + 60;
        if (rm.tx && rm.tp) {
          var tx = rm.tx, F = e * F_K, nb = rm.tp.nb, k0 = rm.tp.k;
          tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, rm.tc.width, rm.tc.height);
          tx.globalCompositeOperation = 'lighter';
          for (var ei = 0; ei < rm.tp.ends.length; ei++) { var en = rm.tp.ends[ei], dd2 = F - en[0] - TIP_AT, ain = ss(dd2 / .046), tf = 1 - ss((gU - en[5] - .02) / .33); if (ain <= 0 || tf <= 0) continue;
            if (en[7] == null) en[7] = t; var ld = t - en[7]; if (ld >= TIP_FADE) continue; var lf = Math.sin(Math.PI * ld / TIP_FADE);
            /* it flares as its end completes (brightest on the highest tips), then stays a clear white light */
            var pk = Math.exp(-(dd2 - .03) * (dd2 - .03) / .0011), hiT = .55 + .45 * ss((en[0] - .55) / .4), set = ss(dd2 / .12);
            var tk = .5 + .5 * Math.sin(t / 700 + en[3]), ea = lf * tf * Math.max(hiT * (.45 + .75 * pk), set * (1.45 + .2 * tk));
            var cx2 = rm.tp.m + en[1] * rm.tp.w, cy2 = rm.tp.m + en[2] * rm.tp.h, kk = k0 * (.92 + .1 * pk * hiT + .06 * set + .03 * tk * set), hf = nb * kk / 2;
            tx.globalAlpha = Math.min(1, ea); tx.drawImage(en[6], cx2 - hf, cy2 - hf, nb * kk, nb * kk);
            if (ea > 1) { tx.globalAlpha = Math.min(1, (ea - 1) * .7); tx.drawImage(en[6], cx2 - hf, cy2 - hf, nb * kk, nb * kk); } }
          tx.setTransform(1, 0, 0, 1, 0, 0);
          tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
          if (t >= tipEnd) rmDropTips();
        }
        pt.style.opacity = (ss(t / (RM.d0 + .04 * RM.dT)) * (1 - ss((x - .1) / .18))).toFixed(3);
        pt.style.transform = 'scale(' + (.2 + .03 * sine(t / 900) + .28 * (1 - ss(t / 700))).toFixed(3) + ')';
        gate.style.opacity = lit.toFixed(3); wrap.style.setProperty('--rm-g', lit.toFixed(3));
        /* the hand-over: the real picture comes up under the canvas (the same pixels; only its glow arrives), then the canvas goes */
        mistEl.style.setProperty('--bc-fm', (1 - hv).toFixed(3));
        if (hv >= 1 && rm.cv) { var cf = 1 - ss((t - rm.h0 - RM.hT) / RM.cvOut); rm.cv.style.opacity = cf.toFixed(3); if (cf <= 0) rmDropGl(); }
        /* the one wave: words, sky, header, nearest first */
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
        if (rm.tx && t < tipEnd) { raf = window.requestAnimationFrame(frameMap); return; }
        rm.allDone = true;
        if (rm.headDone) finish();
      } catch (x) { finish(true); }
    };
    if (!HY && mapImg) window.__rmMap = mapImg;
    var setup = function (r, now) {
      r.d8 = true; r.t0 = now; r.h0 = RM.h0; r.n = 0; r.sum = 0; r.slow = 0;
      var fTop = .78, xa = 0, xb = 1; if (r.tp) { fTop = 0; r.tp.ends.forEach(function (q) { fTop = Math.max(fTop, q[0]); }); }
      for (var bi = 0; bi < 22; bi++) { var xm = (xa + xb) / 2; if (F_K * drawE(xm) < fTop + .02) xa = xm; else xb = xm; }
      r.g0 = r.g ? Math.min(RM.g0, RM.d0 + xa * RM.dT) : RM.g0; r.gT = Math.max(RM.gT, RM.h0 + 100 - r.g0);
    };
    var swap = function (now) {
      var r = null; try { r = rmMake(); } catch (x) { r = null; }
      if (!r) return false;
      rmDropGl(); rmDropTips();
      r.R1 = rm.R1; r.headR = rm.headR; r.headDone = rm.headDone; rm = r; setup(r, now);
      pt.style.translate = ''; gate.style.transform = ''; wrap.style.removeProperty('--rm-gs');
      raf = window.requestAnimationFrame(frameMap); return true;
    };
    return { make: rmMake, setup: setup, swap: swap, frame: frameMap };
    }());
    /* the edge: slow lobes and finer billows, each drifting its own way (radius stays within 1 +/-.19) */
    var LOBES = [[3, .07], [5, .05], [7, .034], [11, .02], [17, .012]].map(function (l) {
      return { n: l[0], a: l[1], p: Math.random() * 6.2832, w: (Math.random() - .5) * .0016 };
    });
    var shape = function (th, t) { var s = 1; for (var i = 0; i < LOBES.length; i++) { var l = LOBES[i]; s += l.a * Math.sin(l.n * th + l.p + l.w * t); } return s; };
    var NL = 10, EDGE = .8;
    var lobeTurn = Math.random() * 6.2832;
    /* the soft reveal for one element: a core at the brow and ten lobes, each reaching the edge on its own axis */
    var revealMask = function (h, R, t) {
      var parts = [], core = R * .46;
      parts.push('radial-gradient(circle ' + f1(Math.max(1, core)) + ' at ' + f1(h.x) + ' ' + f1(h.y) + ', #000 0%, #000 55%, transparent 100%)');
      for (var j = 0; j < NL; j++) {
        var th = lobeTurn + j / NL * 6.2832 + .00004 * t * (j % 2 ? 1 : -1), E = R * shape(th, t), c = E * .5, r = Math.max(1, E * .5);
        parts.push('radial-gradient(circle ' + f1(r) + ' at ' + f1(h.x + Math.cos(th) * c) + ' ' + f1(h.y + Math.sin(th) * c) + ', #000 0%, rgba(0,0,0,.85) 45%, rgba(0,0,0,.35) 75%, transparent 100%)');
      }
      return parts.join(', ');
    };
    /* the header: the plain gold line from its centre to both ends, then its words */
    var LINE_AT = 0, WORDS_AT = 240;
    var headerIn = function (fast) {
      if (headOn) return; headOn = true;
      if (fast) {
        root.classList.add('hw-fast', 'hw-line');
        items.forEach(function (el) { el.style.transitionDelay = ''; el.classList.add('hw-in'); });
        return;
      }
      later(function () { root.classList.add('hw-line'); }, LINE_AT);
      /* the words together, at the title's pace; a breath of order from the centre outward (at most.18 s) */
      var mid = window.innerWidth / 2;
      items.forEach(function (el) {
        var r = el.getBoundingClientRect(), off = r.width ? Math.min(1, Math.abs(r.left + r.width / 2 - mid) / Math.max(1, mid)) : 0;
        el.style.transitionDelay = Math.round(off * 180) + 'ms';
      });
      later(function () { items.forEach(function (el) { el.classList.add('hw-in'); }); }, WORDS_AT);
      later(function () { if (rm && !rm.allDone) { rm.headDone = true; return; } finish(); }, WORDS_AT + 900);
    };
    var cleanup = function () {
      if (root.classList.contains('bc') && root.classList.contains('bc-op') && !root.classList.contains('bc-opened')) { window.setTimeout(cleanup, 200); return; }
      hero.forEach(function (h) { setMask(h.el, ''); });
      if (mistEl) mistEl.style.removeProperty('--bc-fm');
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
      /* the opening's own point of light goes for good, and the glow follows the deer again (site.css, bc-put) */
      root.classList.add('bc-put');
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
      window.setTimeout(function () { whenQuiet(cleanup); }, 1320);
    };
    var go = function () {
      if (started || done) return; started = true;
      if (window.scrollY > 2) return finish(true);
      try {
        var d = deer.getBoundingClientRect(), cx = d.left + d.width / 2, cy = d.top + d.height * .5364;
        if (!d.width) { cx = window.innerWidth / 2; cy = window.innerHeight * .55; }
        var dDeer = Math.max(40, Math.hypot(Math.max(cx - d.left, d.right - cx), Math.max(cy - d.top, d.bottom - cy)) * .82);
        var li = inner.getBoundingClientRect(), wide = Math.max(0, (window.innerWidth - li.width) / 2);
        var lineL = li.left - wide, lineR = li.right + wide, lineY = li.bottom - .5;
        var far = Math.max(Math.hypot(cx - lineL, cy - lineY), Math.hypot(lineR - cx, cy - lineY));
        var R1 = far / (EDGE * .8) + 30, T = Math.max(2800, Math.min(3800, 1900 + far * 2.4));
        /* how far the edge must reach to have shown the title, and all of the hero */
        var corner = function (r) { return Math.max(Math.hypot(r.left - cx, r.top - cy), Math.hypot(r.right - cx, r.top - cy), Math.hypot(r.left - cx, r.bottom - cy), Math.hypot(r.right - cx, r.bottom - cy)); };
        var tR = title ? corner(title.getBoundingClientRect()) : 0, allR = tR;
        heroEls.forEach(function (el) { allR = Math.max(allR, corner(el.getBoundingClientRect())); });
        if (root.classList.contains('bc-op') && !root.classList.contains('bc-whole')) {
          /* phones: a clip already refused or broken before the start gets the 8 Dec opening, as a late refusal does (dec8.swap) */
          if ((!vid || vid.error || vid.__no) && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches) HY = false;
          try { rm = HY ? rmMake() : dec8.make(); } catch (x) { rm = null; }
 if (!rm) root.classList.remove('r1');
          if (rm) {
            var vw = window.innerWidth, vh = window.innerHeight;
            var reach = Math.max(Math.hypot(cx, cy), Math.hypot(vw - cx, cy), Math.hypot(cx, vh - cy), Math.hypot(vw - cx, vh - cy));
            rm.R1 = reach * RM.wK; rm.headR = Math.max(0, cy - lineY) * .95; if (headEarly) rm.headDone = true; rm.t0 = performance.now(); rm.h0 = RM.h0; rm.n = 0; rm.sum = 0; rm.slow = 0;
            var fTop = .78, xa = 0, xb = 1; if (rm.tp) { fTop = 0; rm.tp.ends.forEach(function (q) { fTop = Math.max(fTop, q[0]); }); }
            for (var bi = 0; bi < 22; bi++) { var xm = (xa + xb) / 2; if (F_K * drawE(xm) < fTop + (R1 ? TIP_AT + .06 : .02)) xa = xm; else xb = xm; }
            if (!HY) dec8.setup(rm, rm.t0);
            else if (R1) {
              rm.h0 = R1T.G1 - 150; rm.end = rm.h0 + RM.hT + RM.cvOut + 60;
              if (rm.tp) rm.tp.ends.forEach(function (q) { q[4] = (.4 - q[2]) * 300; });
              if (rm.hy) { rm.hy.ask = rm.t0; try { vid.__go = true; vid.currentTime = 0; var pl = vid.play(); if (pl && pl.catch) pl.catch(function () { if (rm && rm.hy) rm.hy.fail = true; }); } catch (e) { rm.hy.fail = true; } }
            } else { rm.g0 = rm.g ? Math.min(RM.g0, RM.d0 + xa * RM.dT) : RM.g0; rm.gT = Math.max(RM.gT, RM.h0 + 100 - rm.g0); }
            setMask(mistEl, 'none');
          }
          hero = (rm ? heroEls.filter(function (el) { return el !== mistEl; }) : heroEls).map(function (el) { var r = el.getBoundingClientRect(); return { el: el, x: cx - r.left, y: cy - r.top }; });
          hero.forEach(function (h) { setMask(h.el, 'radial-gradient(circle 1px at ' + f1(h.x) + ' ' + f1(h.y) + ', transparent 0%, transparent 100%)'); });
        }
        if (mistEl) mistEl.style.setProperty('--bc-fm', '1');
        skySet(cx, cy); if (weak) skyEnd();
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
            skyDraw(R * 1.15);
            /* the deer emerges: a soft blurred mist, clearing slowly and evenly (about 2.4 s), fully clear only once all of it is in */
            var whole = Math.min(1, Math.max(0, seen * 1.01 / (dDeer * 1.05))), tc = Math.min(1, Math.max(0, (t - 200) / 2400));
            clear = Math.min(tc * tc * (3 - 2 * tc), whole);
            if (mistEl) mistEl.style.setProperty('--bc-fm', (1 - clear).toFixed(3));
            /* the deer is clear and the title is in: the header's turn */
            if (!headOn && clear > .4) headerIn(false);
            if (seen >= allR * 1.05 && clear >= 1) { heroEnd(); if (headEarly) finish(); return; }
            if (k < 1) raf = window.requestAnimationFrame(frame); else { heroEnd(); if (headEarly) finish(); }
          } catch (e) { finish(true); }
        };
        raf = window.requestAnimationFrame(frame);
      } catch (e) { finish(true); }
    };
    /* from the very beginning: the moment the opening starts (html.bc-open), or at once without it */
    var begin = function () { if (root.classList.contains('bc-open') || !root.classList.contains('bc')) { go(); return true; } return false; };
    if (!begin()) {
      var mo = new MutationObserver(function () { if (begin()) mo.disconnect(); });
      mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    }
    var now = function () { if (!done) finish(true); };
    /* zoomed or turned during the opening: its shapes were cut for the old size, so the page is shown whole, as when scrolling */
    var openW = window.innerWidth;
    window.addEventListener('resize', function () { if (started && (pinched() || window.innerWidth !== openW)) now(); });
    var headNow = function () { if (done || headOn) return; headEarly = true; headerIn(true); if (rm) { rm.headDone = true; if (rm.allDone) finish(); } else if (heroDone) finish(); };
    window.addEventListener('scroll', function () { if (window.scrollY > 2) now(); }, { passive: true });
    head.addEventListener('pointerdown', headNow); head.addEventListener('focusin', headNow);
    if (!failT) failT = window.setTimeout(now, 9000);
  }());
  window.__siteJs = true;
}());

/* ---- The small moments: changing page, the phone menu, long jumps, coming back ---- */
(function(){
var D=document,root=D.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{},key='y:'+location.pathname;
/* Coming back, or refreshing: exactly where they were. (Home starts again on a refresh, as it always has.) */
var home=/(^|\/)(index\.html)?$/.test(location.pathname),touched=false,want=-1;
try{if(nav.type==='back_forward'||(nav.type==='reload'&&!home))want=+(sessionStorage.getItem(key)||-1)}catch(e){}
var put=function(){if(want>0&&!touched&&Math.abs(scrollY-want)>1)window.scrollTo({top:want,behavior:'instant'})};
['wheel','touchstart','keydown','pointerdown'].forEach(function(n){addEventListener(n,function(){touched=true},{passive:true,once:true,capture:true})});
if(want>0){put();addEventListener('scroll',put,{passive:true});addEventListener('load',function(){put();setTimeout(function(){put();want=-1;removeEventListener('scroll',put)},700)})}
addEventListener('pagehide',function(){try{sessionStorage.setItem(key,String(Math.round(scrollY)))}catch(e){}});
/* The page someone chose lights up the moment they choose it, and the menu waits for the new page */
var going=0,stop=function(){clearTimeout(going);root.classList.remove('nav-going');D.querySelectorAll('.is-going').forEach(function(a){a.classList.remove('is-going')})};
D.addEventListener('click',function(e){
 var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank'||a.hasAttribute('data-contact-open'))return;
 var u=new URL(a.href,location.href);if(u.origin!==location.origin)return;
 if(u.pathname.replace(/index\.html$/,'')!==location.pathname.replace(/index\.html$/,'')){if(!a.closest('.nav, .nav-mobile, .contact-sheet'))return;stop();a.classList.add('is-going');if(a.closest('.contact-sheet'))e.stopPropagation();going=setTimeout(stop,6000);if(a.closest('.nav-mobile')){root.classList.add('nav-going');
  /* Safari stops drawing the moment a page starts loading: give the lit row two frames to appear first */
  e.preventDefault();var gone=0,leave=function(){if(!gone){gone=1;location.href=a.href}};requestAnimationFrame(function(){requestAnimationFrame(leave)});setTimeout(leave,80)}return}
 /* A long jump inside a page: the words step out, the place changes, the words come back. Nothing races past */
 if(calm||!u.hash||!a.closest('.subnav'))return;var t=D.getElementById(u.hash.slice(1));if(!t||Math.abs(t.getBoundingClientRect().top)<innerHeight*1.6)return;
 e.preventDefault();e.stopPropagation();root.classList.add('m-cut');
 setTimeout(function(){t.scrollIntoView({behavior:'instant'});if(location.hash!==u.hash)history.pushState(null,'',u.hash);requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.remove('m-cut')})})},200)
},true);
addEventListener('pageshow',function(e){if(e.persisted)stop()});
/* Opening or closing an answer: the question stays exactly under the finger while the page around it changes */
var at=function(e){var y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y-scrollY},hold=0,off=function(){hold=0};
['wheel','touchmove','keydown'].forEach(function(n){addEventListener(n,off,{passive:true})});
D.addEventListener('click',function(e){var s=e.target.closest&&e.target.closest('details.accordion > summary');if(!s)return;var y=at(s),t=performance.now(),me=hold=t;
 (function f(){if(hold!==me||performance.now()-t>900)return;var d=at(s)-y;if(Math.abs(d)>1)window.scrollBy({top:d,behavior:'instant'});requestAnimationFrame(f)})()},true);
})();

/* Two parts standing side by side end on the same line: the shorter one's questions take up the difference (never while an answer is open) */
(function(){
var D=document,G=D.querySelectorAll('.pair');if(!G.length)return;var wide=matchMedia('(min-width: 860px)'),w=0;
function level(){Array.prototype.forEach.call(G,function(p){
 var g=Array.prototype.filter.call(p.querySelectorAll('.accordion-group'),function(e){return e.closest('.pair')===p});
 g.forEach(function(e){e.style.removeProperty('--lev')});if(!wide.matches||g.length<2)return;
 var end=g.map(function(e){var y=e.getBoundingClientRect().top;Array.prototype.forEach.call(e.querySelectorAll('summary'),function(s){y+=s.getBoundingClientRect().height+1});return y}),m=Math.max.apply(null,end);
 g.forEach(function(e,i){var d=m-end[i],n=e.querySelectorAll('summary').length;if(n&&d>1&&d<140)e.style.setProperty('--lev',(d/n).toFixed(2)+'px')})})}
level();addEventListener('load',level);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(level);
if('ResizeObserver' in window){var ro=new ResizeObserver(level);Array.prototype.forEach.call(D.querySelectorAll('.pair :is(p,h2,h3,figure,svg,img)'),function(e){if(!e.closest('details')&&!e.parentNode.closest('figure,svg'))ro.observe(e)})} /* whenever the words themselves change height: a font arriving, larger text */
addEventListener('resize',function(){if(innerWidth!==w){w=innerWidth;level()}},{passive:true});
})();

/* The header's one light. On a computer it sets off for the chosen page at once (the page change carries it on); on a phone it is as wide as each word. */
(function(){
var D=document,nav=D.querySelector('.site-head .nav'),m=D.getElementById('nav-mobile'),tog=D.getElementById('nav-toggle'),root=D.documentElement;if(!nav)return;
var lit=nav.querySelector('.nav__lit'),calm=matchMedia('(prefers-reduced-motion: reduce)');
function home(){if(lit){lit.classList.remove('is-off');lit.style.transform=''}}
nav.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a.nav__link');if(!a||!lit||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||calm.matches||a.contains(lit))return;
 var f=lit.parentNode.getBoundingClientRect(),t=a.getBoundingClientRect();lit.classList.add('is-off');lit.style.transform='translateX('+(t.left+t.width/2-f.left-f.width/2).toFixed(1)+'px) scaleX('+((t.width+52)/(f.width+52)).toFixed(3)+')';setTimeout(home,6000)});
addEventListener('pageshow',function(e){if(e.persisted)home()});
if(!m||!tog)return;
function words(){Array.prototype.forEach.call(m.querySelectorAll('a:not(.btn)'),function(a){var r=D.createRange();r.selectNodeContents(a.firstChild);a.style.setProperty('--w',Math.round(r.getBoundingClientRect().width)+'px')})}
tog.addEventListener('click',words,true);addEventListener('resize',function(){if(m.classList.contains('is-open'))words()},{passive:true});
/* closing on Home: the small deer hands back to the big one */
var t=0;new MutationObserver(function(){if(!m.classList.contains('is-open')&&!root.classList.contains('nav-shut')&&!root.classList.contains('nav-going')){root.classList.add('nav-shut');clearTimeout(t);t=setTimeout(function(){root.classList.remove('nav-shut')},460)}}).observe(m,{attributes:true,attributeFilter:['class']});
})();
