// The theme Muse gives a widget, as measured in the Muse Android app (dark), and the frame CSS every page shares.
export const THEME = ':root{--hatch-widget-bg:transparent;--hatch-widget-surface:#1f1f1f;--hatch-widget-surface-muted:#050505;--hatch-widget-text:#f5f5f5;--hatch-widget-muted:rgba(242,247,255,.6);--hatch-widget-border:#1a1a1a;--hatch-widget-accent:#0074e8;--hatch-widget-on-accent:#fff;--hatch-widget-focus:#4c9bff;color-scheme:dark}html,body{margin:0;background:transparent;color:var(--hatch-widget-text);font-family:-apple-system,system-ui,Roboto,"Segoe UI",sans-serif;overflow:hidden}';

// One widget as a whole iframe document: Muse's theme, a stand-in state bridge, an optional seed, then the widget.
// On the Charm the widget scrolls inside its own 225 px box, so its document scrolls, with no bar showing.
export const CHARM_SCROLL = 'html{overflow-y:auto;scrollbar-width:none}html::-webkit-scrollbar{display:none}body{overflow:visible}';

export function widgetDoc(html, seed, bridge, device) {
  const seedTag = seed ? '<script>var CK_SEED=' + JSON.stringify(seed).replace(/</g, '\\u003c') + ';</script>' : '';
  const stub = bridge || '<script>(function(){var s=null;window.hatchWidget={getState:function(d){return s?JSON.parse(JSON.stringify(s)):d;},setState:function(n){s=JSON.parse(JSON.stringify(n));}};})();</script>';
  return '<!doctype html><meta charset="utf-8"><style>' + THEME + (device === 'phone' ? '' : CHARM_SCROLL) + '</style>' + stub + seedTag + html;
}

// The Charm's screen is 233 by 233 CSS px at a pixel ratio of 2, and a widget gets 225 by 225 of it, 4 px in from each side
// (examples/probe.html on a Charm, 2026-12-07). Its shape comes from a straight-down photo of a lit device: one superellipse
// with exponent 3.5, which CSS draws as corner-shape:superellipse(1.8) at a 50% radius, or as a 31.5% round radius where
// corner-shape is missing (both cover the photo's screen at 99.3%). The notch is traced from the same photo, scaled to the
// screen: 51 px wide with its flared shoulders and 21 px deep. A hairline traces the edge and the notch, so the shape reads on black.
export const NOTCH = '<svg class="notch" viewBox="0 0 65.4 28" aria-hidden="true"><path d="M0.0 0.0L1.5 0.5L3.0 1.2L4.5 2.2L5.9 4.2L7.4 7.2L8.9 10.9L10.4 14.0L11.9 16.4L13.4 18.3L14.9 19.9L16.4 21.2L17.8 22.3L19.3 23.3L20.8 24.1L22.3 24.8L23.8 25.5L25.3 26.0L26.8 26.4L28.2 26.7L29.7 26.9L31.2 27.2L32.7 27.2L34.2 27.2L35.7 26.9L37.2 26.7L38.6 26.4L40.1 26.0L41.6 25.5L43.1 24.8L44.6 24.1L46.1 23.3L47.6 22.3L49.1 21.2L50.5 19.9L52.0 18.3L53.5 16.4L55.0 14.0L56.5 10.9L58.0 7.2L59.5 4.2L60.9 2.2L62.4 1.2L63.9 0.5L65.4 0.0Z" fill="#000"/><path d="M0.0 0.0L1.5 0.5L3.0 1.2L4.5 2.2L5.9 4.2L7.4 7.2L8.9 10.9L10.4 14.0L11.9 16.4L13.4 18.3L14.9 19.9L16.4 21.2L17.8 22.3L19.3 23.3L20.8 24.1L22.3 24.8L23.8 25.5L25.3 26.0L26.8 26.4L28.2 26.7L29.7 26.9L31.2 27.2L32.7 27.2L34.2 27.2L35.7 26.9L37.2 26.7L38.6 26.4L40.1 26.0L41.6 25.5L43.1 24.8L44.6 24.1L46.1 23.3L47.6 22.3L49.1 21.2L50.5 19.9L52.0 18.3L53.5 16.4L55.0 14.0L56.5 10.9L58.0 7.2L59.5 4.2L60.9 2.2L62.4 1.2L63.9 0.5L65.4 0.0" fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".8"/><circle cx="32.7" cy="13" r="6.5" fill="#151515"/><circle cx="32.7" cy="13" r="2.6" fill="#262a33"/></svg>';
export const FRAME_CSS = `
  .device{background:#000;position:relative;overflow:hidden}
  .device.charm{width:233px;height:233px;border-radius:31.5%;box-shadow:0 0 0 8px #0b0b0b,0 0 0 18px #232323,0 0 0 19px #3d3d3d}
  @supports (corner-shape:superellipse(1.8)){.device.charm{border-radius:50%;corner-shape:superellipse(1.8)}}
  .device.phone{width:360px;border-radius:24px;box-shadow:0 0 0 8px #0b0b0b,0 0 0 18px #232323,0 0 0 19px #3d3d3d}
  .device.charm::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.13);pointer-events:none;z-index:3}
  @supports (corner-shape:superellipse(1.8)){.device.charm::after{corner-shape:superellipse(1.8)}}
  .device.charm .chat.bleed{padding:0!important;justify-content:flex-start!important}
  .device .notch{display:none}
  .device.charm .notch{display:block;position:absolute;left:50%;top:0;width:50.8px;height:21.7px;transform:translateX(-50%);z-index:2;pointer-events:none}
`;
