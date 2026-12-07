// The theme Muse gives a widget, as measured in the Muse Android app (dark), and the frame CSS every page shares.
export const THEME = ':root{--hatch-widget-bg:transparent;--hatch-widget-surface:#1f1f1f;--hatch-widget-surface-muted:#050505;--hatch-widget-text:#f5f5f5;--hatch-widget-muted:rgba(242,247,255,.6);--hatch-widget-border:#1a1a1a;--hatch-widget-accent:#0074e8;--hatch-widget-on-accent:#fff;--hatch-widget-focus:#4c9bff;color-scheme:dark}html,body{margin:0;background:transparent;color:var(--hatch-widget-text);font-family:-apple-system,system-ui,Roboto,"Segoe UI",sans-serif;overflow:hidden}';

// One widget as a whole iframe document: Muse's theme, a stand-in state bridge, an optional seed, then the widget.
export function widgetDoc(html, seed, bridge, device) {
  const seedTag = seed ? '<script>var CK_SEED=' + JSON.stringify(seed).replace(/</g, '\\u003c') + ';</script>' : '';
  const stub = bridge || '<script>(function(){var s=null;window.hatchWidget={getState:function(d){return s?JSON.parse(JSON.stringify(s)):d;},setState:function(n){s=JSON.parse(JSON.stringify(n));}};})();</script>';
  const on = device === 'charm' ? '<script>document.documentElement.classList.add("ck-on-charm");</script>' : '';
  return '<!doctype html><meta charset="utf-8"><style>' + THEME + '</style>' + on + stub + seedTag + html;
}

// The Charm's screen, traced from a photo of a lit device (2026-12-07): a rounded square with continuous corners,
// like an app icon, and a camera notch cut into the top centre, about 17% of the width and 9% deep.
// Muse keeps its content below the notch, so a widget starts 30 px down; a field (ck-field) fills the whole screen, notch and all.
// A hairline traces the screen's edge and the notch, so the shape still reads where the OLED is black.
export const NOTCH = '<svg class="notch" viewBox="0 0 52 27" aria-hidden="true"><path d="M0 0H52Q46 0 46 6A20 21 0 0 1 6 6Q6 0 0 0Z" fill="#000"/><path d="M52 0Q46 0 46 6A20 21 0 0 1 6 6Q6 0 0 0" fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".8"/><circle cx="26" cy="11" r="6" fill="#151515"/><circle cx="26" cy="11" r="2.4" fill="#262a33"/></svg>';
export const FRAME_CSS = `
  .device{background:#000;position:relative;overflow:hidden}
  .device.charm{width:300px;height:300px;border-radius:22%;box-shadow:0 0 0 8px #0b0b0b,0 0 0 18px #232323,0 0 0 19px #3d3d3d}
  @supports (corner-shape:superellipse(1.4)){.device.charm{border-radius:34%;corner-shape:superellipse(1.4)}}
  .device.phone{width:360px;border-radius:24px;box-shadow:0 0 0 8px #0b0b0b,0 0 0 18px #232323,0 0 0 19px #3d3d3d}
  .device.charm::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.13);pointer-events:none;z-index:3}
  @supports (corner-shape:superellipse(1.4)){.device.charm::after{corner-shape:superellipse(1.4)}}
  .device.charm .chat.bleed{padding:0!important;justify-content:flex-start!important}
  .device .notch{display:none}
  .device.charm .notch{display:block;position:absolute;left:50%;top:0;width:52px;height:27px;transform:translateX(-50%);z-index:2;pointer-events:none}
`;
