/* Runs in the page that shows a widget, in Chrome's host page and on the emulator alike, so both read the screen the
   same way. Written without the kit, since it measures the widget rather than being one. */
/* A kit widget scrolls inside its square, so that is what a shot scrolls; a widget without the kit scrolls its page. */
function scroller(doc) {
  var c = doc.querySelector('.ck');
  return c && c.scrollHeight > c.clientHeight + 1 ? c : doc.scrollingElement;
}

/* What the Charm's screen hides: anything the widget paints, text or a visible line or a fill short of the whole screen, past the screen's rounded
   edge or under the camera notch, in what shows whole: a row the list scrolls half off the screen, or into the bottom corners of a widget that scrolls, is read once it scrolls in; what stays pinned there is read where it sits. The screen is 233 px and the widget's box sits 4 px
   in; what shows of it is a superellipse of exponent 4.5 over the box. The notch is 55 px wide and 23.5 px deep at the top centre. ox and oy are where the widget's page starts on the
   screen, in CSS px. */
function clipped(doc, win, ox, oy) {
  var half = 116.5, out = [];
  var sc = scroller(doc), scrolls = sc.scrollHeight > sc.clientHeight + 1, el0 = null;
  var pinned = function (el) { for (; el && el !== doc.body; el = el.parentElement) { var p = win.getComputedStyle(el).position; if (p === 'sticky' || p === 'fixed') return true; } return false; };
  var hidden = function (x, y) {
    if (scrolls && y > win.innerHeight - 40 && !pinned(el0)) return false;
    var sx = ox + x, sy = oy + y;
    if (sy < 23.55 && Math.abs(sx - half) < 27.5) return true;
    return Math.pow(Math.abs(sx - half) / 112.5, 4.5) + Math.pow(Math.abs(sy - half) / 112.5, 4.5) > 1;
  };
  var shows = function (r) { return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= win.innerHeight && r.left >= 0 && r.right <= win.innerWidth; };
  var seenEl = function (el) { for (; el && el !== doc.body; el = el.parentElement) { var c = win.getComputedStyle(el); if (c.visibility === 'hidden' || c.opacity === '0' || c.display === 'none') return false; } return true; };
  var name = function (el) { return el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''); };
  /* A fill over the whole screen is a background, as the sky behind a face is: the screen's edge cuts its corners by design. */
  var wholeScreen = function (r) { return ox + r.left <= half - 111.5 && ox + r.right >= half + 111.5 && oy + r.top <= half - 111.5 && oy + r.bottom >= half + 111.5; };
  var add = function (what, el) { var k = what + ' ' + name(el); if (out.indexOf(k) < 0 && out.length < 6) out.push(k); };
  var walk = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT), t;
  while ((t = walk.nextNode())) {
    if (!t.nodeValue.trim() || !seenEl(t.parentElement)) continue;
    var range = doc.createRange(); range.selectNodeContents(t);
    var rs = range.getClientRects();
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i]; if (!shows(r)) continue; el0 = t.parentElement;
      var over = doc.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (over && !t.parentElement.contains(over) && !over.contains(t.parentElement)) continue;
      if (hidden(r.left, r.top) || hidden(r.right, r.top) || hidden(r.left, r.bottom) || hidden(r.right, r.bottom)) { add('text "' + t.nodeValue.trim().slice(0, 24) + '" in', t.parentElement); break; }
    }
  }
  doc.body.querySelectorAll('*').forEach(function (el) {
    var r = el.getBoundingClientRect(), H = win.innerHeight;
    if (!(r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && r.left >= 0 && r.right <= win.innerWidth) || !seenEl(el)) return;
    el0 = el;
    var cs = win.getComputedStyle(el), clear = /rgba\([^)]*,\s*0\)|transparent/, seen = function (w, c) { return parseFloat(w) > 0 && !clear.test(c); };
    var top = Math.max(r.top, 0), bottom = Math.min(r.bottom, H);
    if (seen(cs.borderTopWidth, cs.borderTopColor) && r.top >= 0 && (hidden(r.left + 2, r.top) || hidden(r.right - 2, r.top))) add('a line along the top of', el);
    else if (seen(cs.borderBottomWidth, cs.borderBottomColor) && r.bottom <= H && (hidden(r.left + 2, r.bottom) || hidden(r.right - 2, r.bottom))) add('a line along the bottom of', el);
    else if ((seen(cs.borderLeftWidth, cs.borderLeftColor) || seen(cs.borderRightWidth, cs.borderRightColor)) && (hidden(r.left, top + 2) || hidden(r.left, bottom - 2) || hidden(r.right, top + 2) || hidden(r.right, bottom - 2))) add('a line down the side of', el);
    else if (cs.backgroundColor && !clear.test(cs.backgroundColor) && !wholeScreen(r) && (hidden(r.left + 1, top + 1) || hidden(r.right - 1, top + 1) || hidden(r.left + 1, bottom - 1) || hidden(r.right - 1, bottom - 1))) add('the fill of', el);
  });
  return out;
}

