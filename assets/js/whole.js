/* Home, "Working with the whole person" (WHOLE-PERSON, his yes 12 Dec 2026).
   The five areas as one wheel. It rests on the whole (the centre); pressing an area draws its
   links and shows when it helps; pressing the centre, or the same area again, returns to the whole. */
(function () {
  'use strict';
  var root = document.querySelector('[data-wp-wheel]');
  if (!root) return;
  var NS = 'http://www.w3.org/2000/svg', C = [200, 205];
  var P = { body: [200, 65], breath: [333.1, 161.7], emotion: [282.3, 318.3], mind: [117.7, 318.3], action: [66.9, 161.7] };
  var order = ['body', 'breath', 'emotion', 'mind', 'action'];
  var keys = ['whole'].concat(order);
  var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
  var base = root.querySelector('.wp-base'), lit = root.querySelector('.wp-lit');
  function line(a, b, parent) {
    var l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
    l.setAttribute('pathLength', '1'); parent.appendChild(l);
  }
  order.forEach(function (k, i) { line(P[k], C, base); for (var j = i + 1; j < 5; j++) line(P[k], P[order[j]], base); });
  // Colour: each area keeps its own (gold: body, emotion, action; blue: breath, mind; the centre is gold).
  // A line leaves in its own area's colour and arrives in the colour of the part it touches,
  // and the touched parts answer with a soft glow of their own once the line reaches them.
  var GOLD = 'rgb(var(--glow-gold))', BLUE = 'rgb(var(--glow-blue))';
  var COL = { body: GOLD, emotion: GOLD, action: GOLD, breath: BLUE, mind: BLUE, whole: GOLD };
  var mode = '2'; root.setAttribute('data-c', mode);
  var svg = root.querySelector('.wp-web'), defs = document.createElementNS(NS, 'defs'); svg.insertBefore(defs, svg.firstChild);
  function grad(id, a, b, ca, cb) {
    var g = document.createElementNS(NS, 'linearGradient'); g.id = id; g.setAttribute('gradientUnits', 'userSpaceOnUse');
    g.setAttribute('x1', a[0]); g.setAttribute('y1', a[1]); g.setAttribute('x2', b[0]); g.setAttribute('y2', b[1]);
    [[0.12, ca], [0.88, cb]].forEach(function (st) { var e = document.createElementNS(NS, 'stop'); e.setAttribute('offset', st[0]); e.style.stopColor = st[1]; g.appendChild(e); });
    defs.appendChild(g); return 'url(#' + id + ')';
  }
  var groups = {};
  order.forEach(function (k) {
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'wp-lit__' + (COL[k] === GOLD ? 'gold' : 'blue'));
    [['whole', C]].concat(order.filter(function (o) { return o !== k; }).map(function (o) { return [o, P[o]]; })).forEach(function (t) {
      line(P[k], t[1], g);
      g.lastChild.style.stroke = (mode === '2' && COL[t[0]] !== COL[k]) ? grad('wp-g-' + k + '-' + t[0], P[k], t[1], COL[k], COL[t[0]]) : COL[k];
    });
    lit.appendChild(g); groups[k] = g;
  });
  var active = 'whole';
  function show(k) { order.forEach(function (o) { groups[o].classList.toggle('is-on', o === k); }); }
  function select(k, focus) {
    active = k; root.setAttribute('data-active', k);
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-area') === k;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) { t.removeAttribute('tabindex'); if (focus) t.focus(); } else t.setAttribute('tabindex', '-1');
      var p = document.getElementById(t.getAttribute('aria-controls')); if (p) p.classList.toggle('is-on', on);
    });
    show(k);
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
