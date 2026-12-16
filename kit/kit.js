/* Charm Kit helpers. Plain ES2017, every statement ends with a semicolon, no dollar sign. */
var ck = (function () {
  var H = window.hatchWidget;
  var S = {};
  var listeners = [];

  function copy(o) { return JSON.parse(JSON.stringify(o || {})); }
  function emit() { listeners.forEach(function (f) { f(S); }); }

  /* Read the saved state, else the seed in the source (CK_SEED), else the defaults. */
  function state(defaults) {
    var start = Object.assign({}, defaults || {}, window.CK_SEED || {});
    var saved = H && H.getState ? H.getState(start) : null;
    S = Object.assign(start, saved || {});
    return S;
  }

  /* Merge a change, save it in Muse, redraw. */
  function set(change) {
    Object.assign(S, change || {});
    if (H && H.setState) { H.setState(copy(S)); }
    emit();
    return S;
  }

  function on(f) { listeners.push(f); f(S); }

  window.addEventListener('hatch-widget-state', function (e) {
    if (e.detail && e.detail.state) { S = Object.assign(S, e.detail.state); emit(); }
  });

  /* Mark this widget stale once a newer turn of the same list is on screen. */
  function turns(listId, root) {
    root = root || document.querySelector('.ck');
    if (!window.BroadcastChannel || !root) { return; }
    var bc = new BroadcastChannel('ck-' + listId);
    var mine = function () { return S.turn || 0; };
    bc.onmessage = function (e) {
      var t = e.data && e.data.turn;
      if (!t) { return; }
      if (t > mine()) { root.classList.add('ck-stale'); }
      else if (t < mine()) { bc.postMessage({ turn: mine() }); }
    };
    bc.postMessage({ turn: mine() });
  }

  /* Format cents as money in the item's currency. */
  function money(cents, currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format((cents || 0) / 100);
    } catch (e) { return ((cents || 0) / 100).toFixed(2); }
  }

  /* Play a vibration: ms, an on/off list in ms, or a pattern from wave or rhythm. The Charm plays it; the phone app's
     iframe drops it, so never make a vibration the only feedback. */
  function buzz(pattern) {
    try { if (navigator.vibrate) { navigator.vibrate(pattern || 10); } } catch (e) { }
  }

  /* A control's touch, tuned like a fine watch's crown: short ticks of one length, firmer marks at the places that matter.
     The Charm sets a buzz's length, not its strength, so a lighter feel is a shorter one. A tick comes at most once every
     40 ms, so a fast turn skips ticks instead of running them together into a hum; a mark, a stop or a settle always plays.
     kind: tick (a step), mark (a landmark such as now or midnight), lap and unlap (a dial passing a whole turn, out and back), stop (an end the control will not pass),
     settle (the control comes to rest), home (it lands back where it started). Returns whether the device took it. */
  var FEEL = { tick: 4, mark: 9, lap: 16, unlap: 10, stop: 14, settle: 5, home: [4, 46, 7] }, felt = 0;
  function feel(kind, own) {
    var p = own != null ? own : FEEL[kind] || FEEL.tick, t = Date.now();
    if (kind === 'tick' && t - felt < 40) { return false; }
    felt = t;
    try { return navigator.vibrate ? navigator.vibrate(p) : false; } catch (e) { return false; }
  }

  /* An inked piece springs when touched: it grows a little past its size, settles back, and buzzes once. */
  function pop(el) {
    if (!el) return;
    buzz(8);
    el.classList.remove('ck-popped');
    void el.offsetWidth;
    el.classList.add('ck-popped');
    clearTimeout(el.ckPop);
    el.ckPop = setTimeout(function () { el.classList.remove('ck-popped'); }, 160);
  }

  /* An on/off list that starts on, as navigator.vibrate reads it: each span joins the last when it is the same kind. */
  function spans(list) {
    var out = [];
    list.forEach(function (x) {
      var ms = Math.round(x[1]); if (ms <= 0) return;
      var kind = out.length % 2 === 0 ? 1 : 0;
      if (!out.length && !x[0]) out.push(0);
      if (out.length && (out.length - 1) % 2 === (x[0] ? 0 : 1)) out[out.length - 1] += ms; else out.push(ms);
    });
    return out;
  }

  /* A vibration shaped by a curve. f(t) gives the strength from 0 to 1 as t runs from 0 to 1 over ms. The motor is only on
     or off, so each frame runs it for the part of the frame the strength asks for. Math.sin(Math.PI * t) swells and
     fades, 1 - t decays, and .5 + .5 * Math.sin(6 * Math.PI * t) pulses three times. Returns an on/off list for buzz. */
  function wave(f, ms, frame) {
    ms = ms || 600; frame = frame || 40;
    var list = [], n = Math.max(1, Math.round(ms / frame));
    for (var i = 0; i < n; i++) {
      var on = Math.min(1, Math.max(0, +f((i + .5) / n) || 0)) * frame;
      list.push([1, on], [0, frame - on]);
    }
    return spans(list);
  }

  /* A vibration written as music: w h q e s are whole, half, quarter, eighth and sixteenth notes, a dot adds half, and
     r before one makes it a rest. 'q q e e h' at 120 beats a minute is a quick knock and a long hum. Each note rings
     for four fifths of its length, so two in a row stay two. Returns an on/off list for buzz. */
  function rhythm(notes, bpm) {
    var beat = 60000 / (bpm || 120), len = { w: 4, h: 2, q: 1, e: .5, s: .25 }, list = [];
    String(notes).trim().split(/\s+/).forEach(function (n) {
      var m = /^(r?)([whqes])(\.?)/.exec(n); if (!m || m[0] !== n) return;
      var d = len[m[2]] * beat * (m[3] ? 1.5 : 1);
      if (m[1]) list.push([0, d]); else list.push([1, d * .8], [0, d * .2]);
    });
    return spans(list);
  }

  /* A deck of cards seen one at a time. el holds .ck-dcard children, each with an optional .ck-open-part for details.
     A swipe left moves on, right moves back; a tap unfolds or folds the top card. opts: { index, onChange: function (i) }.
     Returns { go, index }. */
  function deck(el, opts) {
    opts = opts || {};
    var cards = Array.prototype.slice.call(el.querySelectorAll('.ck-dcard'));
    var n = cards.length, i = 0;
    function place() {
      cards.forEach(function (c, k) {
        var d = k - i;
        c.setAttribute('data-at', d < 0 ? 'gone' : d > 2 ? 'far' : String(d));
        c.style.transform = '';
        if (d !== 0) { c.classList.remove('ck-open'); }
      });
    }
    function go(k) {
      k = Math.max(0, Math.min(n - 1, k));
      if (k !== i) { buzz(8); }
      i = k;
      place();
      if (opts.onChange) { opts.onChange(i); }
    }
    cards.forEach(function (c) {
      var x0 = null, y0 = 0, dx = 0, t0 = 0, sideways = null;
      var next = function () { return cards[i + (dx < 0 ? 1 : -1)]; };
      c.addEventListener('pointerdown', function (e) {
        x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = Date.now(); sideways = null;
        if (c.setPointerCapture) { c.setPointerCapture(e.pointerId); }
        c.style.transition = 'none';
      });
      c.addEventListener('pointermove', function (e) {
        if (x0 === null) { return; }
        dx = e.clientX - x0;
        if (sideways === null && (Math.abs(dx) > 6 || Math.abs(e.clientY - y0) > 6)) { sideways = Math.abs(dx) > Math.abs(e.clientY - y0); }
        if (!sideways) { return; }
        var edge = (dx > 0 && i === 0) || (dx < 0 && i === n - 1);
        var x = edge ? dx / 3 : dx;
        c.style.transform = 'translateX(' + x + 'px) rotate(' + (x / 18) + 'deg)';
        /* The card under it rises as this one leaves. */
        var u = cards[i + 1];
        if (u && dx < 0 && !edge) {
          var k = Math.min(1, -dx / 120);
          u.style.transition = 'none';
          u.style.opacity = String(0.8 + 0.2 * k);
          u.style.transform = 'translateY(' + (10 - 10 * k) + 'px) scale(' + (0.93 + 0.07 * k) + ')';
        }
      });
      function end() {
        if (x0 === null) { return; }
        x0 = null;
        c.style.transition = '';
        var u = cards[i + 1];
        if (u) { u.style.transition = ''; u.style.opacity = ''; u.style.transform = ''; }
        var fast = Math.abs(dx) / Math.max(1, Date.now() - t0) > 0.4;
        if (sideways && (dx < -40 || (fast && dx < -12)) && i < n - 1) { go(i + 1); }
        else if (sideways && (dx > 40 || (fast && dx > 12)) && i > 0) { go(i - 1); }
        else if (!sideways && c.querySelector('.ck-open-part')) { c.classList.toggle('ck-open'); c.style.transform = ''; buzz(6); }
        else { c.style.transform = ''; }
      }
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
    });
    i = Math.max(0, Math.min(n - 1, opts.index || 0));
    place();
    return { go: go, index: function () { return i; } };
  }

  /* A swipeable list. opts: { auto: ms between moves, onChange: function (i), dial: true or ck.dial's options }.
     Returns { go, index, stop, dial }. */
  function carousel(el, opts) {
    opts = opts || {};
    var track = el.querySelector('.ck-track');
    var bar = el.querySelector('.ck-progress > i');
    var count = el.querySelector('.ck-count');
    var n = track.children.length;
    var i = -1, timer = null, auto = opts.auto || 0, visible = true;

    function index() { return Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); }
    function show(k) {
      if (k === i) { return; }
      i = k;
      if (count) { count.textContent = (i + 1) + ' / ' + n; }
      if (opts.onChange) { opts.onChange(i); }
    }
    function go(k, smooth) {
      k = Math.max(0, Math.min(n - 1, k));
      track.scrollTo({ left: track.children[k].offsetLeft - track.children[0].offsetLeft, behavior: smooth === false ? 'auto' : 'smooth' });
      show(k);
      plan();
    }
    function stop() {
      auto = 0;
      clearTimeout(timer);
      if (bar) { bar.parentNode.classList.add('ck-hide'); }
    }
    function plan() {
      clearTimeout(timer);
      if (!auto || !bar) { return; }
      if (i >= n - 1) { stop(); return; }
      bar.style.transition = 'none';
      bar.style.width = '0';
      if (!visible) { return; }
      void bar.offsetWidth;
      bar.style.transition = 'width ' + auto + 'ms linear';
      bar.style.width = '100%';
      timer = setTimeout(function () { go(i + 1); }, auto);
    }

    var scrollWait = null;
    track.addEventListener('scroll', function () {
      clearTimeout(scrollWait);
      scrollWait = setTimeout(function () { show(index()); }, 80);
    }, { passive: true });
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) {
      el.addEventListener(t, function () { if (auto) { stop(); } }, { passive: true });
    });
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; plan(); }).observe(el);
    }
    if (!auto && bar) { bar.parentNode.classList.add('ck-hide'); }
    go(opts.start || 0, false);
    /* With opts.dial, a finger turning round the screen moves through the cards as well as a swipe does: the cards follow
       the turn, each one ticks as it lands, and letting go settles on the nearest. opts.dial is true or ck.dial's own
       options; by default the path is an oval round the widget, shown as a knob while turning, and only a touch near it
       turns, so a swipe across the cards stays a swipe. */
    var turner = null, turning = false;
    if (opts.dial) {
      var d = opts.dial === true ? {} : opts.dial;
      turner = dial(d.el || el.closest('.ck') || el, Object.assign({ path: 'oval', show: 'knob', zone: 30, perTurn: 8, inset: 12 }, d, {
        value: i, min: 0, max: n - 1, home: 0, step: 1, letGo: 'snap',
        onTurn: function (v) {
          if (!turning) { turning = true; if (auto) { stop(); } track.style.scrollSnapType = 'none'; }
          var k = Math.floor(v), c = track.children, a = c[k].offsetLeft - c[0].offsetLeft, b = c[Math.min(n - 1, k + 1)].offsetLeft - c[0].offsetLeft;
          track.scrollTo({ left: a + (b - a) * (v - k), behavior: 'auto' });
          show(Math.round(v));
        },
        onEnd: function (v) { turning = false; track.style.scrollSnapType = ''; go(Math.round(v), false); }
      }));
      var shown = show;
      show = function (k) { shown(k); if (turner && !turning && turner.value() !== k) { turner.set(k); } };
    }
    return { go: go, index: function () { return i; }, stop: stop, dial: turner };
  }

  /* A dial: a finger turning round the middle of el steps a value, the way a watch's crown or bezel does. The dial is the
     gesture, not a picture: what a step means is the widget's (an hour of the forecast, a card, a minute), and it can show
     as a ring, as a knob alone, or not at all.
     opts: {
       value, min, max      where it starts and the ends it stops at (default 0, no ends); an end can be a function,
                            read on every move, for an end that moves, such as the last hour of a forecast
       perTurn              how much one whole trip round the path moves the value (default 24)
       step                 a tick every this much (default 1); detent(v) instead names the step a value is in
       mark(id)             true for a step that is a landmark, felt firmer, or a buzz length in ms for that step alone,
                            so a clock can tick lightly on each hour and firmer at 3, 6, 9 and 12
       path                 'fit' (a circle well inside the screen that rounds into the screen's outline as inset brings
                            it nearer the edge: a true circle from 33 px in, the sky face's size, the screen's outline at 10), 'circle',
                            'rounded' (a rounded square, between a circle and the edge), 'oval' (a circle
                            stretched to el's box, so on the Charm's square screen it is a circle) or 'edge' (the screen's
                            own outline); a turn counts
                            the distance along the path, so every part of an oval or the edge turns at the same rate
       inset                how far inside el the path runs, in px (default 24); with path 'fit' it sets the shape too
       show                 'ring' (a faint dotted path, the arc turned and a knob), 'knob' (the knob alone, while turning)
                            or 'none'
       at                   where on the path the value 0 sits, as a share of the way round from the top (default 0),
                            or a function that answers it, for a dial whose 0 moves, such as now on a clock
       zone                 'all' to turn from anywhere, or a width in px: only a touch that near the path turns, so a
                            swipe across the middle stays the page's
       showZone             draw the band a touch turns the dial in, faintly, for tuning a dial (default false)
       laps                 how many turns are drawn: past a whole turn the arc goes on inside the last one and the knob
                            steps in onto it, felt firmer as it crosses (default 1); min and max still set the stops
       feel                 the buzz for any kind, to set it for this dial alone: { lap: 18, unlap: 10, home: 0 },
                            0 for none (kinds: tick, mark, lap and unlap, stop, settle, home)
       glideMs(from, to)    how long a glide back or to a step takes (default a quick one, longer the further it goes)
       letGo                'stay', 'snap' (to the nearest step) or 'back' (to home, after backAfter ms; default 1200)
       home                 where 'back' returns to (default the starting value)
       onTurn(v, id, lap)   as the value moves, with the lap it is on, 0 for the first; onTap(e) for a touch that turned nothing; onEnd(v) when it comes to rest
     }
     Returns { value, set(v, smooth), paint, destroy }. */
  function dial(el, opts) {
    opts = opts || {};
    var lo = opts.min == null ? -Infinity : opts.min, hi = opts.max == null ? Infinity : opts.max, min = lo, max = hi;
    function ends() { min = typeof lo === 'function' ? lo() : lo; max = typeof hi === 'function' ? hi() : hi; }
    function nudge(kind) { var o = opts.feel; if (o && kind in o) { if (o[kind]) { feel(kind, o[kind]); } return; } feel(kind); }
    var perTurn = opts.perTurn || 24, step = opts.step || 1, inset = opts.inset == null ? 24 : opts.inset;
    var show = opts.show || 'ring', shape = opts.path || 'circle', zone = opts.zone == null ? 'all' : opts.zone;
    var value = opts.value || 0, home = opts.home == null ? value : opts.home, letGo = opts.letGo || 'stay';
    var detent = opts.detent || function (v) { return Math.round(v / step); };
    var pts = [], lens = [], total = 0, angs = [], W = 0, H = 0, svg = null, arc = null, knob = null;
    var laps = Math.max(1, opts.laps || 1), LAP = 7, lapArc = null, lap = 0, FIT_ROUND = 33, FIT_EDGE = 10;

    /* The path as 360 points round the middle, clockwise from the top: a superellipse, n 2 for a circle or an oval, 3 for
       a rounded square and 4.5 for the screen's outline, with the length run so far at each point and the angle each sits at from the middle. */
    function measure() {
      W = el.clientWidth || 233; H = el.clientHeight || 233;
      var cx = W / 2, cy = H / 2, a = cx - inset, b = cy - inset, n = shape === 'edge' ? 4.5 : shape === 'rounded' ? 3 : 2;
      if (shape === 'circle' || shape === 'rounded' || shape === 'fit') { a = b = Math.min(a, b); }
      /* Fit: a circle while the path keeps well inside the screen, rounding into the screen's own outline as it nears the
         edge, so one setting, its size, decides its shape too. */
      if (shape === 'fit') { var t = Math.max(0, Math.min(1, (FIT_ROUND - inset) / (FIT_ROUND - FIT_EDGE))); n = 2 + 2.5 * t * t * (3 - 2 * t); }
      pts = []; lens = []; angs = []; total = 0;
      for (var k = 0; k <= 360; k++) {
        var t = k / 360 * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t);
        var x = cx + a * (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), 2 / n), y = cy - b * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), 2 / n);
        if (k) { total += Math.hypot(x - pts[k - 1][0], y - pts[k - 1][1]); }
        pts.push([x, y]); lens.push(total);
        angs.push(k === 360 ? 360 : (Math.atan2(x - cx, cy - y) * 180 / Math.PI + 360) % 360);
      }
    }
    /* How far round the path a point is, 0 to 1, read from its angle about the middle. */
    function share(x, y) {
      var g = (Math.atan2(x - W / 2, H / 2 - y) * 180 / Math.PI + 360) % 360, k = 1;
      while (k < 360 && angs[k] < g) { k++; }
      var f = (g - angs[k - 1]) / Math.max(1e-6, angs[k] - angs[k - 1]);
      return (lens[k - 1] + f * (lens[k] - lens[k - 1])) / total;
    }
    function at(f) {
      f = ((f % 1) + 1) % 1;
      var want = f * total, k = 1;
      while (k < 360 && lens[k] < want) { k++; }
      var u = (want - lens[k - 1]) / Math.max(1e-6, lens[k] - lens[k - 1]);
      return [pts[k - 1][0] + u * (pts[k][0] - pts[k - 1][0]), pts[k - 1][1] + u * (pts[k][1] - pts[k - 1][1])];
    }
    function draw() {
      if (show === 'none' && !opts.showZone) { return; }
      var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
      if (!svg) {
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', show === 'knob' ? 'ck-dial ck-dial-bare' : show === 'none' ? 'ck-dial ck-dial-hidden' : 'ck-dial');
        svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = (opts.showZone ? '<path class="ck-dial-zone"/>' : '') +
          '<path class="ck-dial-track" pathLength="72"/><path class="ck-dial-arc" pathLength="1"/><circle class="ck-dial-knob" r="4"/>';
        el.appendChild(svg);
        arc = svg.querySelector('.ck-dial-arc'); knob = svg.querySelector('.ck-dial-knob');
      }
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      [].forEach.call(svg.querySelectorAll('.ck-dial-track,.ck-dial-arc'), function (p) { p.setAttribute('d', d); });
      /* The band a touch turns the dial in: the whole face but its dead middle, or the zone's width either side of the path. */
      var z = opts.showZone && svg.querySelector('.ck-dial-zone');
      if (z) {
        if (zone === 'all') { z.setAttribute('d', 'M0 0H' + W + 'V' + H + 'H0Z' + 'M' + (W / 2 + 14) + ' ' + H / 2 + 'a14 14 0 1 0 -28 0a14 14 0 1 0 28 0Z'); z.setAttribute('class', 'ck-dial-zone ck-dial-zone-all'); }
        else { z.setAttribute('d', d); z.setAttribute('class', 'ck-dial-zone'); z.style.strokeWidth = 2 * zone + 'px'; }
      }
      /* Each lap past the first runs on a path LAP px inside the one before it. */
      if (laps > 1 && !lapArc) {
        lapArc = [];
        for (var l = 1; l < laps; l++) {
          var q = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          q.setAttribute('class', 'ck-dial-arc ck-dial-lap'); q.setAttribute('pathLength', '1');
          svg.insertBefore(q, knob); lapArc.push(q);
        }
      }
      (lapArc || []).forEach(function (q, l) { q.setAttribute('d', inward((l + 1) * LAP)); });
    }
    /* The path drawn px nearer the middle, each point moved in along its line to the middle. */
    function inward(px) {
      var cx = W / 2, cy = H / 2;
      return 'M' + pts.map(function (p) { var dx = p[0] - cx, dy = p[1] - cy, r = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - px / r); return (cx + dx * k).toFixed(1) + ' ' + (cy + dy * k).toFixed(1); }).join('L') + 'Z';
    }
    function origin() { return typeof opts.at === 'function' ? opts.at() : (opts.at || 0); }
    /* The knob sits as far round the path as the value has turned from 0; the arc runs from home to the knob. */
    function paint() {
      if (!knob) { return; }
      var f0 = origin(), p = at(f0 + value / perTurn), run = Math.abs(value - home), len = Math.min(1, run / perTurn);
      var l = Math.min(laps - 1, Math.floor(run / perTurn)), cx = W / 2, cy = H / 2, dx = p[0] - cx, dy = p[1] - cy, k = Math.max(0, 1 - l * LAP / (Math.hypot(dx, dy) || 1));
      knob.setAttribute('cx', (cx + dx * k).toFixed(1)); knob.setAttribute('cy', (cy + dy * k).toFixed(1));
      (lapArc || []).forEach(function (q, i) {
        var part = Math.max(0, Math.min(1, run / perTurn - (i + 1)));
        q.setAttribute('stroke-dasharray', part.toFixed(4) + ' ' + (1 - part + 1e-4).toFixed(4));
        q.setAttribute('stroke-dashoffset', (-(((f0 + Math.min(home, value) / perTurn) % 1 + 1) % 1)).toFixed(4));
      });
      arc.setAttribute('stroke-dasharray', len.toFixed(4) + ' ' + (1 - len + 1e-4).toFixed(4));
      arc.setAttribute('stroke-dashoffset', (-(((f0 + Math.min(home, value) / perTurn) % 1 + 1) % 1)).toFixed(4));
    }

    var box = null, down = false, id = detent(value), lastF = 0, acc = 0, v0 = 0, x0 = 0, y0 = 0, moved = 0, sideways = false;
    var stopped = '', want = null, frame = 0, tm = 0, spin = 0, back = 0, pid = null;
    function clamp(v) { ends(); return Math.max(min, Math.min(max, v)); }
    function move(v, touching, quiet) {
      var c = clamp(v), end = v > max ? 'max' : v < min ? 'min' : '';
      if (touching && end && end !== stopped) { nudge('stop'); }
      stopped = end;
      value = c;
      var k = detent(value), l = Math.floor(Math.abs(value - home) / perTurn);
      if (l !== lap) { if (touching && laps > 1 && Math.min(l, laps) !== Math.min(lap, laps)) { nudge(l > lap ? 'lap' : 'unlap'); } lap = l; }
      if (k !== id) { id = k; if (touching) { var mk = opts.mark && opts.mark(k); if (typeof mk === 'number') { if (mk) { feel('mark', mk); } } else { nudge(mk ? 'mark' : 'tick'); } } }
      paint();
      if (opts.onTurn && !quiet) { opts.onTurn(value, id, lap); }
      return c;
    }
    /* Finger moves come faster than the screen draws: keep the newest and draw it once a frame, with a short timer standing
       in for a web view that holds frames back. */
    function soon(v) {
      want = v;
      if (frame) { return; }
      var go = function () { cancelAnimationFrame(frame); clearTimeout(tm); frame = 0; if (want != null) { var w = want; want = null; move(w, down); } };
      frame = requestAnimationFrame(go); tm = setTimeout(go, 34);
    }
    /* A glide runs on frames, with a short timer standing in for a web view that holds frames back. */
    var spinT = 0;
    function halt() { cancelAnimationFrame(spin); clearTimeout(spinT); }
    function glide(to, done) {
      var from = value, t0 = Date.now(), ms = opts.glideMs ? opts.glideMs(from, to) : Math.min(1600, 260 + Math.abs(to - from) / perTurn * 1300);
      function stepper() {
        halt();
        var k = Math.min(1, (Date.now() - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        move(from + (to - from) * e, false);
        if (k < 1) { spin = requestAnimationFrame(stepper); spinT = setTimeout(stepper, 20); } else { move(to, false); if (done) { done(); } }
      }
      if (from === to) { move(to, false); if (done) { done(); } return; }
      stepper();
    }
    function rest(kind) {
      el.classList.toggle('ck-turning', value !== home);
      if (kind) { nudge(kind); }
      if (opts.onEnd) { opts.onEnd(value); }
    }
    function near(e) {
      if (zone === 'all') { return true; }
      var r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, p = at(share(x, y));
      return Math.hypot(x - p[0], y - p[1]) <= zone;
    }

    function onDown(e) {
      if (!near(e)) { return; }
      var r = box = el.getBoundingClientRect();
      clearTimeout(back); halt();
      down = true; pid = e.pointerId; moved = 0; acc = 0; v0 = value; stopped = '';
      x0 = e.clientX; y0 = e.clientY; lastF = share(e.clientX - r.left, e.clientY - r.top);
      el.classList.add('ck-turning', 'ck-dialing');
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the page cannot hold still turns the dial */ }
    }
    function onMove(e) {
      if (!down || e.pointerId !== pid) { return; }
      /* The widget does not move under a finger, so its box is read once per touch, not on every move. */
      var r = box || el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      moved = Math.max(moved, Math.hypot(e.clientX - x0, e.clientY - y0));
      /* If the chat around the widget takes drags for its own scrolling, the dial turns with sideways moves instead. */
      if (sideways) {
        var span = isFinite(max - min) ? max - min : perTurn;
        soon(v0 + (e.clientX - x0) / Math.max(1, W - 40) * span);
        return;
      }
      /* Near the middle the angle swings wildly, so a finger there turns nothing. */
      var f = share(x, y), d = ((f - lastF + 1.5) % 1) - .5;
      lastF = f;
      if (Math.hypot(x - W / 2, y - H / 2) >= 14) { acc += d; }
      var v = v0 + acc * perTurn;
      /* At an end the turn past it is dropped, so turning back moves at once. */
      if (v > max || v < min) { acc = (clamp(v) - v0) / perTurn; }
      soon(v);
    }
    function onUp(e) {
      if (!down || (e && e.pointerId !== pid)) { return; }
      /* A move still waiting for its frame lands now, so it never comes after the dial settles. */
      cancelAnimationFrame(frame); clearTimeout(tm); frame = 0;
      if (want != null) { var last = want; want = null; move(last, true); }
      down = false; box = null; el.classList.remove('ck-dialing');
      if (e && e.type === 'pointercancel') { sideways = true; }
      if (e && e.type === 'pointerup' && moved < 6 && opts.onTap) { opts.onTap(e); }
      if (letGo === 'snap') { glide(Math.round(value / step) * step, function () { rest('settle'); }); }
      else if (letGo === 'back') { back = setTimeout(function () { var far = value !== home; glide(home, function () { rest(far ? 'home' : ''); }); }, opts.backAfter == null ? 1200 : opts.backAfter); }
      else { rest(moved >= 6 ? 'settle' : ''); }
    }
    function hold(e) { if (down || near(e.touches ? e.touches[0] : e)) { e.preventDefault(); } }

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    /* In a phone's chat the page scrolls when a drag runs up or down; while a finger turns the dial, the dial keeps it. */
    el.addEventListener('touchstart', hold, { passive: false });
    el.addEventListener('touchmove', hold, { passive: false });
    if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; }
    measure(); draw(); paint();
    /* Muse can draw a widget again while its frame is still opening, so the box a dial first reads can be a sliver of its
       size (on 2026-12-10 a timer turned in the phone app came back as a ring 16 px wide). It measures again whenever the
       box changes. */
    function resize() { if (el.clientWidth !== W || el.clientHeight !== H) { measure(); draw(); paint(); } }
    var sized = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (sized) { sized.observe(el); }
    window.addEventListener('resize', resize);
    el.classList.toggle('ck-turning', value !== home);
    return {
      value: function () { return value; },
      paint: paint,
      set: function (v, smooth) { halt(); if (smooth) { glide(clamp(v)); } else { id = detent(clamp(v)); move(v, false, true); } },
      destroy: function () {
        /* A glide or a wait to go home still running would move a dial that is gone, and its classes would stay. */
        clearTimeout(back); halt(); cancelAnimationFrame(frame); clearTimeout(tm);
        el.classList.remove('ck-turning', 'ck-dialing');
        ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (t, k) { el.removeEventListener(t, [onDown, onMove, onUp, onUp][k]); });
        el.removeEventListener('touchstart', hold); el.removeEventListener('touchmove', hold);
        if (sized) { sized.disconnect(); }
        window.removeEventListener('resize', resize);
        if (svg) { svg.remove(); }
      }
    };
  }

  /* The check mark used by buttons and the done screen. */
  var check = '<svg class="ck-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* Escape text before putting it in HTML. */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }


  /* Weather, read the same way by every weather face. A seed carries what Muse read, and any part it has no source for
     is left out: the faces hide what is missing and never invent it. The shape, with every part optional:
       { place, asOf, unit: 'F' | 'C', speed: 'mph' | 'km/h',
         now: { temp, feels, sky, wind: { speed, from, gust } },
         hours: [{ at: '6 pm', temp, rain, sky }], days: [{ day: 'Today', hi, lo, sky, rain }],
         sun: { rise: '7:13 am', set: '4:50 pm' } }
     rain is a chance in percent. sky is the source's own words, such as "Partly cloudy"; skyKind reads them as one of
     clear, partly, cloud, rain, snow, storm or fog. */
  function weather(s) {
    s = s || {};
    var num = function (x) { return typeof x === 'number' && isFinite(x) ? x : null; };
    var deg = function (x) { return num(x) == null ? '' : Math.round(x) + '°'; };
    var n = s.now || {}, wind = n.wind || {};
    var w = {
      place: s.place || '', asOf: s.asOf || '', deg: deg, speed: s.speed || (s.unit === 'C' ? 'km/h' : 'mph'),
      now: { temp: num(n.temp), feels: num(n.feels), sky: n.sky || '', kind: skyKind(n.sky),
        wind: { speed: num(wind.speed), from: wind.from || '', gust: num(wind.gust) } },
      hours: (s.hours || []).filter(function (h) { return h && h.at; }).map(function (h) { return { at: h.at, temp: num(h.temp), rain: num(h.rain), sky: h.sky || '', kind: skyKind(h.sky) }; }),
      days: (s.days || []).filter(function (d) { return d && d.day; }).map(function (d) { return { day: d.day, hi: num(d.hi), lo: num(d.lo), rain: num(d.rain), sky: d.sky || '', kind: skyKind(d.sky) }; }),
      sun: s.sun && s.sun.rise && s.sun.set ? { rise: s.sun.rise, set: s.sun.set } : null
    };
    w.none = w.now.temp == null && !w.hours.length && !w.days.length;
    w.read = w.asOf ? 'As of ' + w.asOf : '';
    return w;
  }

  /* The kind of sky a source's words describe. */
  function skyKind(words) {
    var t = String(words || '').toLowerCase();
    if (/thunder|storm/.test(t)) { return 'storm'; }
    if (/snow|sleet|flurr/.test(t)) { return 'snow'; }
    if (/rain|shower|drizzle/.test(t)) { return 'rain'; }
    if (/fog|mist|haze/.test(t)) { return 'fog'; }
    if (/partly|mostly sunny|some cloud|few cloud/.test(t)) { return 'partly'; }
    if (/cloud|overcast/.test(t)) { return 'cloud'; }
    return t ? 'clear' : '';
  }

  /* An inked sky to draw beside the weather (ck.skyArt): a sun or a moon, clouds, rain, snow or a bolt, each piece edged in ink. */
  function skyArt(k, night) {
    var ink = 'stroke="#000" stroke-width="2.5"', out = '';
    var cloud = function (x, y, fill) {
      var parts = '<rect x="' + x + '" y="' + (y + 14) + '" width="54" height="20" rx="10"/><circle cx="' + (x + 20) + '" cy="' + (y + 16) + '" r="12"/><circle cx="' + (x + 36) + '" cy="' + (y + 14) + '" r="15"/>';
      return '<g fill="#000" stroke="#000" stroke-width="5">' + parts + '</g><g fill="' + fill + '">' + parts + '</g>';
    };
    var body = function (x, y) {
      if (night) { return '<path d="M' + (x + 6) + ' ' + (y - 16) + 'a17 17 0 1 0 14 26a14 14 0 1 1-14-26z" fill="#eef1ff" ' + ink + '/>'; }
      var rays = '';
      for (var a = 0; a < 360; a += 45) { rays += '<rect x="' + (x - 2.5) + '" y="' + (y - 27) + '" width="5" height="10" rx="2.5" transform="rotate(' + a + ' ' + x + ' ' + y + ')"/>'; }
      return '<g class="ck-turn" style="transform-origin:' + x + 'px ' + y + 'px"><g fill="#ffd36a" ' + ink + '>' + rays + '</g><circle cx="' + x + '" cy="' + y + '" r="14" fill="#ffd36a" ' + ink + '/></g>';
    };
    if (k === 'clear' || !k) { out = body(50, 38); }
    else if (k === 'partly') { out = body(62, 28) + cloud(14, 30, '#fff'); }
    else if (k === 'fog') { out = '<g fill="#c9cde0" ' + ink + '><rect x="14" y="22" width="72" height="9" rx="4.5"/><rect x="24" y="38" width="62" height="9" rx="4.5"/><rect x="14" y="54" width="56" height="9" rx="4.5"/></g>'; }
    else {
      out = cloud(22, 8, k === 'cloud' ? '#fff' : '#9aa0ad');
      if (k === 'rain') { for (var i = 0; i < 4; i++) { out += '<path class="ck-drop" style="animation-delay:-' + (i * 0.27).toFixed(2) + 's" d="M' + (32 + i * 12) + ' 54l-3 8a3.4 3.4 0 1 0 6 0z" fill="#8fc8ff" stroke="#000" stroke-width="1.5"/>'; } }
      if (k === 'snow') { for (var j = 0; j < 4; j++) { out += '<circle cx="' + (32 + j * 12) + '" cy="' + (60 + (j % 2) * 6) + '" r="3.5" fill="#fff" stroke="#000" stroke-width="1.5"/>'; } }
      if (k === 'storm') { out += '<path d="M52 48l-10 16h8l-4 12 14-18h-8l5-10z" fill="#ffd36a" ' + ink + ' stroke-linejoin="round"/>'; }
    }
    return '<svg class="ck-sky ck-plated" viewBox="0 0 100 80" aria-hidden="true">' + out + '</svg>';
  }

  /* When Muse has no source for what a widget shows, it says so in one line, with the one thing to do: add a connector
     that has it. It names the kind of data, never a connector. what reads after "no source for", as in "the 5-day forecast". */
  function needs(what) {
    return '<div class="ck-fill ck-needs"><p class="ck-sticker">Needs a source</p>' +
      '<p class="ck-title">Muse has no source for ' + esc(what) + '.</p>' +
      '<p class="ck-cue">Add a connector that has it, then ask again.</p></div>';
  }

  /* A word-sized line of numbers, as an SVG string. The last point is marked. */
  function spark(values) {
    var v = (values || []).filter(function (x) { return typeof x === 'number'; });
    if (v.length < 2) { return ''; }
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), span = (hi - lo) || 1;
    var pts = v.map(function (x, k) { return [(k / (v.length - 1)) * 64, 18 - ((x - lo) / span) * 16]; });
    var d = pts.map(function (p, k) { return (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var last = pts[pts.length - 1];
    return '<svg class="ck-spark" viewBox="0 0 64 20" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="2.2"/></svg>';
  }

  /* A status mark, read by its shape: waiting, ready, running, held, done, failed. */
  function mark(status) {
    var inner = {
      waiting: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1"/>',
      ready: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/>',
      running: '<circle class="ck-dot" cx="8" cy="8" r="6" fill="currentColor"/>',
      held: '<circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="4" fill="currentColor"/>',
      done: '<circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M4.8 8.3l2.2 2.2 4.2-4.6" fill="none" stroke="var(--ck-on-accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
      failed: '<defs><clipPath id="ck-c"><circle cx="8" cy="8" r="7"/></clipPath></defs><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><g clip-path="url(#ck-c)" stroke="currentColor" stroke-width="1.5"><path d="M-2 6l8-8M-2 12l14-14M2 16l14-14M8 16l8-8"/></g>'
    }[status] || '';
    return '<svg class="ck-mark ' + esc(status) + '" viewBox="0 0 16 16" role="img" aria-label="' + esc(status) + '">' + inner + '</svg>';
  }

  /* The time now. A seed with "at" (an ISO time) freezes it, so a preview or a gallery frame always shows the same moment. */
  function now() {
    var at = window.CK_SEED && window.CK_SEED.at;
    return at ? new Date(at) : new Date();
  }

  /* Call fn(now) right away, then on every whole step of ms (default a second), in time with the clock.
     It pauses while the widget is off screen and stops by itself when time is frozen. Returns stop(). */
  function tick(fn, ms) {
    ms = ms || 1000;
    var t = null, live = true;
    function run() {
      if (!live) { return; }
      fn(now());
      if (window.CK_SEED && window.CK_SEED.at) { return; }
      t = setTimeout(run, ms - (Date.now() % ms) + 5);
    }
    function vis() { clearTimeout(t); if (!document.hidden) { run(); } }
    document.addEventListener('visibilitychange', vis);
    run();
    return function stop() { live = false; clearTimeout(t); document.removeEventListener('visibilitychange', vis); };
  }

  /* When a glance's data was read, from the ckGlance its seed carries: { at, fresh, label }. Once asOf plus ttl has
     passed, the root dims (ck-old) and fn runs again, so the label can say the data is old. fn gets the same object. */
  function asOf(fn, root) {
    root = root || document.querySelector('.ck');
    var g = S.ckGlance || (window.CK_SEED && window.CK_SEED.ckGlance) || null;
    var t = null;
    function read() {
      if (!g || !g.asOf) { return { at: null, fresh: true, label: '' }; }
      var at = new Date(g.asOf), left = g.ttl ? at.getTime() + g.ttl * 1000 - now().getTime() : Infinity;
      var hm = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return { at: at, fresh: left > 0, left: left, label: (left > 0 ? 'As of ' : 'Old: as of ') + hm };
    }
    function run() {
      var r = read();
      if (root) { root.classList.toggle('ck-old', !r.fresh); }
      if (fn) { fn(r); }
      if (r.fresh && r.left !== Infinity && !(window.CK_SEED && window.CK_SEED.at)) { t = setTimeout(run, Math.min(r.left + 50, 2147483000)); }
      return r;
    }
    var first = run();
    first.stop = function () { clearTimeout(t); };
    return first;
  }

  /* The time in a place: its hour (0 to 23), minute, second, weekday and date. tz is a time zone such as "Asia/Tokyo";
     empty, or one the device does not know, reads the device's own time. Every clock face reads the time through it. */
  function clockTime(d, tz) {
    var o = { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short', day: 'numeric', month: 'short' }, p = {};
    if (tz) { o.timeZone = tz; }
    try { new Intl.DateTimeFormat('en-US', o).formatToParts(d).forEach(function (x) { p[x.type] = x.value; }); }
    catch (e) { return clockTime(d, ''); }
    return { h: +p.hour % 24, m: +p.minute, s: +p.second, weekday: p.weekday, day: +p.day, month: p.month };
  }

  /* A progress ring as an SVG string: part goes from 0 to 1. Size in px; the middle is left for a number. */
  function ring(part, size, width) {
    size = size || 160; width = width || 10;
    var r = (size - width) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, part || 0));
    return '<svg class="ck-ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--ck-line)" stroke-width="' + width + '"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--ck-accent)" stroke-width="' + width + '" stroke-linecap="round"' +
      ' stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - p)).toFixed(2) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
  }

  /* On the Charm, a list longer than the screen keeps the rows that fit and says the rest in one line, "and 2 more".
     The rest are never squeezed in or scrolled under a button; the person asks for them. Returns how many it set aside.
     The widget's square is what scrolls, so its own height is the screen's. */
  function more(rows) {
    if (!rows || innerWidth >= 260) { return 0; }
    var root = rows.closest('.ck') || document.scrollingElement, all = [].slice.call(rows.children), n = 0, line = document.createElement('p');
    line.className = 'ck-cue';
    rows.parentNode.insertBefore(line, rows.nextSibling);
    function say() { line.textContent = 'and ' + n + ' more'; line.style.display = n ? '' : 'none'; }
    say();
    while (root.scrollHeight > root.clientHeight + 1 && n < all.length - 1) { n++; all[all.length - n].style.display = 'none'; say(); }
    return n;
  }

  /* A big number stays on one line: when its text is wider than its line, as "1:13 AM" was on a Charm (2026-12-08), its
     type steps down until it fits, never below 24 px. It runs by itself on every change to the page. */
  function fit() {
    [].forEach.call(document.querySelectorAll('.ck-display'), function (el) {
      el.style.fontSize = '';
      /* A centred column sizes the number to its text, so the room is the parent's width, not the number's own. */
      var box = el.parentNode, cs = getComputedStyle(box);
      var room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (!room) { return; }
      var size = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > room + 1 && size > 24) { size -= 2; el.style.fontSize = size + 'px'; }
    });
  }
  if (typeof MutationObserver === 'function') {
    var fitting = 0;
    var watchFit = function () {
      new MutationObserver(function () {
        if (fitting) { return; }
        fitting = setTimeout(function () { fit(); fitting = 0; }, 0);
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
      fit();
      addEventListener('load', fit);
      addEventListener('resize', fit);
    };
    if (document.body) { watchFit(); } else { document.addEventListener('DOMContentLoaded', watchFit); }
  }

  return { state: state, set: set, on: on, turns: turns, money: money, buzz: buzz, pop: pop, wave: wave, rhythm: rhythm, carousel: carousel, deck: deck, check: check, esc: esc, weather: weather, skyKind: skyKind, skyArt: skyArt, needs: needs, spark: spark, mark: mark, now: now, asOf: asOf, clockTime: clockTime, tick: tick, ring: ring, more: more, fit: fit, feel: feel, dial: dial };
})();
