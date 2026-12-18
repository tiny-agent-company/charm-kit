/* Runs first in the page that shows a widget, before any of the widget's scripts, in Chrome's host page and on the
   emulator alike: it writes down what goes wrong, so charm-kit shot and flow can say so. An error is anything the widget
   throws, a promise it lets fail, an image or file it cannot load, or a console.error; a warning is a console.warn. A
   page may set CK_LOG_SINK first to hear each one as it happens. Written without the kit, since it watches the widget. */
(function () {
  var log = window.CK_LOG = { errors: [], warnings: [] };
  function add(kind, text) {
    text = String(text).replace(/\s+/g, ' ').trim().slice(0, 300);
    var list = log[kind];
    if (list.length >= 20 || list.indexOf(text) >= 0) return;
    list.push(text);
    if (window.CK_LOG_SINK) { try { window.CK_LOG_SINK(kind, text); } catch (e) {} }
  }
  function words(args) {
    return Array.prototype.map.call(args, function (a) {
      if (a instanceof Error) return a.name + ': ' + a.message;
      if (a && typeof a === 'object') { try { return JSON.stringify(a); } catch (e) {} }
      return String(a);
    }).join(' ');
  }
  [['error', 'errors', 'logged an error: '], ['warn', 'warnings', 'logged a warning: ']].forEach(function (k) {
    var plain = console[k[0]];
    console[k[0]] = function () { add(k[1], k[2] + words(arguments)); return plain.apply(console, arguments); };
  });
  addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && t.tagName) add('errors', 'could not load the ' + t.tagName.toLowerCase() + ' ' + (t.currentSrc || t.src || t.href || ''));
    else add('errors', 'threw ' + (e.error && e.error.name ? e.error.name + ': ' + e.error.message : e.message));
  }, true);
  addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    add('errors', 'let a promise fail: ' + (r && r.message ? r.message : String(r)));
  });
})();
