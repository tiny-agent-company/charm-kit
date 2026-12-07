// The theme Muse gives a widget, as measured in the Muse Android app (dark), and the frame CSS every page shares.
export const THEME = ':root{--hatch-widget-bg:transparent;--hatch-widget-surface:#1f1f1f;--hatch-widget-surface-muted:#050505;--hatch-widget-text:#f5f5f5;--hatch-widget-muted:rgba(242,247,255,.6);--hatch-widget-border:#1a1a1a;--hatch-widget-accent:#0074e8;--hatch-widget-on-accent:#fff;--hatch-widget-focus:#4c9bff;color-scheme:dark}html,body{margin:0;background:transparent;color:var(--hatch-widget-text);font-family:-apple-system,system-ui,Roboto,"Segoe UI",sans-serif;overflow:hidden}';

// One widget as a whole iframe document: Muse's theme, a stand-in state bridge, an optional seed, then the widget.
export function widgetDoc(html, seed, bridge) {
  const seedTag = seed ? '<script>var CK_SEED=' + JSON.stringify(seed).replace(/</g, '\\u003c') + ';</script>' : '';
  const stub = bridge || '<script>(function(){var s=null;window.hatchWidget={getState:function(d){return s?JSON.parse(JSON.stringify(s)):d;},setState:function(n){s=JSON.parse(JSON.stringify(n));}};})();</script>';
  return '<!doctype html><meta charset="utf-8"><style>' + THEME + '</style>' + stub + seedTag + html;
}
