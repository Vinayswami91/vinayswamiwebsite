/* The night behind the sigil. Nothing here, nor the film or the sound, is fetched until someone touches the deer.
   On the way back it is the real deer from the picture until almost at the sigil: a sharp close-up of the same film, at the same moment, takes over as it comes near.
   Only then does its own head draw itself into the sigil, slowly, from the forehead sun outwards: points of light rise off its painted lines, each travels to its twin line on the sigil, and the line is there when it lands.
   The way in is the same road reversed; the night then appears out of the deer's own light: its body, the rock, the path running ahead, the fire, the hills, the stars one by one, the moon last. Only then the music. */
(function () {
  'use strict';
  var k = window.__deerNight; if (!k || k.open) return;
  var root = document.documentElement, sig = k.sig, DIR = 'assets/deer/', V = '?v=14';
  /* two pictures of the same night: a tall one for phones, a wide one for wide screens; only the one that is needed is ever fetched. In each, the deer's forehead sun sits at sun, the sigil laid on its head is head wide, and k is how big the deer is next to the tall one (the close-up of the deer belongs to the tall one's places) */
  var TALL = { W: 1080, H: 1920, sun: [835.7, 1155.7], head: 146.6, k: 1, fine: [1, 0, 0, 1, 640, 985], film: 'deer-night', dawn: 'deer-arrive.webp', level: ['hvc1.1.6.L120.90', 'av01.0.08M.10'] },
    WIDE = { W: 2560, H: 1440, sun: [1694.8, 766.5], head: 167.5, k: 1.1427, fine: [1.14299, .00326, -.003, 1.14231, 1471.271, 571.244], film: 'deer-wide', dawn: 'deer-wide-arrive.webp', level: ['hvc1.1.6.L150.90', 'av01.0.12M.10'], wide: true };
  var SC = null, W, H, SUN, HEAD, FACE = [.5, .5385];
  /* darshan: at one place on the road the whole deer, antlers to hoofs, stands alone in the dark, before the land has come (or once it has gone). There time slows, softly, to a sixth, and opens again. [where on the road, how far it reaches to each side, how much slower] */
  var DAR = [.556, .046, 2.5], REST = 1 + DAR[1] * DAR[2];
  /* at(u): the share of the journey's time gone at that place on the road; way(t): the place on the road at that share of the time */
  var at_ = function (u) { var q = Math.max(-1, Math.min(1, (u - DAR[0]) / DAR[1])); return (u + DAR[2] * DAR[1] * (q + 1 + Math.sin(Math.PI * q) / Math.PI) / 2) / REST; };
  var way_ = function (t) { if (t <= 0) return 0; if (t >= 1) return 1; var a = 0, b = 1; for (var i = 0; i < 26; i++) { var m = (a + b) / 2; if (at_(m) < t) a = m; else b = m; } return (a + b) / 2; };
  var IN = 8600 * REST, OUT = 9000 * REST, BEAT = 1200, FROM = .16, MUSIC = .40, ROUND = 20, CUT = .30, state = 'closed', wantClose = false, pushed = false, skipPop = false, y0 = 0, restore = null, live = [], byKey = false;
  var box, veil, hole, world, still, film, face, halo, glow, btn, g = null;

  /* what a visitor downloads, and when. Nothing before the tap. Then in this order, so the first moment never waits for the heavy part: the few pictures the opening is made of (about half a megabyte), the scene's film, the music, the living close-up for the way back. Each device takes the lightest film it can play; someone saving data gets the still night, the music and the small finds */
  var thrift = !!(navigator.connection && navigator.connection.saveData);
  var reel = function (v, name, level) { [['-hevc.mp4', 'video/mp4; codecs="' + level[0] + '"'], ['-av1.mp4', 'video/mp4; codecs="' + level[1] + '"'], ['.mp4', 'video/mp4']].forEach(function (s) { var e = document.createElement('source'); e.src = DIR + name + s[0] + V; e.type = s[1]; v.appendChild(e); }); };
  /* the scene's film comes down whole before anything else heavy asks for the line, so it never stops to wait; after 25 seconds the others go ahead anyway */
  var calls = [], whole = function (f) { calls.push(f); if (calls.length > 1) return; var n = 0, id = setInterval(function () { var b = film.buffered; if (!thrift && ++n < 63 && !(film.error || (film.duration && b.length && b.end(b.length - 1) - b.start(b.length - 1) > film.duration - .4))) return; clearInterval(id); calls.forEach(function (g) { g(); }); calls = []; }, 400); };
  var build = function () {
    box = document.createElement('div'); box.className = 'dn'; box.hidden = true; box.tabIndex = -1;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'The deer at night. Tap anywhere, or press Escape, to return. Pinch to look closer.');
    box.innerHTML = '<div class="dn__veil"></div><div class="dn__hole"><div class="dn__world"><img alt="A glowing deer on a rock at night, beside a path that leads to a small fire and on into the mountains, under a full moon." draggable="false"><video muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1" disablepictureinpicture></video><div class="dn__fine" aria-hidden="true"></div><canvas class="dn__small" aria-hidden="true"></canvas></div></div>' +
      '<div class="dn__glow"></div><canvas class="dn__face dn__halo" aria-hidden="true"></canvas><canvas class="dn__near" aria-hidden="true"></canvas><img class="dn__face" alt="" draggable="false">' +
      '<button type="button" class="dn__sound" data-on="false"><b>Mute</b><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>';
    document.body.appendChild(box);
    var q = function (s) { return box.querySelector(s); };
    veil = q('.dn__veil'); hole = q('.dn__hole'); world = q('.dn__world'); still = q('.dn__world img'); film = q('video'); face = q('.dn__face:not(.dn__halo)'); glow = q('.dn__glow'); btn = q('.dn__sound'); halo = q('.dn__halo'); near.init(q('.dn__near')); fine.init(q('.dn__fine')); night.init(q('.dn__small'));
    film.muted = true;
    film.addEventListener('playing', function () { film.classList.add('is-on'); });
    box.addEventListener('click', function (e) { if (e.target.closest('.dn__sound')) { sound.toggle(); return; } if (closer.busy()) return; close(); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); btn.focus(); }
      else if (/^(Arrow(Up|Down)|Page(Up|Down))$/.test(e.key)) { e.preventDefault(); close(); }
      else if ((e.key === 'Enter' || e.key === ' ') && e.target === box) { e.preventDefault(); close(); }
    });
    closer.init(); shy.init();
    box.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    /* the window can change at any moment, also half way along the road (made smaller, turned, zoomed): everything is laid out again and the journey goes on from the same place. Once more a breath later, when the page behind has settled */
    var again = 0, refit = function () { if (state === 'closed' || box.hidden) return; place(); near.fit(); closer.fit(); reroute(); };
    window.addEventListener('resize', function () { refit(); clearTimeout(again); again = setTimeout(refit, 350); });
    if (window.visualViewport) ['resize', 'scroll'].forEach(function (n) { visualViewport.addEventListener(n, function () { if (state !== 'closed' && !box.hidden && (view()[2] !== 1 || box.style.transform)) refit(); }); });
    document.addEventListener('visibilitychange', function () { if (state === 'closed') return; if (document.hidden) { film.pause(); sound.hush(true); } else { play(); sound.hush(false); } });
  };
  /* the close-up: drawn with the graphics chip only while travelling. Without it (or if its pictures fail) the sigil simply fades in over the deer, just as late */
  var near = (function () {
    var BX = [640, 985, 420], cv, gl, pr, U = {}, tex = {}, img = [], vid, count = 0, raf = 0, back = false, turned = false, sharp = false, apace = false, living = true, shot = -1, last = 0, slow = 16, seen = 0, me = { on: false };
    /* deer-twin.bin (made by twin_bin.py): how far every place on the deer's head lies from its twin on the sigil, then the points of light on its lines. deer-arrive.webp: when each place of the night appears */
    var SS = 112, FLAT = (SS + 1) * (SS + 1) * 4, dots = 0, FEW = .34;      /* few: the lines themselves carry the light, the points only follow it */
    var mesh = function (buf) {
      var D = new Int16Array(buf, 0, FLAT / 2), V2 = new Float32Array(FLAT), I = new Uint16Array(SS * SS * 6), i, j, q = 0, e = 0;
      for (j = 0; j <= SS; j++) for (i = 0; i <= SS; i++) {
        var x = BX[0] + BX[2] * i / SS, y = BX[1] + BX[2] * j / SS, v = j * (SS + 1) + i; V2[q++] = x; V2[q++] = y; V2[q++] = x + D[v * 2] / 1000; V2[q++] = y + D[v * 2 + 1] / 1000;
        if (i < SS && j < SS) { I[e++] = v; I[e++] = v + 1; I[e++] = v + SS + 1; I[e++] = v + 1; I[e++] = v + SS + 2; I[e++] = v + SS + 1; }
      }
      return [V2, I];
    };
    /* m: 0 the deer's face, 1 the sigil's. It begins at the forehead sun and moves outwards, both ways */
    var WAVE = 'uniform float m,way;float mine(vec2 q){float w=clamp(distance(q,vec2(835.7,1155.7))/92.,0.,1.);w=mix(1.-w,w,way);return clamp(m*1.7-w*.7,0.,1.);}';
    /* nod: the deer of the night holds its head high, the sigil looks at you with its nose lowered. So nothing stretches: every place goes round the neck on its own arc, all together, as one head (two views of a turning thing give every view in between). The nose, while it is raised or lowered, comes a little nearer to the eye */
    var NOD = 'uniform float n;vec2 nod(vec2 d,vec2 g){const float F=.90;vec2 c=vec2(835.7,1155.7),a=d-c,b=g-c;float k=clamp(n,0.,1.),y=(a.y*sin(F*(1.-n))+b.y*sin(F*n))/sin(F),l=smoothstep(0.,110.,max(a.y,b.y));return c+vec2(mix(a.x,b.x,n)*(1.+.07*l*sin(3.14159*k)),y);}';
    var VS = 'attribute vec4 a;uniform vec4 T;uniform vec2 S;varying vec2 d,g,p;varying float x;' + WAVE + NOD + 'void main(){d=a.xy;g=a.zw;x=mine(g);p=T.xy+(nod(d,g)-vec2(835.7,1155.7))*T.z;gl_Position=vec4(p.x/S.x*2.-1.,1.-p.y/S.y*2.,0.,1.);}';
    var SHOW = 'uniform sampler2D A;uniform float v;uniform vec4 L;uniform vec2 Z;float shown(vec2 f,float v){float a=texture2D(A,clamp(((f-vec2(835.7,1155.7))*L.x+L.yz)/Z,0.,1.)).r,o=smoothstep(-60.,120.,max(-f.x,f.x-1080.))*(1.-L.w);a=mix(a,mix(.80,.52,smoothstep(560.,1250.,f.y)),o);return smoothstep(0.,1.,(v*1.24-a)/.24);}';
    var FS = 'precision highp float;varying vec2 d,g,p;varying float x;uniform sampler2D N,K,F;uniform vec4 B;uniform float asp;' + SHOW + 'float st(float a,float b,float x){return smoothstep(a,b,x);}void main(){vec2 u=(d-vec2(640.,985.))/420.,q=min(u,1.-u);vec2 k=texture2D(K,u).rg;vec3 c=texture2D(N,u).rgb;' +
      'float e=st(0.,.10,min(q.x,q.y)),al=max(k.g,shown(d,v-.11*st(70.,330.,distance(d,vec2(835.7,1155.7)))*(1.-st(.05,.20,v)))*max(k.r,e*(1.-L.w))*e);vec2 s=vec2((g.x-835.7)/146.6+.5,(g.y-1155.7)/(146.6*asp)+.5385);vec4 f=texture2D(F,s)*step(0.,min(min(s.x,s.y),min(1.-s.x,1.-s.y)));' +
      'float in1=st(.26,.80,x);vec4 D=vec4(c*al,al);float w=4.*in1*(1.-in1);vec4 o=mix(D,f,in1);gl_FragColor=vec4(o.rgb*(1.+.20*w),o.a)*B.y;}';
    /* what has not appeared yet stays dark; and the soft light round the head as it turns */
    var CV = 'attribute vec4 a;varying vec2 p;uniform vec2 S;void main(){p=a.xy*S;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}';
    var CF = 'precision highp float;varying vec2 p;uniform vec4 T,B;uniform vec2 S;' + SHOW + 'void main(){vec2 f=vec2(835.7,1155.7)+(p-T.xy)/T.z;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.55)-.5,c=B.z*(1.-shown(f,v)),r=length(p-T.xy)/B.x;vec3 h=vec3(.10,.34,.72)*.24*exp(-r*r*4.5)*(1.-.45*exp(-r*r*40.))*B.w*(1.-smoothstep(.75,1.15,r));gl_FragColor=vec4(vec3(.0118,.0314,.098)*c+h+n*.006*(c*B.w+B.w),c);}';
    /* the points of light */
    var PV = 'attribute vec4 a;attribute vec4 c1,c2;uniform vec4 T;uniform vec2 S;uniform float now,dpr;varying vec4 c;' + WAVE + NOD + 'void main(){vec2 d=a.xy/20.,g=d+a.zw/1000.,o=g-vec2(835.7,1155.7);float s=c2.w,x=mine(g),q=smoothstep(.10+.10*s,.72+.16*s,x),b=smoothstep(0.,.30,x)*(1.-smoothstep(.62,1.,x));' +
      'float an=s*40.+q*1.2;vec2 z=nod(d,g)+(normalize(o+.01)*(.5+.9*s)+vec2(cos(an),sin(an))*.5)*sin(3.14159*q);vec2 p=T.xy+(z-vec2(835.7,1155.7))*T.z;gl_Position=vec4(p.x/S.x*2.-1.,1.-p.y/S.y*2.,0.,1.);' +
      'gl_PointSize=(3.4+4.6*c2.z)*T.z*.66*dpr;c=vec4(mix(c1.rgb,vec3(c1.a,c2.xy),q),b*(.26+.03*sin(now*.7+s*31.)));}';
    var PF = 'precision mediump float;varying vec4 c;uniform vec4 B;void main(){float r=length(gl_PointCoord-.5)*2.,i=(exp(-r*r*11.)*.80+exp(-r*r*3.2)*.40)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(c.rgb*i,i*.35)*c.a*B.y;}';
    var tx = function (key, unit, src) { var n = !tex[key]; if (n) tex[key] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[key]); if (n) [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, key === 'F'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
    var made = {}, bufs = {}, asp = 1, pure = false;      /* pure: the first picture is still the one in place, so it need not be sent again */
    var program = function (key, vs, fs) { var h = gl.createProgram(), o = { p: h, u: {} }; [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (a) { var x = gl.createShader(a[0]); gl.shaderSource(x, a[1]); gl.compileShader(x); gl.attachShader(h, x); }); ['a', 'c1', 'c2'].forEach(function (n, i) { gl.bindAttribLocation(h, i, n); }); gl.linkProgram(h); if (!gl.getProgramParameter(h, gl.LINK_STATUS)) return false; gl.useProgram(h); ['T', 'S', 'B', 'N', 'K', 'F', 'A', 'm', 'v', 'way', 'asp', 'n', 'now', 'dpr', 'L', 'Z'].forEach(function (n) { o.u[n] = gl.getUniformLocation(h, n); }); ['N', 'K', 'F', 'A'].forEach(function (n, i) { if (o.u[n]) gl.uniform1i(o.u[n], i); }); if (o.u.asp) gl.uniform1f(o.u.asp, asp); made[key] = o; return true; };
    var store = function (key, data, kind) { bufs[key] = gl.createBuffer(); gl.bindBuffer(kind || gl.ARRAY_BUFFER, bufs[key]); gl.bufferData(kind || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
    var setup = function (twin) {
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return false;
      tex = {}; if (!program('face', VS, FS) || !program('dark', CV, CF) || !program('dots', PV, PF)) return false;
      var M = mesh(twin); count = M[1].length; store('mesh', M[0]); store('index', M[1], gl.ELEMENT_ARRAY_BUFFER); store('quad', new Float32Array([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0])); store('dots', new Uint8Array(twin, FLAT)); dots = Math.round((twin.byteLength - FLAT) / 16 * FEW);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(0);
      return true;
    };
    /* a picture unpacked beside the page instead of in its way. Apple's browsers unpack it themselves */
    var flat = function (i, key) { return !window.createImageBitmap || /Apple/.test(navigator.vendor) ? Promise.resolve(i) : createImageBitmap(i, { premultiplyAlpha: key === 'F' ? 'premultiply' : 'none' }).catch(function () { return i; }); };
    var breath = function () { return new Promise(function (ok) { var t = setTimeout(ok, 60); requestAnimationFrame(function () { clearTimeout(t); setTimeout(ok, 0); }); }); };
    var use = function (key, p, t) {
      var o = made[key], u = o.u, many = key === 'dots'; gl.useProgram(o.p); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[key === 'face' ? 'mesh' : key === 'dark' ? 'quad' : 'dots']);
      if (many) { gl.vertexAttribPointer(0, 4, gl.SHORT, false, 16, 0); [1, 2].forEach(function (i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, true, 16, 4 + 4 * i); }); } else { gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }
      gl.uniform4f(u.T, p.X, p.Y, p.z * HEAD_S(), 0); gl.uniform2f(u.S, g.w, g.h); gl.uniform4f(u.B, g.sw * p.f, p.near, p.cover, p.glow); gl.uniform1f(u.m, p.turn); gl.uniform1f(u.n, p.nod); gl.uniform1f(u.way, back ? 1 : 0); gl.uniform1f(u.v, key === 'face' ? p.body : p.show); gl.uniform1f(u.now, t); gl.uniform1f(u.dpr, cv.width / g.w); gl.uniform4f(u.L, SC.k, SUN[0], SUN[1], SC.wide ? 1 : 0); gl.uniform2f(u.Z, W, H);
    };
    var draw = function () {
      raf = requestAnimationFrame(draw); var A = live[0]; if (!A || !g) return; var t = Math.max(0, Math.min(1, (A.currentTime || 0) / (back ? OUT : IN))), u = way_(back ? 1 - t : t), p = road(u); world.style.transform = put(p); if (!gl) return;      /* the picture and the close-up are moved by one hand, in the same instant, or the body flickers where one hands over to the other */
      var two = vid && vid.readyState >= 2;
      /* both films stand ready on their first picture, already running at no speed; they are let go together while the head still turns alone in the dark, so nothing has to start, jump or wait once the body begins to form */
      if (!back && !turned) { if (u < CUT) { if (film.currentTime > .05 && !film.seeking) { try { film.currentTime = 0; film.playbackRate = 0; } catch (e) {} } } else { turned = true; apace = !!two; film.playbackRate = 1; play(); if (vid) { vid.playbackRate = 1; if (vid.paused) { var q = vid.play(); if (q && q.catch) q.catch(function () {}); } } } }
      if (!back && turned && !sharp && u > .74) { sharp = true; if (state === 'opening') fine.go(); }
      gl.clear(gl.COLOR_BUFFER_BIT);
      if ((back || turned) && two && !vid.seeking && !vid.paused) { var off = vid.currentTime - film.currentTime; off -= ROUND * Math.round(off / ROUND); vid.playbackRate = Math.abs(off) < .02 ? 1 : Math.max(.4, Math.min(1.8, 1 - off * 4)); }      /* both films show the same moment */
      var now = performance.now(), gap = now - last; last = now; if (living && gap < 400 && ++seen > 6) { slow = slow * .85 + gap * .15; if (slow > 30) living = false; }      /* a phone that cannot keep up keeps the last picture, and the travel stays smooth. And on a first visit, where the close-up arrives half way, the still one stays to the end: waking it there made the body jump */
      if ((back || (turned && apace)) && living && two && !vid.seeking && p.near > 0 && p.turn < 1 && Math.abs(vid.currentTime - shot) > .03) { shot = vid.currentTime; pure = false; try { gl.useProgram(made.face.p); tx('N', 0, vid); } catch (e) {} }
      if (p.cover > 0 || p.glow > .001) { use('dark', p, now / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (p.near <= 0) return;
      use('face', p, 0); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      if (p.turn > 0 && p.turn < 1) { use('dots', p, now / 1000); gl.drawArrays(gl.POINTS, 0, dots); }
    };
    var HEAD_S = function () { return g.small * g.sw / TALL.head; };                                                        /* one px of the tall picture's deer on this screen */
    me.init = function (c) { cv = c; cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; me.on = false; box.classList.remove('is-drawn'); reroute(); }); cv.addEventListener('webglcontextrestored', function () { ready = null; }); };      /* the computer took its graphics chip away for a moment: this journey ends simply, the next one is whole again */
    me.fit = function () { if (gl && me.on && cv.style.display === 'block') size(); };
    me.load = function () {
      var one = function (src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); };
      return Promise.all([one(DIR + 'deer-near.webp' + V), one(DIR + 'deer-near-mask.webp' + V), one(sig.currentSrc || sig.src), one(DIR + SC.dawn + V), fetch(DIR + 'deer-twin.bin' + V).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })]).then(function (a) { img = a; asp = a[2].naturalHeight / a[2].naturalWidth; if (calm()) { me.on = false; return; } return Promise.all(['N', 'K', 'F', 'A'].map(function (n, i) { return flat(a[i], n); })).then(function (b) { img = b; if (!setup(a[4])) { me.on = false; return; } return b.reduce(function (p, i, n) { return p.then(breath).then(function () { tx('NKFA'.charAt(n), n, i); }); }, Promise.resolve()).then(function () { pure = true; me.on = !gl.getError(); }); }); }).catch(function () { me.on = false; });
    };
    /* the living close-up: if it is not here yet on the way in, the still one stands in; it is there for the way back */
    me.film = function () { if (vid || !me.on || thrift) return; vid = document.createElement('video'); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.preload = 'auto'; reel(vid, 'deer-near', TALL.level); fine.take(vid); vid.load(); };
    var size = function () { var d = window.devicePixelRatio || 1, q = Math.min(d, window.matchMedia('(pointer: fine)').matches ? Math.max(2, Math.min(4, Math.sqrt(5.2e6 / (g.w * g.h)))) : 2), a = Math.round(g.w * q), b = Math.round(g.h * q); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } gl.viewport(0, 0, a, b); cv.style.display = 'block'; };
    /* everything is drawn once, unseen, so the first real frame costs nothing */
    me.warm = function () { if (!me.on || !gl) return; size(); var p = road(.3); use('dark', p, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); use('face', p, 0); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); use('dots', p, 0); gl.drawArrays(gl.POINTS, 0, dots); gl.clear(gl.COLOR_BUFFER_BIT); };
    me.go = function (b) {
      box.classList.toggle('is-drawn', !!(me.on && gl)); if (!me.on || !gl) return; back = b; turned = sharp = false; living = true; shot = -1; last = 0; slow = 16; seen = 0; size();
      if (b && vid && vid.readyState >= 2) { if (!fine.on()) try { vid.currentTime = (film.currentTime + .12) % ROUND; } catch (e) {} var p = vid.play(); if (p && p.catch) p.catch(function () {}); } else { if (vid) { try { if (vid.currentTime) vid.currentTime = 0; vid.playbackRate = b ? 1 : 0; } catch (e) {} var o = vid.play(); if (o && o.catch) o.catch(function () {}); } if (!pure) { tx('N', 0, img[0]); pure = true; } }
      cancelAnimationFrame(raf); draw();
    };
    me.stop = function () { cancelAnimationFrame(raf); if (vid) vid.pause(); if (cv) cv.style.display = 'none'; };
    me.vid = function () { return vid; }; me.living = function () { return living; };
    return me;
  })();
  /* the deer itself, sharp. The scene's film is as fine as a whole scene can be; over its deer, in exactly its place and at the same moment, lies the living close-up, two and a half times finer, cut to the deer's own outline. Shown wherever the screen can show the difference: on sharp screens always, on others as soon as someone looks closer */
  var fine = (function () {
    var e, cv, c2, v = null, pen = 0, drawn = -1, left = 0, id = 0, on = false, weak = false, raf = 0, last = 0, slow = 16, seen = 0, nudge = 1;
    var needed = function () { return on || world.clientWidth / W * (window.devicePixelRatio || 1) * closer.now()[0] > 1.1; };
    var show = function (yes) { if (on === yes) return; on = yes; if (yes) { drawn = -1; draw(); } else left = performance.now(); e.classList.toggle('is-on', yes); cancelAnimationFrame(raf); if (yes) { last = 0; seen = 0; slow = 16; raf = requestAnimationFrame(feel); } };
    /* drawn, not shown as a film of its own: with two films on show, Chrome slows the whole page to the films' own pace */
    var draw = function () { cancelAnimationFrame(pen); if (!v || box.hidden || (!on && performance.now() - left > 1000)) return; pen = requestAnimationFrame(draw); if (v.readyState < 2 || v.seeking || v.currentTime === drawn) return; drawn = v.currentTime; if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; } c2.drawImage(v, 0, 0); };
    /* a device that cannot keep two films going goes back to one, and stays there */
    var feel = function (now) { if (!on) return; var gap = now - last; last = now; if (gap < 400 && ++seen > 20) { slow = slow * .94 + gap * .06; if (slow > 34) { weak = true; show(false); return; } } if (seen < 600) raf = requestAnimationFrame(feel); };
    var tick = function () {
      if (!v || weak || (state !== 'open' && state !== 'opening') || v.readyState < 2 || film.paused || !needed()) { if (state === 'open' && !film.paused && v && !v.paused) v.pause(); if (state !== 'closing') show(false); return; }
      if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } if (v.seeking || film.seeking) return;
      var off = v.currentTime - film.currentTime; off -= ROUND * Math.round(off / ROUND);
      if (Math.abs(off) > .4) { try { v.currentTime = (film.currentTime + .08) % ROUND; } catch (x) {} return; }
      if (state === 'open') { if (Math.abs(off) > .1) nudge = off > 0 ? .92 : 1.08; else if (nudge > 1 ? off > -.02 : off < .02) nudge = 1; if (v.playbackRate !== nudge) v.playbackRate = nudge; }      /* few changes of pace: some browsers catch their breath at each one */
      if (Math.abs(off) < .15) show(true);
    };
    return {
      init: function (x) { e = x; e.style.webkitMaskImage = e.style.maskImage = 'url("' + DIR + 'deer-fine.webp' + V + '")'; cv = e.appendChild(document.createElement('canvas')); c2 = cv.getContext('2d', { alpha: false }); },
      take: function (x) { v = x; }, on: function () { return on; }, film: function () { return v; },
      place: function (s) { var m = SC.fine; e.style.width = e.style.height = 420 * s + 'px'; e.style.transform = 'matrix(' + m.slice(0, 4) + ',' + m[4] * s + ',' + m[5] * s + ')'; },
      go: function () { if (calm() || thrift) return; clearInterval(id); id = setInterval(tick, 200); tick(); },
      stop: function () { clearInterval(id); cancelAnimationFrame(pen); if (e) show(false); if (v) v.playbackRate = 1; }
    };
  })();
  var ready = null;
  /* which picture this screen gets; asked again at every opening, for a phone that was turned or a window that was drawn wider */
  var pick = function () {
    var want = window.innerWidth / window.innerHeight > 1.1 ? WIDE : TALL; if (SC === want) return; SC = want; W = SC.W; H = SC.H; SUN = SC.sun; HEAD = SC.head; ready = null; night.scene();
    film.classList.remove('is-on'); if (film.firstChild) { film.textContent = ''; film.load(); }
  };
  var load = function () {
    if (!box) build();
    if (box.hidden) pick();
    if (ready) return ready;
    still.src = DIR + SC.film + '.webp' + V;
    var shown = still.decode ? still.decode() : new Promise(function (ok, no) { still.onload = ok; still.onerror = no; });
    ready = Promise.all([shown, near.load()]);
    ready.then(function () { if (thrift || film.firstChild) return; reel(film, SC.film, SC.level); film.load(); if (state !== 'closed') play(); whole(near.film); }, function () { ready = null; });
    return ready;
  };
  var play = function () { var p = film.play(); if (p && p.catch) p.catch(function () {}); };

  /* someone may have pinched the page itself larger before touching the deer: [how far in from the left, from the top, how many times]. The night then lies over exactly what they see */
  var view = function () { var v = window.visualViewport; return v && v.scale > 1.01 ? [v.offsetLeft, v.offsetTop, v.scale] : [0, 0, 1]; };
  var spot = function (x, y) { var v = view(); return [(x - v[0]) * v[2], (y - v[1]) * v[2]]; };
  /* the page stands still beneath the night, also where a scroll bar takes room of its own */
  var lock = function (on) { if (on) { var n = window.innerWidth - root.clientWidth; root.style.paddingRight = n > 0 ? n + 'px' : ''; } else root.style.paddingRight = ''; root.classList.toggle('dn-on', on); };
  /* where the film lies, where the deer's head is in it, and where the sigil is on the page */
  var place = function () {
    var v = view(); box.style.transform = v[2] === 1 ? '' : 'translate(' + v[0] + 'px,' + v[1] + 'px) scale(' + 1 / v[2] + ')';
    var w = box.clientWidth, h = box.clientHeight, s = Math.max(w / W, h / H), x = (w - W * s) * .58, y = Math.max((h - H * s) * .55, -.105 * H * s), R = h / s;      /* an upright tablet keeps the moon and the rock */
    if (!SC.wide && R < 1239) y = -Math.min(Math.max(470, 1480 - R), 1000, H - R) * s;      /* a window nearly as wide as high has no room for the moon as well: mountains, fire, path and deer fill it */
    if (SC.wide) { x = Math.max(w - W * s, Math.min((w - W * s) * .28, w - 1870 * s)); y = -Math.min((H * s - h) * .5, 115 * s); }      /* moon, fire and deer stay in the window whatever its shape */
    world.style.left = x + 'px'; world.style.top = y + 'px'; world.style.width = W * s + 'px'; world.style.height = H * s + 'px'; fine.place(s);
    var r = sig.getBoundingClientRect(); r = { left: (r.left - v[0]) * v[2], top: (r.top - v[1]) * v[2], width: r.width * v[2], height: r.height * v[2] }; var hx = x + SUN[0] * s, hy = y + SUN[1] * s;
    world.style.transformOrigin = SUN[0] * s + 'px ' + SUN[1] * s + 'px';
    g = { w: w, h: h, hx: hx, hy: hy, sx: r.left + r.width * FACE[0], sy: r.top + r.height * FACE[1], sw: r.width, sh: r.height, sl: r.left, st: r.top, z: r.width / (HEAD * s), small: HEAD * s / r.width };
    [[face, 0], [halo, 60]].forEach(function (q) { var e = q[0], m = q[1]; e.style.width = r.width + 2 * m + 'px'; e.style.height = r.height + 2 * m + 'px'; e.style.left = r.left - m + 'px'; e.style.top = r.top - m + 'px'; e.style.transformOrigin = m + FACE[0] * r.width + 'px ' + (m + FACE[1] * r.height) + 'px'; }); shine(r.width, r.height);
    glow.style.width = glow.style.height = r.width * 2.4 + 'px'; glow.style.left = g.sx - r.width * 1.2 + 'px'; glow.style.top = g.sy - r.width * 1.2 + 'px';
  };
  var ease = function (v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * v * (v * (v * 6 - 15) + 10); };
  /* the sigil with its light, drawn once at its size, so moving it costs nothing (a live glow would be worked out again at every size it passes through) */
  var shine = function (w, h) {
    var q = Math.min(2, window.devicePixelRatio || 1), a = Math.round((w + 120) * q), b = Math.round((h + 120) * q), id = a + 'x' + b; if (halo.dataset.of === id) return; halo.dataset.of = id; halo.width = a; halo.height = b;
    var one = document.createElement('canvas'), c = one.getContext('2d'), d = halo.getContext('2d'); one.width = a; one.height = b; c.imageSmoothingQuality = 'high'; c.shadowColor = 'rgba(93,184,240,.40)'; c.shadowBlur = 14 * q; c.drawImage(sig, 60 * q, 60 * q, w * q, h * q); d.shadowColor = 'rgba(42,145,220,.20)'; d.shadowBlur = 36 * q; d.drawImage(one, 0, 0);
  };
  /* halo: the sigil's own soft light. It gives way to the page's exactly as the page comes through, so there is only ever one glow and nothing drops when the night has gone.
     one road, drawn once: u = 0 is the homepage, u = 1 is the night. Going in: the page grows quiet (0 to .15), the head turns from sigil to deer almost where it is (.11 to .52), then it settles down into its own body while the night appears around it (.42 to 1). Coming back is the same, from the end */
  var road = function (u) {
    var p = lane(u), b = ease((u - .25) / .27) * (1 - ease((u - .60) / .30)), q;
    if (b) { if (g.aside === undefined) { q = lane(.525); g.aside = Math.max(0, q.X + 141 * q.z * g.small * g.sw / TALL.head + Math.min(22, g.w * .045) - g.w); } p.X -= g.aside * b; }      /* on a narrow screen the deer steps a little inwards for its moment, so its back is not cut off by the edge */
    return p;
  };
  var lane = function (u) {
    var gl = near.on, c = ease((u - .24) / .76), z = Math.pow(g.z, 1 - c), at = g.z === 1 ? c : (g.z - z) / (g.z - 1), gather = Math.pow(Math.sin(Math.PI * Math.min(1, u / .64)), 1.5), line = function (a, b) { return Math.max(0, Math.min(1, (u - a) / (b - a))); };
    var X = g.sx + (g.hx - g.sx) * at, Y = g.sy + (g.hy - g.sy) * at, far = Math.hypot(Math.max(X, g.w - X), Math.max(Y, g.h - Y)) * 2.3, t = line(.11, .52), w = 1 - c, L = Math.max(.01, Math.abs(Math.log(g.z))), n0 = Math.min(.03, .0198 / L), n1 = Math.min(.40, .385 / L), come = function (q) { var s = Math.max(0, Math.min(1, (q - .42) / .58)); return s * .45 + s * s * (3 - 2 * s) * .55; };
    return { X: X, Y: Y, z: z, f: z * g.small, veil: ease(u / .15), face: (1 - ease((u - (gl ? .07 : .30)) / (gl ? .05 : .22))) * ease(u / .03), halo: ease(u / .15) * (1 - ease((u - (gl ? .09 : .30)) / (gl ? .09 : .22))), glow: gather, near: ease((w - n0) / (n1 - n0)) * ease((u - .04) / .04), turn: 1 - (t * .5 + t * t * (3 - 2 * t) * .5), nod: nod(line(.11, .46)),
      show: come(u), body: come(u + .045 * line(.42, .52) + .055 * (1 - line(.46, .60))),      /* the deer is whole a breath before its rock, and its neck stays with the head until the head begins to turn */
      cover: gl ? ease((u - .16) / .05) : 0, land: gl ? ease((u - .24) / .05) : ease((u - .36) / .20), r: g.sw * .30 * ease((u - .34) / .14) + far * Math.pow(ease((u - .38) / .60), 1.7) };
  };
  /* how far the nose is lowered: 0 held high, 1 the sigil. Before it moves it gathers itself, a breath the other way, and it comes to rest from just beyond, as a living head does */
  var nod = function (t) { var s = Math.sin(2 * Math.PI * t); return 1 - ease((t - .12) / .76) + (t < .5 ? .07 : -.07) * s * s; };
  var put = function (p) { return 'translate(' + (p.X - g.hx) + 'px,' + (p.Y - g.hy) + 'px) scale(' + p.z + ')'; };
  var way_back = false, frames = function (back) {
    var n = 180, f = { world: [], face: [], halo: [], glow: [], veil: [], hole: [] };
    for (var i = 0; i <= n; i++) {
      var p = road(way_(back ? 1 - i / n : i / n)), mv = put(p), fv = 'translate(' + (p.X - g.sx) + 'px,' + (p.Y - g.sy) + 'px) scale(' + p.f + ')';
      f.world.push(near.on ? { '--at': i } : { transform: mv }); f.face.push({ transform: fv, opacity: p.face }); f.halo.push({ transform: fv, opacity: p.halo }); f.glow.push({ transform: 'translate(' + (p.X - g.sx) + 'px,' + (p.Y - g.sy) + 'px) scale(' + (.75 + .17 * p.glow) * Math.sqrt(p.f) + ')', opacity: near.on ? 0 : .5 * p.glow });
      f.veil.push({ opacity: p.veil }); f.hole.push({ '--dn-r': p.r + 'px', '--hx': p.X + 'px', '--hy': p.Y + 'px', opacity: p.land });
    }
    return [f.world, f.face, f.glow, f.veil, f.hole, f.halo];
  };
  var reroute = function () { if (live.length < 6) return; var f = frames(way_back); live.forEach(function (a, i) { if (a.effect && a.effect.setKeyframes) a.effect.setKeyframes(f[i]); }); };
  var travel = function (back) {
    way_back = back; var f = frames(back);
    var o = { duration: back ? OUT : IN, easing: 'linear', fill: 'both' }; live = [world, face, glow, veil, hole, halo].map(function (e, i) { return e.animate(f[i], o); });
    if (!back && k.touch) live.forEach(function (a) { a.currentTime = at_(FROM) * IN; });      /* the touch has already made it dark */
    near.go(back);
    return live[0];
  };
  var still_ = function (back) { live = [box.animate([{ opacity: back ? 1 : 0 }, { opacity: back ? 0 : 1 }], { duration: 400, fill: 'both' })]; return live[0]; };
  var clear = function () { near.stop(); world.style.transform = ''; live.forEach(function (a) { a.cancel(); }); live = []; };
  var inert = function (on) { [].forEach.call(document.body.children, function (e) { if (e === box || e.tagName === 'SCRIPT') return; if (on) { if (!e.hasAttribute('inert')) { e.setAttribute('inert', ''); e.setAttribute('data-dn', ''); } } else if (e.hasAttribute('data-dn')) { e.removeAttribute('inert'); e.removeAttribute('data-dn'); } }); };

  /* small things to find. The film is one round of twenty seconds; this is a night of fifteen rounds, five minutes, before anything here comes again. One quiet thing at a time, in the stillness around the walking light, in the picture's own colours. Drawn in the picture's own places */
  var night = (function () {
    var LONG = 300, shape = null, cv, c, q = 1, dirty = null, rounds = 0, last = 0, raf = 0, sp = {}, PI2 = Math.PI * 2, lerp = function (a, b, u) { return a + (b - a) * u; }, cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, sm = function (v) { v = cl(v); return v * v * (3 - 2 * v); };
    var rnd = function (n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, span = function (t, a, b, f, g) { return sm((t - a) / f) * sm((b - t) / (g || f)); };
    var along = function (P, u) { var L = [0], i; for (i = 1; i < P.length; i++) L[i] = L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); u = cl(u) * L[P.length - 1]; for (i = 1; i < P.length - 1 && L[i] < u; i++); var v = (u - L[i - 1]) / (L[i] - L[i - 1]), a = P[i - 1], b = P[i]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    var glowOf = function (rgb) { if (sp[rgb]) return sp[rgb]; var s = document.createElement('canvas'), x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32), i; s.width = s.height = 64; for (i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(' + rgb + ',' + (Math.exp(-i * i / 14) * (1 - i / 10)).toFixed(3) + ')'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (sp[rgb] = s); };
    var glow = function (x, y, r, rgb, a) { if (a <= .003) return; c.globalAlpha = Math.min(1, a); c.drawImage(glowOf(rgb), x - r, y - r, r * 2, r * 2); };
    var star = function (x, y, r, a) { glow(x, y, r * 4.5, '92,160,255', a * .42); glow(x, y, r * 1.5, '226,238,255', a); };
    var GOLD = '255,205,112', EMBER = '255,138,54', TEAL = '84,208,255', PINK = '255,92,190', PALE = '196,214,255';
    /* where each thing happens, in the tall picture and in the wide one */
    var P, tall = {
      hill: [[742, 985], [715, 972], [680, 962], [640, 958], [610, 954], [588, 940], [577, 926], [585, 908], [571, 902], [540, 894], [500, 883], [470, 870], [448, 851], [446, 839], [458, 828], [480, 819], [500, 814]], far: [805, 9, .19], pace: 3.1,
      near: [[505, 1880], [490, 1800], [455, 1700], [470, 1620], [530, 1560], [562, 1500], [560, 1450], [520, 1405], [450, 1365], [432, 1335], [470, 1298], [530, 1268], [562, 1235], [556, 1212]], deep: [1200, 680, .30, .70], owl: [600, -110, 350, .80], stars: [690, 392, 235], fire: [226, 952],
      up: function (i) { return i < 5 ? [372 + i * 38, 170 + 70 * rnd(i + 2)] : [205 + (i / 14) * 560 + 30 * (rnd(i + 7) - .5), 490 - 330 * rnd(i + 11)]; }, bloom: [[357, 1543, .80, 0], [404, 1551, .58, 1.8]], lamps: [483, 1156, 486, 1187], moth: [492, 1160], moon: [216.6, 336.4, 205], seeds: [60, 340, 560, 1250, 420, 230], fox: [300, 1392], all: [150, 820, 1330, 430, 850, 1212, 1], deer: [640, 985, 420]
    }, broad = { hills: [[0, 478], [50, 471], [100, 464], [150, 456], [195, 445], [250, 460], [300, 472], [350, 482], [400, 494], [420, 492], [500, 481], [550, 473], [608, 465], [650, 471], [720, 479], [750, 478], [796, 459], [830, 466], [860, 430]],
      hill: [[1246, 948], [1238, 925], [1240, 900], [1252, 875], [1268, 852], [1285, 832], [1291, 815], [1276, 801], [1244, 791], [1213, 782], [1199, 771], [1224, 761], [1280, 755], [1330, 749], [1376, 742], [1398, 734], [1420, 727], [1458, 721], [1496, 713], [1524, 703]], far: [701, 5, .225], pace: 2.7,
      near: [[770, 1436], [800, 1352], [880, 1276], [1050, 1235], [1250, 1205], [1450, 1185], [1575, 1172], [1760, 1149], [1900, 1122]], deep: [1000, 420, .36, .74], owl: [1010, -130, 268, 1.12], stars: [1700, 262, 258], fire: [333, 1050],
      up: function (i) { return i < 5 ? [650 + i * 52, 70 + 130 * rnd(i + 2)] : [760 + (i / 14) * 860 + 50 * (rnd(i + 7) - .5), 300 - 230 * rnd(i + 11)]; }, bloom: [[2084, 1179, .92, 0]], lamps: [1158, 891, 1163, 937], moth: [1176, 908], moon: [477.4, 256.9, 289], seeds: [420, 700, 900, 960, 330, 170], fox: [2136, 862], all: [560, 1800, 1060, 330, 1711, 831, 1.1427], deer: [1471.2, 571.4, 479.9]
    };
    /* fireflies: each wanders on its own slow loops and lights up in its own time */
    var fly = function (t, i, x, y, a, wide) { var p = rnd(i) * PI2, w = wide || 1; x += w * (46 * Math.sin(t * .23 + p) + 17 * Math.sin(t * .61 + p * 2.3)); y += w * (30 * Math.sin(t * .19 + p * 1.7) + 12 * Math.sin(t * .53 + p * 3.1)); var b = Math.pow(.5 + .5 * Math.sin(t * (1.1 + rnd(i + 9) * .5) + p * 5), 1.7); a *= .16 + .84 * b; glow(x, y, 44, GOLD, a * .30); glow(x, y, 20, GOLD, a * .55); glow(x, y, 8, '255,240,196', a); };
    var flies = function (P) { return function (t, L) { P.forEach(function (p, i) { fly(t + 20, i + p[0], p[0], p[1], span(t, i * .7, L - (P.length - i) * .5, 3)); }); }; };
    var falls = function (ax, ay, bx, by) { return function (t, L) { var u = t / L, h = 1 - Math.pow(1 - u, 1.7), i, a = sm(u / .18) * sm((1 - u) / .55); for (i = 34; i >= 0; i--) { var v = h - i * .0085; if (v < 0) continue; var x = lerp(ax, bx, v), y = lerp(ay, by, v) + 16 * v * v; glow(x, y, 7 - i * .14, i < 5 ? '224,238,255' : '120,184,255', a * Math.pow(1 - i / 35, 2) * .75); } glow(lerp(ax, bx, h), lerp(ay, by, h) + 16 * h * h, 22, '110,176,255', a * .5); }; };
    /* an owl, only truly seen while it is in front of the moon */
    var owl = function (t, L) {
      var u = t / L, x = lerp(P.owl[0], P.owl[1], u), y = P.owl[2] + 24 * Math.sin(u * 5.2 + .6), beat = Math.sin(t * 5.2) * (1 - sm((t - 2) / 1.2) * (1 - sm((t - 6.4) / 1))) + Math.sin(t * 1.1) * .12, up = -beat * 20 - 6, tip = -beat * 36 + 1, a = span(t, 0, L, 1.6), i;
      c.globalAlpha = a; c.save(); c.translate(x, y); c.rotate(-.07 + .05 * Math.sin(u * 5.2)); c.scale(P.owl[3], P.owl[3]);
      var wing = function (d) { var bx = d * 30, by = up + 1, tx = d * 68, ty = tip; c.moveTo(d * 3, -7); c.bezierCurveTo(d * 14, up - 9, d * 26, up - 11, d * 36, up - 7); c.bezierCurveTo(d * 48, lerp(up - 7, tip, .45) - 2, d * 60, tip - 4, tx, ty); for (i = 1; i <= 5; i++) { var w = i / 5, ex = lerp(d * 66, d * 24, w), ey = lerp(tip + 5, by + 21, Math.pow(w, .8)); c.quadraticCurveTo(ex + d * 5, ey - 6, ex, ey); } c.bezierCurveTo(d * 18, by + 21, d * 10, 12, d * 5, 9); };
      var g = c.createLinearGradient(0, -30, 0, 26); g.addColorStop(0, '#16264d'); g.addColorStop(1, '#060b1e'); c.fillStyle = g; c.beginPath(); wing(1); c.lineTo(-5, 9); c.lineTo(-3, -7); c.closePath(); c.fill(); c.beginPath(); wing(-1); c.lineTo(5, 9); c.lineTo(3, -7); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-6.5, -9); c.bezierCurveTo(-8, 4, -6, 14, -8, 25); c.quadraticCurveTo(0, 29, 8, 25); c.bezierCurveTo(6, 14, 8, 4, 6.5, -9); c.closePath(); c.fill(); c.beginPath(); c.ellipse(-1, -10, 7.6, 6.8, 0, 0, PI2); c.fill();
      c.globalAlpha = a * .42; c.lineWidth = 1.2; c.strokeStyle = 'rgb(128,172,236)'; [1, -1].forEach(function (d) { c.beginPath(); c.moveTo(d * 7, -9); c.bezierCurveTo(d * 14, up - 9, d * 26, up - 11, d * 36, up - 7); c.bezierCurveTo(d * 48, lerp(up - 7, tip, .45) - 2, d * 60, tip - 4, d * 68, tip); c.stroke(); }); c.restore();
    };
    /* far off, someone else is walking the path with a lantern */
    var walker = function (t, L) {
      var p = along(P.hill, .02 + .96 * t / L), h = P.far[1] + (p[1] - P.far[0]) * P.far[2], a = span(t, 0, L, 3.5, 4), st = t * P.pace, x = p[0], y = p[1] + 1 + h * .14 - Math.abs(Math.sin(st)) * h * .025, d = p[2] > -1.57 && p[2] < 1.57 ? 1 : -1, sway = Math.sin(st) * h * .04, lx = x + d * h * .34 + sway, ly = y - h * .36, f = .9 + .07 * Math.sin(t * 7.3) + .04 * Math.sin(t * 12.1), g, leg = Math.sin(st) * 4;
      glow(lx, y - h * .04, h * 1.7, EMBER, a * .30 * f); c.save(); c.translate(x, y); c.scale(d * h / 40, h / 40); c.globalAlpha = a; c.lineCap = 'round'; c.strokeStyle = '#050917'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-1, -12); c.lineTo(leg, 0); c.moveTo(1, -12); c.lineTo(-leg, 0); c.stroke();
      g = c.createLinearGradient(-8, 0, 9, 0); g.addColorStop(0, '#1a2c56'); g.addColorStop(.35, '#070d20'); g.addColorStop(.72, '#1b1210'); g.addColorStop(1, '#9a5a2a'); c.fillStyle = g; c.beginPath(); c.moveTo(-7.5, -7); c.bezierCurveTo(-7.5, -18, -7, -26, -3, -31); c.bezierCurveTo(-5.5, -36, -2.5, -41.5, 2, -41); c.bezierCurveTo(6, -40.5, 6.5, -35.5, 4, -31.5); c.bezierCurveTo(7, -27, 7, -17, 8, -7.5); c.quadraticCurveTo(0, -4.5, -7.5, -7); c.closePath(); c.fill();
      c.lineWidth = 2.4; c.strokeStyle = '#2a1a16'; c.beginPath(); c.moveTo(4, -26); c.quadraticCurveTo(9, -22, 13, -21); c.stroke(); c.lineWidth = .8; c.beginPath(); c.moveTo(13.2, -21); c.lineTo(13.6 + sway * .5, -16.5); c.stroke(); c.restore();
      glow(lx, ly, h * 1.05, EMBER, a * .50 * f); glow(lx, ly, h * .34, '255,190,110', a * .8 * f); glow(lx, ly, h * .15 + 1, '255,240,205', a * f);
    };
    /* the face you came from, in the stars */
    var S = [[0, .43], [-.10, .23], [.10, .22], [-.17, .01], [.17, .0], [-.20, -.12], [.20, -.13], [-.43, -.05], [.42, -.07], [0, -.10], [-.10, -.19], [.10, -.19], [-.25, -.35], [.24, -.36], [-.19, -.64], [.20, -.62], [-.43, -.43], [.43, -.45], [-.39, -.74], [.41, -.73], [-.62, -.55], [.61, -.57]];
    var LN = [[9, 10], [9, 11], [10, 5], [11, 6], [5, 3], [6, 4], [3, 1], [4, 2], [1, 0], [2, 0], [5, 7], [6, 8], [7, 3], [8, 4], [10, 12], [11, 13], [12, 14], [13, 15], [12, 16], [13, 17], [16, 18], [17, 19], [16, 20], [17, 21]];
    var IT = [9, 10, 11, 5, 6, 3, 4, 1, 2, 0, 7, 8, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], when = []; IT.forEach(function (s, i) { when[s] = .4 + i * .36; });
    var starDeer = function (t, L) {
      var a = sm((L - t) / 4.5), X = function (i) { return P.stars[0] + S[i][0] * P.stars[2] + S[i][1] * 14; }, Y = function (i) { return P.stars[1] + S[i][1] * P.stars[2]; };
      c.lineCap = 'round'; LN.forEach(function (l) { var s = Math.max(when[l[0]], when[l[1]]) + .5, u = sm((t - s) / 1.8); if (u <= 0) return; var x0 = X(l[0]), y0_ = Y(l[0]), x1 = X(l[1]), y1 = Y(l[1]), d = Math.hypot(x1 - x0, y1 - y0_), e = 9 / d, v = e + (1 - 2 * e) * u; c.beginPath(); c.moveTo(lerp(x0, x1, e), lerp(y0_, y1, e)); c.lineTo(lerp(x0, x1, v), lerp(y0_, y1, v)); c.lineWidth = 1.7; c.strokeStyle = 'rgb(128,182,255)'; c.globalAlpha = a * .36; c.stroke(); });
      S.forEach(function (p, i) { var b = sm((t - when[i]) / 1.5), sun = i === 9; if (b <= 0) return; b *= a * (.82 + .18 * Math.sin(t * (1.1 + rnd(i) * .9) + i * 2)); if (sun) { glow(X(i), Y(i), 24, GOLD, b * .6); glow(X(i), Y(i), 6.5, '255,240,205', b); } else star(X(i), Y(i), 2.7 + rnd(i + 3) * 1.6, b); });
    };
    /* sparks that go all the way up and stay a while as stars */
    var embers = function (t, L) { for (var i = 0; i < 15; i++) { var s = i * .42 + rnd(i) * .4, u = (t - s) / (6.4 + rnd(i + 5) * 2); if (u <= 0) continue; var v = 1 - Math.pow(1 - cl(u), 1.6), to = P.up(i), tx = to[0], ty = to[1], x = lerp(P.fire[0], tx, Math.pow(v, 1.7)) + 15 * Math.sin(v * 9 + i * 1.9) * (1 - v), y = lerp(P.fire[1], ty, v), w = sm((v - .45) / .5), a = sm(u / .08) * sm((L - t) / 3.4); glow(x, y, lerp(15, 13, w), w < .5 ? EMBER : '110,170,255', a * .5 * Math.abs(1 - 2 * w)); glow(x, y, lerp(3.6, 4.6, w), w < .5 ? '255,196,120' : '228,238,255', a * (.75 + .25 * Math.sin(t * 2 + i * 2.1)) * (.35 + .65 * Math.abs(1 - 2 * w))); } };
    /* the prickly pear opens for one night */
    var bloom = function (t, L) {
      P.bloom.forEach(function (f) { var o = sm((t - f[3]) / 6.5) * sm((L - t) / 4.5), row, i; if (o <= 0) return; glow(f[0], f[1] - 6, 58 * f[2], PINK, o * .34);
        c.save(); c.translate(f[0], f[1]); c.scale(f[2], f[2]); for (row = 0; row < 3; row++) { var m = [8, 7, 4][row]; for (i = 0; i < m; i++) { var an = (i / (m - 1) - .5) * lerp(.4, [2.5, 1.75, .8][row], o) + .10 * (rnd(i + row * 9) - .5), len = lerp(8, [22, 19, 14][row], o) * (.86 + .22 * rnd(i + row * 5)), w = lerp(1.4, [3.7, 3.5, 2.8][row], o), g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, ['rgb(74,16,74)', 'rgb(120,26,92)', 'rgb(190,70,110)'][row]); g.addColorStop(.6, ['rgb(158,38,122)', 'rgb(214,66,140)', 'rgb(248,130,168)'][row]); g.addColorStop(1, ['rgb(232,96,176)', 'rgb(255,140,190)', 'rgb(255,204,214)'][row]);
          c.save(); c.rotate(an); c.globalAlpha = Math.min(1, o * 1.6) * .95; c.fillStyle = g; c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-w * 1.1, -len * .4, -w, -len * .82, -.4, -len); c.bezierCurveTo(w, -len * .82, w * 1.1, -len * .4, 0, 1); c.fill(); c.restore(); } } c.restore();
        glow(f[0], f[1] - 9 * f[2], 11 * f[2], GOLD, o * .55); });
    };
    /* hoofprints: someone has walked here before you */
    var prints = function (t, L) { for (var i = 0; i < 25; i++) { var d = t - i * .27; if (d <= 0) continue; var p = along(P.near, 1 - Math.pow(1 - i / 24, 1.25)), z = P.deep[2] + P.deep[3] * cl((p[1] - P.deep[0]) / P.deep[1]), a = sm(d / .5) * Math.exp(-Math.max(0, d - .5) / 2.3) * sm((L - t) / 2), sd = (i % 2 ? 1 : -1) * 15 * z, x = p[0] - Math.sin(p[2]) * sd, y = p[1] + Math.cos(p[2]) * sd * .6; if (a < .01) continue; glow(x, y, 46 * z, TEAL, a * .60); c.save(); c.translate(x, y); c.rotate(p[2] + Math.PI / 2); c.scale(z, z * .80); c.globalAlpha = a; c.fillStyle = 'rgb(178,238,255)'; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 1.6, 9); c.bezierCurveTo(s * 9.5, 9, s * 9, -4, s * 2.6, -12); c.bezierCurveTo(s * 1.2, -5, s * 1.2, 3, s * 1.6, 9); c.fill(); }); c.restore(); } };
    /* a moth that cannot leave the lights at the gate */
    var moth = function (t, L) { var a = span(t, 0, L, 1.6), w = sm((t - L + 4) / 4), x = P.moth[0] + 30 * Math.sin(t * .92) + 13 * Math.sin(t * 2.3 + 1) - 60 * w, y = P.moth[1] + 26 * Math.sin(t * .71 + 1.1) + 9 * Math.sin(t * 2.9) - 95 * w, f = .30 + .70 * Math.abs(Math.sin(t * 9.5)), n = Math.exp(-Math.pow(Math.hypot(x - P.lamps[0], y - P.lamps[1]) / 34, 2)), m = Math.exp(-Math.pow(Math.hypot(x - P.lamps[2], y - P.lamps[3]) / 34, 2)), col = 'rgb(' + Math.round(190 - 60 * n + 60 * m) + ',' + Math.round(200 + 30 * n - 50 * m) + ',' + Math.round(236 + 19 * n) + ')'; glow(x, y, 17, n > m ? TEAL : PINK, a * .42 * Math.max(n, m)); c.save(); c.translate(x, y); c.rotate(.5 * Math.cos(t * .92)); c.scale(.78, .78); c.globalAlpha = a * .86; var wg = c.createRadialGradient(0, 0, 1, 0, 0, 14); wg.addColorStop(0, 'rgb(74,78,116)'); wg.addColorStop(.55, col); wg.addColorStop(1, 'rgb(92,98,150)'); c.fillStyle = wg; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(0, -3); c.bezierCurveTo(s * 5 * f, -8, s * 12 * f, -8.5, s * 14 * f, -6); c.bezierCurveTo(s * 13 * f, -1, s * 9 * f, 1.5, s * 7 * f, 2); c.bezierCurveTo(s * 8 * f, 6, s * 3 * f, 7, 0, 3); c.fill(); }); c.fillStyle = '#1a2038'; c.beginPath(); c.ellipse(0, 0, 1.3, 5, 0, 0, PI2); c.fill(); c.restore(); };
    /* a wide pale ring: ice, high up, very still */
    var ring = function (t, L) { var a = span(t, 0, L, 7), m = P.moon, R = m[2], g = c.createRadialGradient(m[0], m[1], R - 34, m[0], m[1], R + 58); [[0, '150,170,220', 0], [.28, '196,180,214', .09], [.42, '196,212,248', .22], [.62, '110,162,246', .12], [1, '80,120,220', 0]].forEach(function (s) { g.addColorStop(s[0], 'rgba(' + s[1] + ',' + s[2] + ')'); }); if (P.hills) { c.beginPath(); c.moveTo(0, -200); P.hills.forEach(function (h) { c.lineTo(h[0], h[1]); }); c.lineTo(900, -200); c.closePath(); c.clip(); } c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(m[0], m[1], R + 58, 0, PI2); c.arc(m[0], m[1], R - 34, 0, PI2, true); c.fill(); };
    /* seeds let go on one breath of wind */
    var seeds = function (t, L) { for (var i = 0; i < 18; i++) { var z = .45 + .75 * rnd(i + 2), s = rnd(i) * 6, u = (t - s) / (13 + 4 * rnd(i + 4)); if (u <= 0 || u >= 1) continue; var x = P.seeds[0] + P.seeds[1] * rnd(i + 6) + (P.seeds[2] + 260 * z) * (u * .72 + .28 * u * u) + 16 * Math.sin(t * .7 + i), y = P.seeds[3] + P.seeds[4] * rnd(i + 8) - (P.seeds[5] + 160 * rnd(i + 1)) * u + 20 * Math.sin(t * .9 + i * 1.7), a = sm(u / .15) * sm((1 - u) / .25) * .78, r = 8.5 * z, k_; c.save(); c.translate(x, y); c.rotate(.35 * Math.sin(t * .8 + i) + .3); c.globalAlpha = a; c.lineWidth = .9; c.strokeStyle = 'rgb(' + PALE + ')'; c.beginPath(); c.moveTo(0, r * 1.15); c.lineTo(0, 0); for (k_ = -3; k_ <= 3; k_++) { c.moveTo(0, 0); c.lineTo(Math.sin(k_ * .42) * r, -Math.cos(k_ * .42) * r); } c.stroke(); c.restore(); glow(x, y - r * .6, r * 1.8, '140,180,255', a * .38); } };
    /* two eyes in the green bush: they open, look, blink, and think better of it */
    var fox = function (t, L) { var o = span(t, .5, L - .4, 1.4, .9), bl = 1; [3.6, 4.1, 8.7, 11.6].forEach(function (b) { bl *= 1 - Math.exp(-Math.pow((t - b) / .13, 2)); }); var lx = 3.2 * (sm((t - 5) / .8) - 1.7 * sm((t - 9.4) / .9)); o *= bl; [-1, 1].forEach(function (s) { var x = P.fox[0] + s * 8 + lx, y = P.fox[1] + s * .6; glow(x, y, 15, GOLD, o * .26); c.save(); c.translate(x, y); c.rotate(s * .22); c.globalAlpha = Math.min(1, o * 1.3); c.fillStyle = 'rgb(232,184,96)'; c.beginPath(); c.ellipse(0, 0, 3.9, Math.max(.2, 2.7 * o), 0, 0, PI2); c.fill(); c.fillStyle = '#0a0c18'; c.beginPath(); c.ellipse(lx * .22, 0, 1.25, Math.max(.2, 2.2 * o), 0, 0, PI2); c.fill(); c.restore(); }); };
    /* last, every firefly in the valley comes to the deer, goes round it once, and rises */
    var gather = function (t, L) { for (var i = 0; i < 30; i++) { var s = rnd(i) * 3, g = sm((t - s) / 7.5), up = Math.pow(cl((t - 11.5 - rnd(i + 3) * 2) / (L - 14)), 1.6), an = i / 30 * PI2 + t * .16, r = 1 + .28 * (rnd(i + 5) - .5), A = P.all, x0 = A[0] + A[1] * rnd(i + 7), y0_ = A[2] + A[3] * rnd(i + 9), x = lerp(x0, A[4] + 158 * A[6] * r * Math.cos(an), g) - 90 * up * (rnd(i + 4) - .2), y = lerp(y0_, A[5] + 205 * A[6] * r * Math.sin(an), g) - 900 * up; fly(t + 40, i, x, y, sm((t - s) / 2) * sm((1 - up) / .7) * .95, 1 - .75 * g); } };

    /* when each comes, in seconds of the night, how long it stays, the part of the picture it needs, and 1 if it passes behind the deer; then what is different in the wide picture */
    var ALL = [
      [23, 3.4, falls(905, 96, 560, 250), [500, 40, 460, 290], 0, falls(2390, 50, 1890, 236), [1830, 0, 620, 300]],
      [41, 24, flies([[690, 1560], [640, 1470], [770, 1610], [390, 1490], [330, 1620], [700, 1690]]), [200, 1380, 700, 400], 0, flies([[640, 1200], [780, 1130], [900, 1170], [560, 1250], [1040, 1120], [1180, 1290]]), [440, 1030, 860, 360]],
      [63, 9, owl, [-180, 240, 860, 230], 0, 0, [-220, 130, 1330, 280]],
      [84, 47, walker, [390, 740, 440, 330], 0, 0, [1150, 650, 430, 360]],
      [108, 17, flies([[210, 1450], [300, 1500], [180, 1640]]), [80, 1370, 330, 350], 0, flies([[130, 1150], [420, 1200], [240, 1180]]), [10, 1050, 530, 250]],
      [121, 19, starDeer, [500, 170, 390, 370], 0, 0, [1510, 40, 380, 370]],
      [153, 15, embers, [150, 60, 680, 960], 0, 0, [270, 20, 1420, 1100]],
      [161, 19, bloom, [290, 1480, 180, 100], 0, 0, [2010, 1110, 150, 130]],
      [180.4, 13, prints, [360, 1180, 270, 740], 0, 0, [690, 1040, 1290, 400]],
      [205, 15, moth, [340, 1000, 260, 260], 0, 0, [1040, 750, 250, 260]],
      [212.5, 2.8, falls(440, 92, 742, 196), [390, 40, 420, 260], 0, falls(1090, 70, 1500, 214), [1030, 10, 530, 280]],
      [221, 24, ring, [-60, 60, 560, 560], 0, 0, [120, 0, 715, 620]],
      [228, 14, flies([[620, 1010], [560, 1040], [690, 900]]), [450, 820, 340, 300], 0, flies([[1390, 880], [1470, 930], [1330, 960]]), [1210, 780, 380, 280], 1],
      [241, 24, seeds, [0, 780, 1080, 940], 1, 0, [380, 560, 2180, 800]],
      [262, 14, fox, [250, 1350, 100, 80], 0, 0, [2090, 825, 95, 75]],
      [280, 19.6, gather, [40, 0, 1040, 1860], 1, 0, [440, 0, 2060, 1440]]
    ];
    /* the deer's own outline: nothing small ever crosses it, it goes behind */
    var outline = function () { if (shape !== null) return; shape = 0; var im = new Image(); im.onload = function () { try { var o = document.createElement('canvas'), x = o.getContext('2d'), i; o.width = im.naturalWidth; o.height = im.naturalHeight; x.drawImage(im, 0, 0); var d = x.getImageData(0, 0, o.width, o.height); for (i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i]; x.putImageData(d, 0, 0); shape = o; } catch (e) {} }; im.src = DIR + 'deer-near-mask.webp' + V; };
    var draw = function (T) {
      T = ((T % LONG) + LONG) % LONG; if (dirty) { c.setTransform(1, 0, 0, 1, 0, 0); dirty.forEach(function (b) { c.clearRect(Math.floor(b[0] * q), Math.floor(b[1] * q), Math.ceil(b[2] * q) + 1, Math.ceil(b[3] * q) + 1); }); dirty = null; }
      ALL.forEach(function (f) { var t = T - f[0]; if (t < 0 || t >= f[1]) return; var wd = SC.wide, b = wd ? f[6] : f[3]; (dirty = dirty || []).push(b); c.setTransform(q, 0, 0, q, 0, 0); c.save(); c.beginPath(); c.rect.apply(c, b); c.clip(); (wd && f[5] || f[2])(t, f[1]); if ((f[4] || wd && f[7]) && shape) { c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.drawImage(shape, P.deer[0], P.deer[1], P.deer[2], P.deer[2]); } c.restore(); });
    };
    /* one clock for the light, the finds and the music: the music's own while it plays, the film's rounds when it is silent */
    var time = function () { var f = film.currentTime || 0, m = sound.time(); if (f < last - 10) rounds++; last = f; if (m !== null) { rounds = Math.round((m - f) / ROUND); return m; } return rounds * ROUND + f; };
    var turn = function () { raf = 0; if (state !== 'open') return; draw(k.hold === undefined ? time() : k.hold); raf = requestAnimationFrame(turn); };
    return {
      init: function (e) { cv = e; c = e.getContext('2d'); }, scene: function () { P = SC.wide ? broad : tall; }, all: ALL, long: LONG, draw: draw, time: time,
      size: function () { var w = Math.min(W, 1920, Math.round(world.clientWidth * Math.min(3, window.devicePixelRatio || 1))); if (cv.width !== w) { cv.width = w; cv.height = Math.round(w * H / W); } q = w / W; },
      fresh: function () { rounds = 0; last = 0; }, go: function () { if (!sound.on()) { rounds = 0; last = film.currentTime || 0; } if (calm()) return; outline(); night.size(); if (!raf) raf = requestAnimationFrame(turn); }, stop: function () { if (raf) cancelAnimationFrame(raf); raf = 0; if (c) { dirty = [[0, 0, W, H]]; draw(0); } }
    };
  })();

  /* sound: made for this scene, starts as soft as the picture, remembers if someone turned it off */
  var sound = (function () {
    var buf = null, airs = null, played = {}, cues = [], src = null, gain = null, on = true, due = false, getting = null, first = null, hi = null, hail = null, guard = 0, word = 0; try { localStorage.removeItem('deer-sound'); } catch (e) {}      /* switched off stays off until the page is left, never longer: a silent night on the next visit would only seem broken */
    var LEVEL = 1.15, t0 = 0, watch = 0, to = function (v, s) { if (!gain) return; var t = k.ac.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(v, t + s); };
    /* the score: twenty seconds of hum, gate, fire and moon go round with the light; over them, single breaths of flute and a few low tones, placed once in five minutes. Some rounds have none. [second of the night, which breath, how loud, where it stands, pitch] */
    var LONG = 300, SLOT = 18, A = 0, B = 1, FAR = 2, LOW = 3, UP = 4, SOFT = 5, TONE = 6, EVEN = [.71, .58, 1, 1, .84, .68, 1];      /* even: the strong breaths come down to the level of the soft ones, so nothing jumps out where the volume is high and nothing is lost where it is low */
    var SCORE = [[6.5, A, 1], [22.8, TONE, .34, .4, 64], [26.5, B, 1], [58, FAR, .9, .3], [69.6, LOW, 1, -.3], [86.5, UP, .95], [106.5, A, .9], [118, FAR, .8, .3], [146.5, B, 1], [166.9, SOFT, .95], [198, FAR, .9, .2], [206.5, A, .95], [212.4, TONE, .30, .1, 62], [229.6, LOW, .95, -.2], [246.5, UP, .9], [278, FAR, .9, .3], [286.9, SOFT, 1]];
    [57, 62, 64, 57, 60, 64, 62].forEach(function (m, i) { SCORE.push([121.4 + i * 1.3, TONE, .40, .15 + .1 * Math.sin(i * 2), m]); });      /* the stars, as they come out */
    [50, 57, 55, 57, 50].forEach(function (m, i) { SCORE.push([180.6 + i * 1.4, TONE, .46, i % 2 ? .12 : -.12, m]); });                    /* the hoofprints */
    [57, 62, 64].forEach(function (m, i) { SCORE.push([292.5 + i * 1.5, TONE, .34, .3, m]); });
    var cue = function (c, wait) { var ac = k.ac, late = Math.max(0, -wait), w = ac.currentTime + Math.max(0, wait), s = ac.createBufferSource(), g = ac.createGain(), pn = ac.createStereoPanner ? ac.createStereoPanner() : null, rate = c[1] === TONE ? Math.pow(2, (c[4] - 57) / 12) : 1; s.buffer = airs || first; s.playbackRate.value = rate; g.gain.value = c[2] * EVEN[c[1]]; s.connect(g); if (pn) { g.connect(pn); pn.connect(gain); } else g.connect(gain);
      if (pn) { if (c[3] !== undefined) pn.pan.value = c[3]; else (SC.wide ? [[0, .30], [2, .12], [4, -.36], [7, -.50], [9.5, -.14], [11.5, .20], [13.5, .46], [16, .05]] : [[0, 0], [2, -.12], [4, 0], [7, -.42], [9.5, -.1], [12, .28]]).forEach(function (p) { if (p[0] >= late) pn.pan.linearRampToValueAtTime(p[1], w + p[0] - late); }); }      /* the breath stands where the light is */
      s.start(w, c[1] * SLOT + .5 + late * rate, SLOT - 1 - late * rate); cues.push(s); s.onended = function () { cues.splice(cues.indexOf(s), 1); g.disconnect(); if (pn) pn.disconnect(); }; };
    var score = function () { if ((!airs && !first) || !src) return; var T = k.ac.currentTime - t0, r = Math.floor(T / LONG); SCORE.forEach(function (c, i) { for (var j = r; j <= r + 1; j++) { var wait = c[0] + j * LONG - T, id = i + '/' + j; if (wait < 1.6 && wait > -2 && !played[id] && (airs || c[1] === A)) { played[id] = 1; cue(c, wait); } } }); };
    /* the music was written to the picture, second for second: the flute breathes in as the light steps onto the path and lands as it reaches the fire. The picture keeps time with the music, by a hair more or less speed that no one can see */
    var step = function () { if (!src || (state !== 'open' && state !== 'opening') || k.ac.state !== 'running') return; score(); if (film.paused || film.seeking) return; var d = film.currentTime - (k.ac.currentTime - t0) % ROUND; d -= ROUND * Math.round(d / ROUND); if (Math.abs(d) > 2) film.currentTime = (k.ac.currentTime - t0) % ROUND; else film.playbackRate = Math.abs(d) < .05 ? 1 : 1 - Math.max(-.05, Math.min(.05, d * .2)); };
    var show = function () { btn.setAttribute('data-on', on ? 'true' : 'false'); btn.firstChild.textContent = on ? 'Mute' : 'Unmute'; };
    var get = function (n) { return fetch(DIR + n + V).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }); }, read = function (a) { return new Promise(function (ok, no) { k.ac.decodeAudioData(a, ok, no); }); }, one = function (n) { return get(n).then(read); };
    var fetchIt = function () { return getting || (getting = one('deer-night.m4a').then(function (b) { buf = b; if (!first) one('deer-first.m4a').then(function (b) { first = b; }, function () {}); whole(function () { if (!airs) one('deer-night-airs.m4a').then(function (b) { airs = b; }, function () {}); }); }).catch(function () { getting = null; })); };
    var start = function (s) {
      if (!k.ac || !due) return; if (k.ac.state !== 'running') k.ac.resume();
      fetchIt().then(function () {
        if (!buf || !due || !on || state === 'closed' || state === 'closing') return;
        if (!src) { var at = night.time(); gain = k.ac.createGain(); gain.gain.value = 0; gain.connect(k.ac.destination); src = k.ac.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 1; src.loopEnd = 41; src.connect(gain); played = {}; src.start(0, 1 + at % 40); t0 = k.ac.currentTime - at; clearInterval(watch); watch = setInterval(step, 500); step(); }
        to(LEVEL, s);
      });
    };
    /* the call: the deer's own breath of flute, heard as the journey begins, so there is sound from the first moment while the rest is still coming down */
    var greet = function () { var run = k.run; if (!hail || !k.ac || !on || calm()) return; hail.then(function (a) { if (!a) return; return a.byteLength === undefined ? a : read(a); }).then(function (b) { if (!b) return; hail = Promise.resolve(b); if (k.run !== run || state !== 'opening' || hi || !on || !live[0] || live[0].currentTime > IN * at_(.55)) return; var G = hi = k.ac.createGain(), s = k.ac.createBufferSource(); G.gain.value = LEVEL * .46; G.connect(k.ac.destination); s.buffer = b; s.connect(G); s.onended = function () { G.disconnect(); if (hi === G) hi = null; }; s.start(); }).catch(function () { hail = null; }); };
    var quiet = function (s) { if (!hi) return; var t = k.ac.currentTime, G = hi; hi = null; G.gain.setValueAtTime(G.gain.value, t); G.gain.linearRampToValueAtTime(0, t + s); };
    /* it watches over itself for as long as the night is open: an engine put to sleep (a phone call, headphones taken off) is woken, a file that did not arrive is asked for again */
    var tend = function () { if (!k.ac || !on || document.hidden || state === 'closed' || state === 'closing') return; if (k.ac.state !== 'running') { var p = k.ac.resume(); if (p && p.catch) p.catch(function () {}); } if (due && !src) start(3); };
    return {
      on: function () { return !!src; }, time: function () { return src && k.ac.state === 'running' ? k.ac.currentTime - t0 : null; }, score: SCORE, played: function () { return Object.keys(played); }, apart: function () { if (!src) return null; var d = film.currentTime - (k.ac.currentTime - t0) % ROUND; return d - ROUND * Math.round(d / ROUND); },
      ready: function () { show(); btn.hidden = !k.ac; if (!k.ac) { k.voiced = function () { k.voiced = null; if (state !== 'opening' && state !== 'open') return; sound.ready(); if (due && on) start(3); }; return; } k.voiced = null; if (k.ac.state !== 'running') k.ac.resume(); clearInterval(guard); guard = setInterval(tend, 1000); greet(); if (on) fetchIt(); },                 /* in the touch itself, or a phone would keep it silent; nothing sounds yet */
      early: function () { if (k.ac || window.AudioContext || window.webkitAudioContext) { if (!hail && !calm()) hail = get('deer-call.m4a').catch(function () { hail = null; }); } },
      nudge: function () { if (k.ac && k.ac.state !== 'running') k.ac.resume(); },
      begin: function (s) { if (due) return; due = true; if (on) start(s || 3); },                                    /* it comes in with the land, long before the last star, and is whole when the night is whole */
      toggle: function () { on = !on; k.quiet = !on; show(); if (on) { if (state === 'open') due = true; start(1.2); } else { to(0, .5); quiet(.5); if (k.still) k.still(.4); } },      /* it always does what its word says. Unmuted on the way in, the music still waits for its own moment */
      tell: function (yes) { clearTimeout(word); box.classList.toggle('can-mute', yes); box.classList.toggle('says-mute', yes); }, told: function () { clearTimeout(word); word = setTimeout(function () { box.classList.remove('says-mute'); }, 5000); },      /* the button is there for the whole journey, with its word beside it; once the night has been open a moment only the small sign stays */
      end: function (s) { due = false; if (k.still) k.still(Math.min(1.2, s) + .01); clearInterval(watch); clearInterval(guard); quiet(s); film.playbackRate = 1; to(0, s); var S = src, G = gain, C = cues; src = gain = null; cues = []; setTimeout(function () { if (S) C.concat(S).forEach(function (s) { try { s.stop(); } catch (e) {} }); if (G) G.disconnect(); if (state === 'closed' && k.ac && !k.touch) k.ac.suspend(); }, s * 1000 + 100); },
      rest: function () { clearInterval(guard); setTimeout(function () { if (state !== 'closed' || k.touch || !k.ac) return; k.ac.suspend(); try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {} }, 400); },
      hush: function (h) { if (k.ac) { if (h) k.ac.suspend(); else k.ac.resume(); } }
    };
  })();

  /* looking closer: two fingers (or a trackpad pinch) bring the picture nearer, up to MOST times; one finger then moves it about, never past its edges. A plain tap, a swipe or a scroll still goes home: the picture settles back first, then the way home begins as always */
  var closer = (function () {
    var MOST = 3, s = 1, x = 0, y = 0, S = 1, X = 0, Y = 0, raf = 0, last = 0, fingers = {}, used = false, from = null, done = null, lastG = 1, roll = 0, rolled = 0, fresh = false;      /* capitals: where it is going; small: where it is now */
    var list = function () { return Object.keys(fingers).map(function (i) { return fingers[i]; }); };
    var paint = function () { hole.style.transform = s === 1 && !x && !y ? '' : 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; hole.style.transformOrigin = '0 0'; };
    /* the picture is larger than the screen; what lies outside can be reached once it is near */
    var keep = function () {
      var m = Math.min(1, S - 1), q = ['left', 'top', 'width', 'height'].map(function (n) { return parseFloat(world.style[n]); }), L = Math.max(0, -q[0]), T = Math.max(0, -q[1]), R = Math.max(0, q[0] + q[2] - g.w), B = Math.max(0, q[1] + q[3] - g.h);
      X = Math.max(g.w * (1 - S) - R * S * m, Math.min(L * S * m, X)); Y = Math.max(g.h * (1 - S) - B * S * m, Math.min(T * S * m, Y));
    };
    var step = function (now) {
      raf = 0; var k1 = 1 - Math.exp(-Math.min(50, now - last) / 45); last = now;
      if (done) { var t = ease((now - from[3]) / from[4]); s = from[0] + (1 - from[0]) * t; x = from[1] * (1 - t); y = from[2] * (1 - t); if (now - from[3] >= from[4]) { var f = done; reset(); f(); return; } }
      else { s += (S - s) * k1; x += (X - x) * k1; y += (Y - y) * k1; if (Math.abs(S - s) < .0005 && Math.abs(X - x) + Math.abs(Y - y) < .1) { s = S; x = X; y = Y; paint(); return; } }
      paint(); raf = requestAnimationFrame(step);
    };
    var wake = function () { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    var by = function (f, cx, cy, dx, dy) { if (state !== 'open') return; var n = Math.max(1, Math.min(MOST, S * f)); X = cx + dx - (cx - X) * n / S; Y = cy + dy - (cy - Y) * n / S; S = n; keep(); wake(); };
    var reset = function () { if (raf) cancelAnimationFrame(raf); raf = 0; s = S = 1; x = y = X = Y = 0; done = null; fingers = {}; if (hole) paint(); };
    var mid = function (a) { return a.length > 1 ? [(a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, Math.max(24, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y))] : [a[0].x, a[0].y, 1]; };
    return {
      init: function () {
        box.addEventListener('pointerdown', function (e) { sound.nudge(); if (e.isPrimary) { fingers = {}; used = false; } if (e.target.closest('.dn__sound')) return; var c = spot(e.clientX, e.clientY); fingers[e.pointerId] = { x: c[0], y: c[1], x0: c[0], y0: c[1] }; if (list().length > 1) used = true; });
        box.addEventListener('pointermove', function (e) { var p = fingers[e.pointerId]; if (!p) return; if (e.pointerType === 'mouse' && !e.buttons) { delete fingers[e.pointerId]; return; }
          var a = mid(list()), c = spot(e.clientX, e.clientY); p.x = c[0]; p.y = c[1]; var b = mid(list()); if (S > 1 && Math.hypot(p.x - p.x0, p.y - p.y0) > 8) used = true; if (S > 1 || list().length > 1) by(b[2] / a[2], a[0], a[1], b[0] - a[0], b[1] - a[1]); else if (!used && Math.hypot(p.x - p.x0, p.y - p.y0) > 36) { used = true; close(); } });      /* a swipe goes home too, unless the picture is near: then it moves it */
        ['pointerup', 'pointercancel'].forEach(function (n) { box.addEventListener(n, function (e) { delete fingers[e.pointerId]; if (S < 1.04 && S > 1) by(1 / S, 0, 0, 0, 0); }); });
        box.addEventListener('wheel', function (e) { e.preventDefault(); var u = e.deltaMode ? 16 : 1; if (e.ctrlKey) by(Math.exp(-Math.max(-40, Math.min(40, e.deltaY * u)) * .01), spot(e.clientX, 0)[0], spot(0, e.clientY)[1], 0, 0); else if (S > 1) by(1, 0, 0, -e.deltaX * u, -e.deltaY * u); else if (fresh && (rolled += Math.abs(e.deltaX * u) + Math.abs(e.deltaY * u)) > 20) { fresh = false; close(); } }, { passive: false });
        /* a scroll goes home as well, but only one begun in the night: what still rolls on from the page, or from a pinch, does not count */
        window.addEventListener('wheel', function (e) { var t = performance.now(); if (t - roll > 250) { fresh = box.contains(e.target); rolled = 0; } if (e.ctrlKey || S > 1) fresh = false; roll = t; }, { passive: true, capture: true });
        /* Safari tells of a trackpad pinch in its own way; on a phone this also keeps the page itself from zooming */
        ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { box.addEventListener(n, function (e) { e.preventDefault(); if (n === 'gesturestart') lastG = 1; else if (n === 'gesturechange' && !list().length) { by(e.scale / lastG, spot(e.clientX, 0)[0], spot(0, e.clientY)[1], 0, 0); lastG = e.scale; } }, { passive: false }); });
      },
      busy: function () { return used; }, reset: reset, fit: function () { if (S > 1 && !done) { keep(); wake(); } }, now: function () { return [s, x, y]; },
      home: function (f) { if (s < 1.002 || calm()) { reset(); f(); return; } from = [s, x, y, performance.now(), 700 + 350 * (s - 1)]; done = f; wake(); }
    };
  })();

  /* the mouse pointer goes away after two still seconds, and is back at the first move, at a press and on the way home. Never over the sound button (the stylesheet keeps it there), nor while the keyboard is on that button */
  var shy = (function () {
    var id = 0, ax = -1, ay = -1, show = function () { clearTimeout(id); if (box) box.classList.remove('is-still'); };
    var wait = function () { show(); id = setTimeout(function () { if ((state === 'open' || state === 'opening') && !box.hidden && !btn.matches(':focus-visible')) box.classList.add('is-still'); }, 2000); };
    return { show: show, wait: wait, init: function () {
      box.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || (e.clientX === ax && e.clientY === ay)) return; ax = e.clientX; ay = e.clientY; wait(); });      /* a browser also reports a "move" when only the picture under the pointer changed */
      box.addEventListener('pointerdown', wait); box.addEventListener('keydown', function (e) { if (e.key === 'Tab') show(); });
    } };
  })();

  var hold = function () { if (window.scrollY !== y0) window.scrollTo(0, y0); };
  var calm = function () { return k.reduce.matches || !box.animate; };
  var tune = 0;
  /* touched again before the journey has begun: nothing happened */
  k.cancel = function () { if (state !== 'opening' || live.length) return; clearTimeout(tune); state = 'closed'; film.pause(); if (!box.hidden) { box.hidden = true; box.classList.remove('is-prime'); near.stop(); inert(false); sound.tell(false); lock(false); } };
  k.open = function (key) {
    if (state !== 'closed') return; state = 'opening'; wantClose = false; var run = k.run = {}; byKey = !!key; y0 = window.scrollY;
    load(); play(); sound.early();
    var late = setTimeout(function () { fail(); }, 9000);
    var fail = function () { if (state !== 'opening' || k.run !== run || !box.hidden) return; clearTimeout(late); film.pause(); state = 'closed'; if (k.touch) k.touch.back(); };
    ready.then(function () {
      clearTimeout(late); if (state !== 'opening' || k.run !== run) return;
      face.src = sig.currentSrc || sig.src; box.classList.toggle('is-prime', !!k.touch); box.hidden = false; place(); inert(true); near.warm(); night.fresh();
      /* the touch has its own time; the journey takes over as its light reaches the forehead sun */
      setTimeout(function () { if (state === 'opening' && k.run === run) leave(); }, k.touch ? Math.max(60, BEAT - (performance.now() - k.touch.at)) : 0);
    }, fail);
    var leave = function () {
      lock(true); place(); shy.wait(); box.classList.remove('is-prime'); sound.tell(true);
      try { restore = history.scrollRestoration; history.scrollRestoration = 'manual'; history.pushState({ deer: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
      box.focus({ preventScroll: true }); sound.ready(); play();
      var a; if (calm()) { face.style.display = halo.style.display = 'none'; veil.style.opacity = 1; a = still_(false); } else { face.style.display = halo.style.display = ''; veil.style.opacity = ''; box.classList.add('is-moving'); a = travel(false); if (k.touch) { var th = k.touch; requestAnimationFrame(function () { requestAnimationFrame(th.pass); }); } clearTimeout(tune); tune = setTimeout(function () { if (state === 'opening' && !document.hidden) sound.begin(4); }, IN * (at_(MUSIC) - (k.touch ? at_(FROM) : 0))); }
      a.onfinish = function () { if (state !== 'opening') return; if (!calm()) { clear(); veil.style.opacity = 1; face.style.display = halo.style.display = 'none'; } box.classList.remove('is-moving'); box.classList.add('is-open'); sound.told(); state = 'open'; play(); if (wantClose) close(); else { night.go(); fine.go(); sound.begin(); } };
    };
  };
  var close = function (popped) {
    shy.show();
    if (state === 'opening' && !live.length && k.touch) { k.touch.no(); return; }
    if (state === 'opening' && !box.hidden && !calm() && live[0]) { state = 'closing'; clearTimeout(tune); if (k.touch) k.touch.fade(live[0].currentTime / 1.6); sound.tell(false); sound.end(1.2); if (pushed && !popped) { skipPop = true; history.back(); } pushed = false; hold(); live.forEach(function (a) { a.onfinish = null; a.updatePlaybackRate(-1.6); }); live[0].onfinish = home; return; }      /* touched before the night is whole: the same road, back from here */
    if (state === 'opening') { wantClose = true; return; } if (state !== 'open') return; state = 'closing';
    box.classList.remove('is-open'); sound.tell(false); sound.end(calm() ? .4 : 2.6);
    if (pushed && !popped) { skipPop = true; history.back(); } pushed = false; hold();
    closer.home(function () { place(); var a; if (calm()) a = still_(true); else { face.style.display = halo.style.display = ''; veil.style.opacity = ''; box.classList.add('is-moving'); a = travel(true); } a.onfinish = home; });
  };
  var home = function () {
    shy.show();
    box.hidden = true; clear(); night.stop(); fine.stop(); box.classList.remove('is-moving'); film.pause(); try { film.currentTime = 0; } catch (e) {} inert(false); sound.tell(false); lock(false); hold(); state = 'closed';
    setTimeout(function () { hold(); if (restore !== null && state === 'closed') { history.scrollRestoration = restore; restore = null; } }, 150);
    if (byKey) sig.focus({ preventScroll: true }); sound.rest();
  };
  window.addEventListener('popstate', function () { if (skipPop) { skipPop = false; return; } if (state === 'opening') { pushed = false; close(true); } else if (state === 'open') { pushed = false; close(true); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted && box && state !== 'closed') { sound.end(0); clear(); closer.reset(); box.hidden = true; inert(false); sound.tell(false); lock(false); state = 'closed'; } });
  k.load = load; k.state = function () { return state; }; k.road = function (u) { place(); return road(u); }; k.way = way_; k.at = at_; k.live = function () { return live[0]; }; k.near = near; k.fine = fine; k.scene = function () { return SC; }; k.sounding = sound.on; k.apart = sound.apart; k.night = night; k.closer = closer.now; k.score = sound.score; k.played = sound.played;
  if (k.asked !== undefined) k.open(k.asked); else load();
})();
