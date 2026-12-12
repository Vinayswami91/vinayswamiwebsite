/* Home, "Working with the whole person" (WHOLE-PERSON, his yes 12 Dec 2026).
   The five areas as one wheel. It rests on the whole (the centre); pressing an area draws its
   links and shows when it helps; pressing the centre, or the same area again, returns to the whole.

   THE COLOUR RULE (WHEEL-COPY, Vinay 12 Dec 2026: "the line colouring logic ... isn't consistent"):
   Every part has one colour: gold for Body, Emotion, Action and the centre; blue for Breath and Mind.
   Whichever part is shown (pressed, hovered with a mouse, or the centre at rest), its lines leave
   in its own colour and arrive in the colour of the part they touch, and each touched part answers
   with a soft glow in its own colour. The line's glow follows the line's own colours along its length.
   One key, data-show on the wheel, drives the lines, the glows and the source's look, so a pressed
   point, a hovered point and the centre all follow the same rule, on desktop and on the phone. */
(function () {
  'use strict';
  var root = document.querySelector('[data-wp-wheel]');
  if (!root) return;
  var NS = 'http://www.w3.org/2000/svg', C = [200, 205];
  var P = { body: [200, 65], breath: [333.1, 161.7], emotion: [282.3, 318.3], mind: [117.7, 318.3], action: [66.9, 161.7], whole: C };
  var order = ['body', 'breath', 'emotion', 'mind', 'action'];
  var keys = ['whole'].concat(order);
  var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
  var base = root.querySelector('.wp-base'), lit = root.querySelector('.wp-lit');
  function line(a, b, parent) {
    var l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
    l.setAttribute('pathLength', '1'); parent.appendChild(l); return l;
  }
  order.forEach(function (k, i) { line(P[k], C, base); for (var j = i + 1; j < 5; j++) line(P[k], P[order[j]], base); });

  var GOLD = 'rgb(var(--glow-gold))', BLUE = 'rgb(var(--glow-blue))';
  var COL = { body: GOLD, emotion: GOLD, action: GOLD, breath: BLUE, mind: BLUE, whole: GOLD };
  root.setAttribute('data-c', '2');
  var svg = root.querySelector('.wp-web'), defs = document.createElementNS(NS, 'defs'); svg.insertBefore(defs, svg.firstChild);
  // The glow is a blur of the line itself, so a gold-to-blue line glows gold at one end and blue at the other.
  defs.innerHTML = '<filter id="wp-glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="480" height="480">' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="a"/><feColorMatrix in="a" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .75 0" result="a2"/>' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .5 0" result="b2"/>' +
    '<feMerge><feMergeNode in="b2"/><feMergeNode in="a2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  function grad(id, a, b, ca, cb) {
    var g = document.createElementNS(NS, 'linearGradient'); g.id = id; g.setAttribute('gradientUnits', 'userSpaceOnUse');
    g.setAttribute('x1', a[0]); g.setAttribute('y1', a[1]); g.setAttribute('x2', b[0]); g.setAttribute('y2', b[1]);
    [[0.12, ca], [0.88, cb]].forEach(function (st) { var e = document.createElementNS(NS, 'stop'); e.setAttribute('offset', st[0]); e.style.stopColor = st[1]; g.appendChild(e); });
    defs.appendChild(g); return 'url(#' + id + ')';
  }
  // One group of lines per part: from that part to every part it touches (an area touches the centre and the
  // other four areas; the centre touches the five areas). Same rule for all six.
  var groups = {};
  keys.forEach(function (k) {
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'wp-lit__g'); g.setAttribute('filter', 'url(#wp-glow)');
    keys.filter(function (o) { return o !== k; }).forEach(function (o) {
      var l = line(P[k], P[o], g);
      l.style.stroke = COL[o] !== COL[k] ? grad('wp-g-' + k + '-' + o, P[k], P[o], COL[k], COL[o]) : COL[k];
    });
    lit.appendChild(g); groups[k] = g;
  });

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
