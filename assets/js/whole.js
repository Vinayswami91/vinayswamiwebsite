/* Home, "Working with the whole person". */
(function () {
  'use strict';
  var root = document.querySelector('[data-wp-wheel]');
  if (!root) return;
  var NS = 'http://www.w3.org/2000/svg', C = [200, 205];
  var P = { body: [200, 65], breath: [333.1, 161.7], emotion: [282.3, 318.3], action: [117.7, 318.3], mind: [66.9, 161.7], whole: C };
  var order = ['body', 'breath', 'emotion', 'action', 'mind'];
  var keys = ['whole'].concat(order);
  var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
  var base = root.querySelector('.wp-base'), lit = root.querySelector('.wp-lit');
  function line(a, b, parent) {
    var l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
    l.setAttribute('pathLength', '1'); parent.appendChild(l); return l;
  }
  var GOLD = 'rgb(var(--glow-gold))', BLUE = 'rgb(var(--glow-blue))';
  var COL = { body: GOLD, emotion: GOLD, action: GOLD, breath: BLUE, mind: BLUE };
  root.setAttribute('data-c', '3');
  var svg = root.querySelector('.wp-web'), defs = document.createElementNS(NS, 'defs'); svg.insertBefore(defs, svg.firstChild);
  /* The glow is a blur of the line itself, so a gold-to-blue line glows gold at one end and blue at the other. */
  defs.innerHTML = '<filter id="wp-glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="480" height="480">' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="a"/><feColorMatrix in="a" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .75 0" result="a2"/>' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .5 0" result="b2"/>' +
    '<feMerge><feMergeNode in="b2"/><feMergeNode in="a2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  /* A two-colour line: one colour to the middle, the other after it, with a short soft turn at the middle. */
  function grad(id, a, b, ca, cb) {
    var g = document.createElementNS(NS, 'linearGradient'); g.id = id; g.setAttribute('gradientUnits', 'userSpaceOnUse');
    g.setAttribute('x1', a[0]); g.setAttribute('y1', a[1]); g.setAttribute('x2', b[0]); g.setAttribute('y2', b[1]);
    [[0.48, ca], [0.52, cb]].forEach(function (st) { var e = document.createElementNS(NS, 'stop'); e.setAttribute('offset', st[0]); e.style.stopColor = st[1]; g.appendChild(e); });
    defs.appendChild(g); return 'url(#' + id + ')';
  }
  /* The colour of the line between two parts, the same whichever end is pressed. */
  var paint = {};
  function stroke(a, b) {
    if (a === 'whole') return COL[b];
    if (b === 'whole') return COL[a];
    var id = order.indexOf(a) < order.indexOf(b) ? a + '-' + b : b + '-' + a;
    if (!paint[id]) paint[id] = COL[a] === COL[b] ? COL[a] : grad('wp-g-' + id, P[id.split('-')[0]], P[id.split('-')[1]], COL[id.split('-')[0]], COL[id.split('-')[1]]);
    return paint[id];
  }
  /* The dim resting web: every line once, in its colours. */
  order.forEach(function (k, i) {
    line(P[k], C, base).style.stroke = stroke(k, 'whole');
    for (var j = i + 1; j < 5; j++) line(P[k], P[order[j]], base).style.stroke = stroke(k, order[j]);
  });
  /* One group of lines per part. */
  var groups = {};
  keys.forEach(function (k) {
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'wp-lit__g'); g.setAttribute('filter', 'url(#wp-glow)');
    keys.filter(function (o) { return o !== k; }).forEach(function (o) { line(P[k], P[o], g).style.stroke = stroke(k, o); });
    lit.appendChild(g); groups[k] = g;
  });

  var panels = root.querySelector('.wp-panels');
  function fit() { var on = panels && panels.querySelector('.wp-panel.is-on'); if (on) panels.style.height = on.offsetHeight + 'px'; }
  if (panels && window.ResizeObserver) new ResizeObserver(fit).observe(panels.querySelector('.wp-panel--whole'));
  window.addEventListener('resize', fit);

  var narrow = window.matchMedia('(max-width: 899.98px)');
  var active = 'whole';
  function show(k) {
    root.setAttribute('data-show', k);
    keys.forEach(function (o) { groups[o].classList.toggle('is-on', o === k); });
    tabs.forEach(function (t) { t.classList.toggle('is-src', t.getAttribute('data-area') === k); });
  }
  function select(k, focus) {
    active = k; root.setAttribute('data-active', k);
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-area') === k;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) { t.removeAttribute('tabindex'); if (focus) t.focus(); } else t.setAttribute('tabindex', '-1');
      var p = document.getElementById(t.getAttribute('aria-controls')); if (p) p.classList.toggle('is-on', on);
    });
    var fig = narrow.matches && root.querySelector('.wp-a__fig'), y0 = fig ? fig.getBoundingClientRect().top : 0;
    show(k); fit();
    if (fig) { var dy = fig.getBoundingClientRect().top - y0; if (dy) window.scrollBy(0, dy); }
  }
  tabs.forEach(function (t) {
    var k = t.getAttribute('data-area');
    t.addEventListener('click', function () { select(k === active && k !== 'whole' ? 'whole' : k); });
    t.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(k); });
    t.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') show(active); });
    t.addEventListener('keydown', function (e) {
      var i = keys.indexOf(k), n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % 6;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i + 5) % 6;
      else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = 5;
      if (n === null) return; e.preventDefault(); select(keys[n], true);
    });
  });
  select('whole');
})();
