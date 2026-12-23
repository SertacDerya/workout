// iOS-style building blocks: icons, haptics, navigation stacks, pages, lists, controls,
// sheets, action sheets, number fields and swipe-to-delete rows.
import { html, useState, useEffect, useLayoutEffect, useRef } from '../vendor/preact-htm-3.1.1.module.js';
import { createBus, useBus, dataBus } from './store.js';
import { Fmt } from './model.js';

let seq = 0;
const nextKey = () => `k${++seq}`;

// ---------- icons (SF Symbols look-alikes) ----------

const S = (d, w = 2) => html`<path d=${d} fill="none" stroke="currentColor" stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" />`;
const CUT = 'var(--cut)';

const ICONS = {
  dumbbell: () => html`${S('M7 6.5v11M17 6.5v11M3.8 9.5v5M20.2 9.5v5M7 12h10', 2.3)}`,
  history: () => html`${S('M4.2 13.2A8 8 0 1 0 6.3 6.3')}${S('M3.6 4.2v3.6h3.6')}${S('M12 8v4.2l2.8 1.8')}`,
  chart: () => html`${S('M3.5 20h17')}${S('M4.5 16l4.8-5 3.7 3 6.5-7')}${S('M15.2 6.8h4.3v4.3')}`,
  list: () => html`<rect x="3" y="4" width="18" height="16" rx="3.5" fill="none" stroke="currentColor" stroke-width="2" />${S('M7.5 9h9M7.5 12h9M7.5 15h5.5', 1.8)}`,
  back: () => S('M15 4.5L7.5 12l7.5 7.5', 2.6),
  chevron: () => S('M9.5 5.5L16 12l-6.5 6.5', 2.4),
  down: () => S('M6 9.5l6 6 6-6', 2.4),
  ellipsis: () => html`<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8" /><circle cx="7.8" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="16.2" cy="12" r="1.3" fill="currentColor" />`,
  plusCircle: () => html`<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8" />${S('M12 7.5v9M7.5 12h9', 1.9)}`,
  check: () => html`<circle cx="12" cy="12" r="10.5" fill="currentColor" />${html`<path d="M7.3 12.4l3.2 3.2 6.2-6.8" fill="none" stroke=${CUT} stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />`}`,
  circle: () => html`<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6" />`,
  timer: () => html`<circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" stroke-width="2" />${S('M12 13.5V9.8M10 3h4M18.2 6.6l1.3-1.3', 2)}`,
  xmark: () => S('M6.5 6.5l11 11M17.5 6.5l-11 11', 2.3),
  info: () => html`<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8" /><circle cx="12" cy="7.8" r="1.2" fill="currentColor" />${S('M12 11v6', 2)}`,
  trash: () => html`${S('M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l.9 13h9.2l.9-13M10 10.5v6M14 10.5v6', 1.8)}`,
  swap: () => html`${S('M7 4.5L3.8 7.7 7 10.9M3.8 7.7h13M17 13.1l3.2 3.2-3.2 3.2M20.2 16.3h-13', 1.9)}`,
  skip: () => html`<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8" />${S('M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4', 1.9)}`,
  sparkles: () => html`<path d="M10 3.5l1.6 4.4 4.4 1.6-4.4 1.6L10 15.5l-1.6-4.4L4 9.5l4.4-1.6zM17.5 13l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" fill="currentColor" />`,
  up: () => html`<circle cx="12" cy="12" r="10.5" fill="currentColor" />${html`<path d="M12 17V7.5M7.8 11.5L12 7.3l4.2 4.2" fill="none" stroke=${CUT} stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />`}`,
  same: () => html`<circle cx="12" cy="12" r="10.5" fill="currentColor" />${html`<path d="M7.5 10h9M7.5 14h9" fill="none" stroke=${CUT} stroke-width="2.3" stroke-linecap="round" />`}`,
  downCircle: () => html`<circle cx="12" cy="12" r="10.5" fill="currentColor" />${html`<path d="M12 7v9.5M7.8 12.5l4.2 4.2 4.2-4.2" fill="none" stroke=${CUT} stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />`}`,
  leaf: () => html`<circle cx="12" cy="12" r="10.5" fill="currentColor" />${html`<path d="M7.5 16.5c0-5.5 3.5-9 9-9 0 5.5-3.5 9-9 9zM7.5 16.5l5-5" fill="none" stroke=${CUT} stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />`}`,
  play: () => html`<circle cx="12" cy="12" r="11" fill="currentColor" />${html`<path d="M10 7.8v8.4l6.6-4.2z" fill=${CUT} />`}`,
  chevronDownCircle: () => html`<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8" />${S('M8 10.5l4 4 4-4', 2)}`,
  importIcon: () => html`${S('M12 3.5v11M7.8 10.5L12 14.7l4.2-4.2M5 14v4.5h14V14', 2)}`,
  exportIcon: () => html`${S('M12 14.5v-11M7.8 7.7L12 3.5l4.2 4.2M8 10.5H5.5v9.5h13v-9.5H16', 2)}`,
  doc: () => html`${S('M6.5 3.5h7l4 4v13h-11zM13.5 3.5v4h4', 1.8)}`,
  clipboard: () => html`${S('M8.5 5H6v15.5h12V5h-2.5M9 3.5h6v3H9z', 1.8)}`,
  copy: () => html`${S('M8.5 8.5h11v11h-11zM15.5 8.5v-4h-11v11h4', 1.8)}`,
  clock: () => html`<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8" />${S('M12 7v5l3.2 2', 1.9)}`,
  chartEmpty: () => html`${S('M4 4v16h16', 1.8)}${S('M7.5 15l4-4.5 3 2.5 4.5-6', 1.8)}`,
  flame: () => html`<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.8-8.3.4 2 1.6 3 2.7 3.3C12 6.6 13.4 4.3 15.2 3c-.4 3 1.2 5 2.2 6.6 1 1.6 1.6 3 1.6 4.9 0 3.9-3 6.5-7 6.5z" fill="currentColor" />`,
  bolt: () => html`<path d="M13.5 2.5L5.5 13.5h6l-1 8 8-11h-6z" fill="currentColor" />`,
};

export function Icon({ name, size = 22, class: cls = '' }) {
  const draw = ICONS[name];
  return html`<svg class=${`icon ${cls}`} width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true">${draw ? draw() : null}</svg>`;
}

export const TREND = {
  new: { icon: 'sparkles', color: 'purple' },
  up: { icon: 'up', color: 'green' },
  same: { icon: 'same', color: 'blue' },
  down: { icon: 'downCircle', color: 'orange' },
  deload: { icon: 'leaf', color: 'teal' },
};

// ---------- haptics ----------
// iOS Safari has no vibration API, but toggling a native <input switch> plays the system haptic.

let hapticLabel = null;
export function haptic() {
  try {
    if (navigator.vibrate) { navigator.vibrate(12); return; }
    if (!hapticLabel) {
      hapticLabel = document.createElement('label');
      hapticLabel.setAttribute('aria-hidden', 'true');
      hapticLabel.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      input.tabIndex = -1;
      hapticLabel.appendChild(input);
      document.body.appendChild(hapticLabel);
    }
    hapticLabel.click();
  } catch { /* no haptics */ }
}

// ---------- navigation ----------

export const TABS = ['today', 'history', 'progress', 'plan'];
export const nav = { tab: 'today', stacks: { today: [], history: [], progress: [], plan: [] }, scrollTop: {} };

export function push(name, params = {}) {
  nav.stacks[nav.tab].push({ key: nextKey(), name, params, entering: true });
  dataBus.emit();
}

export function pop() {
  const st = nav.stacks[nav.tab];
  const top = [...st].reverse().find((r) => !r.leaving);
  if (!top) return;
  top.leaving = true;
  dataBus.emit();
  setTimeout(() => removeRoute(nav.tab, top.key), 420);
}

function removeRoute(tab, key) {
  const st = nav.stacks[tab];
  const i = st.findIndex((r) => r.key === key);
  if (i >= 0) { st.splice(i, 1); dataBus.emit(); }
}

export function setTab(tab) {
  if (nav.tab === tab) {
    const st = nav.stacks[tab];
    if (st.length) {
      // Like iOS: tapping the current tab pops back to its root.
      st.forEach((r) => { r.leaving = true; });
      dataBus.emit();
      setTimeout(() => { nav.stacks[tab].length = 0; dataBus.emit(); }, 420);
    } else {
      document.querySelector(`[data-tab="${tab}"] .page-scroll`)?.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }
  haptic();
  nav.tab = tab;
  dataBus.emit();
}

/** One tab's push/pop stack, with the interactive edge-swipe back gesture. */
export function NavStack({ tab, root, routes, active }) {
  const ref = useRef();
  const stack = nav.stacks[tab];

  useEffect(() => {
    const el = ref.current;
    let g = null;
    const pages = () => [...el.querySelectorAll(':scope > .page-wrap')].filter((p) => !p.classList.contains('is-leaving'));
    const start = (e) => {
      const t = e.touches[0];
      if (t.clientX > 28 || nav.stacks[tab].filter((r) => !r.leaving).length === 0) return;
      const ps = pages();
      if (ps.length < 2) return;
      g = { x0: t.clientX, y0: t.clientY, dx: 0, t0: performance.now(), top: ps[ps.length - 1], under: ps[ps.length - 2], decided: false, horiz: false, w: el.clientWidth };
    };
    const move = (e) => {
      if (!g) return;
      const t = e.touches[0];
      const dx = t.clientX - g.x0, dy = t.clientY - g.y0;
      if (!g.decided) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        g.decided = true;
        g.horiz = dx > 0 && Math.abs(dx) > Math.abs(dy);
        if (!g.horiz) { g = null; return; }
        g.top.style.transition = 'none';
        g.under.style.transition = 'none';
        document.activeElement?.blur?.();
      }
      e.preventDefault();
      g.dx = Math.max(0, dx);
      const p = g.dx / g.w;
      g.top.style.transform = `translate3d(${g.dx}px,0,0)`;
      g.under.style.transform = `translate3d(${-30 * (1 - p)}%,0,0)`;
      g.under.style.setProperty('--dim', String(0.08 * (1 - p)));
    };
    const end = () => {
      if (!g || !g.horiz) { g = null; return; }
      const { top, under, w, dx, t0 } = g;
      const v = dx / Math.max(1, performance.now() - t0);
      const done = dx > w * 0.4 || (v > 0.45 && dx > 40);
      const ease = 'transform .32s cubic-bezier(.2,.8,.25,1)';
      top.style.transition = ease;
      under.style.transition = ease;
      top.style.transform = done ? 'translate3d(100%,0,0)' : 'translate3d(0,0,0)';
      under.style.transform = done ? 'translate3d(0,0,0)' : 'translate3d(-30%,0,0)';
      under.style.setProperty('--dim', done ? '0' : '0.08');
      g = null;
      setTimeout(() => {
        if (done) {
          const live = nav.stacks[tab].filter((r) => !r.leaving);
          const last = live[live.length - 1];
          if (last) removeRoute(tab, last.key);
        }
        setTimeout(() => {
          for (const p of [top, under]) { p.style.transition = ''; p.style.transform = ''; p.style.removeProperty('--dim'); }
        }, 60);
      }, 330);
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [tab]);

  const live = stack.filter((r) => !r.leaving);
  const all = [{ key: 'root', name: 'root' }, ...stack];
  const topLiveKey = live.length ? live[live.length - 1].key : 'root';
  const underKey = live.length ? (live.length > 1 ? live[live.length - 2].key : 'root') : null;

  return html`<div class="stack" ref=${ref} data-tab=${tab} hidden=${!active}>
    ${all.map((r) => {
      const isTop = r.key === topLiveKey;
      const cls = [
        'page-wrap',
        r.key === 'root' ? 'is-root' : '',
        r.entering ? 'is-entering' : '',
        r.leaving ? 'is-leaving' : '',
        r.key === underKey ? 'is-under' : '',
        !isTop && !r.leaving && r.key !== underKey ? 'is-buried' : '',
      ].join(' ');
      const onAnimEnd = (e) => { if (e.target === e.currentTarget) r.entering = false; };
      const body = r.key === 'root' ? root() : routes[r.name]?.(r.params);
      return html`<div key=${r.key} class=${cls} onAnimationEnd=${onAnimEnd}>${body}</div>`;
    })}
  </div>`;
}

// ---------- pages ----------

export function Page({ title, kicker, large = true, back, leading, trailing, children, class: cls = '', scrollRef }) {
  const [collapsed, setCollapsed] = useState(!large);
  const [scrolled, setScrolled] = useState(false);
  const onScroll = (e) => {
    const y = e.currentTarget.scrollTop;
    setCollapsed(!large || y > 42);
    setScrolled(y > (large ? 46 : 2));
  };
  return html`<div class=${`page ${cls}`}>
    <header class=${`navbar ${scrolled ? 'is-scrolled' : ''}`}>
      <div class="nb-side nb-leading">
        ${back != null ? html`<button class="nb-back" onClick=${pop} aria-label="Back"><${Icon} name="back" size=${22} /><span>${back}</span></button>` : leading}
      </div>
      <div class=${`nb-title ${collapsed ? '' : 'is-hidden'}`}>${title}</div>
      <div class="nb-side nb-trailing">${trailing}</div>
    </header>
    <div class="page-scroll" onScroll=${onScroll} ref=${scrollRef}>
      ${large && kicker ? html`<div class="large-kicker">${kicker}</div>` : null}
      ${large ? html`<h1 class="large-title">${title}</h1>` : null}
      ${children}
      <div class="page-end"></div>
    </div>
  </div>`;
}

export function Section({ header, footer, children, class: cls = '' }) {
  return html`<section class=${`sec ${cls}`}>
    ${header ? html`<div class="sec-h">${header}</div>` : null}
    <div class="sec-body">${children}</div>
    ${footer ? html`<div class="sec-f">${footer}</div>` : null}
  </section>`;
}

/** A tappable list row with optional chevron (NavigationLink look). */
export function LinkRow({ onClick, children, chevron = true, class: cls = '' }) {
  return html`<button class=${`row row-link ${cls}`} onClick=${onClick}>
    <div class="row-main">${children}</div>
    ${chevron ? html`<${Icon} name="chevron" size=${14} class="row-chevron" />` : null}
  </button>`;
}

export function KV({ label, value }) {
  return html`<div class="row kv"><span>${label}</span><span class="kv-v">${value}</span></div>`;
}

export function Badge({ text, color = 'accent' }) {
  return html`<span class=${`badge c-${color}`}>${text}</span>`;
}

export function Toggle({ checked, onChange, label }) {
  return html`<label class="row toggle-row">
    <span>${label}</span>
    <button type="button" role="switch" aria-checked=${checked ? 'true' : 'false'} class=${`switch ${checked ? 'on' : ''}`}
      onClick=${() => { haptic(); onChange(!checked); }}><span class="knob"></span></button>
  </label>`;
}

export function Segmented({ options, value, onChange, class: cls = '' }) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  return html`<div class=${`seg ${cls}`} style=${`--n:${options.length};--i:${i}`} role="tablist">
    <span class="seg-thumb"></span>
    ${options.map((o) => html`<button role="tab" aria-selected=${o.value === value} class=${`seg-btn ${o.value === value ? 'on' : ''}`}
      onClick=${() => { if (o.value !== value) { haptic(); onChange(o.value); } }}>${o.label}</button>`)}
  </div>`;
}

export function Stepper({ onMinus, onPlus, minusDisabled, plusDisabled }) {
  return html`<div class="stepper">
    <button disabled=${minusDisabled} onClick=${() => { haptic(); onMinus(); }} aria-label="Decrease">−</button>
    <span class="stepper-div"></span>
    <button disabled=${plusDisabled} onClick=${() => { haptic(); onPlus(); }} aria-label="Increase">+</button>
  </div>`;
}

export function EmptyState({ icon, title, text }) {
  return html`<div class="empty">
    <${Icon} name=${icon} size=${48} />
    <div class="empty-title">${title}</div>
    <div class="empty-text">${text}</div>
  </div>`;
}

// ---------- overlays: sheets, action sheets ----------

export const overlay = { sheets: [], dialogs: [] };
export const overlayBus = createBus();

export function openSheet(Component, props = {}) {
  const entry = { key: nextKey(), Component, props, closing: false };
  overlay.sheets.push(entry);
  overlayBus.emit();
  return () => closeSheet(entry.key);
}

export function closeSheet(key) {
  const e = key ? overlay.sheets.find((s) => s.key === key) : [...overlay.sheets].reverse().find((s) => !s.closing);
  if (!e || e.closing) return;
  document.activeElement?.blur?.();
  e.closing = true;
  overlayBus.emit();
  setTimeout(() => {
    overlay.sheets = overlay.sheets.filter((s) => s !== e);
    overlayBus.emit();
  }, 380);
}

/**
 * iOS action sheet / confirmation dialog.
 * actions: [{ label, role?: 'destructive'|'bold', onSelect }]
 */
export function actionSheet({ title, message, actions, cancel = 'Cancel', onCancel }) {
  document.activeElement?.blur?.();
  const entry = { key: nextKey(), title, message, actions, cancel, onCancel, closing: false };
  overlay.dialogs.push(entry);
  overlayBus.emit();
}

function closeDialog(entry, then) {
  if (entry.closing) return;
  entry.closing = true;
  overlayBus.emit();
  setTimeout(() => {
    overlay.dialogs = overlay.dialogs.filter((d) => d !== entry);
    overlayBus.emit();
  }, 300);
  // Let the dismissal start before the next thing (e.g. a second menu) appears.
  if (then) setTimeout(then, entry.actions.length ? 90 : 0);
}

function SheetView({ entry }) {
  const ref = useRef();
  const close = () => closeSheet(entry.key);
  useEffect(() => {
    const panel = ref.current;
    const handle = panel.querySelector('.sheet-drag');
    if (!handle) return;
    let g = null;
    const start = (e) => { g = { y0: e.touches[0].clientY, dy: 0, t0: performance.now() }; panel.style.transition = 'none'; };
    const move = (e) => {
      if (!g) return;
      g.dy = Math.max(0, e.touches[0].clientY - g.y0);
      if (g.dy > 0) e.preventDefault();
      panel.style.transform = `translate3d(0,${g.dy}px,0)`;
    };
    const end = () => {
      if (!g) return;
      const v = g.dy / Math.max(1, performance.now() - g.t0);
      panel.style.transition = '';
      panel.style.transform = '';
      if (g.dy > 140 || (v > 0.5 && g.dy > 30)) {
        panel.style.setProperty('--from', `${g.dy}px`);
        close();
      }
      g = null;
    };
    handle.addEventListener('touchstart', start, { passive: true });
    handle.addEventListener('touchmove', move, { passive: false });
    handle.addEventListener('touchend', end);
    return () => {
      handle.removeEventListener('touchstart', start);
      handle.removeEventListener('touchmove', move);
      handle.removeEventListener('touchend', end);
    };
  }, []);
  const C = entry.Component;
  return html`<div class=${`sheet-root ${entry.closing ? 'is-closing' : ''}`}>
    <div class="sheet-backdrop" onClick=${close}></div>
    <div class="sheet-panel" ref=${ref} role="dialog" aria-modal="true">
      <${C} ...${entry.props} close=${close} />
    </div>
  </div>`;
}

/** Page inside a sheet: grabber + inline nav bar + scroll area. */
export function SheetPage({ title, leading, trailing, children }) {
  const [scrolled, setScrolled] = useState(false);
  return html`<div class="sheet-page">
    <header class=${`navbar sheet-drag ${scrolled ? 'is-scrolled' : ''}`}>
      <div class="sheet-grabber"></div>
      <div class="nb-side nb-leading">${leading}</div>
      <div class="nb-title">${title}</div>
      <div class="nb-side nb-trailing">${trailing}</div>
    </header>
    <div class="page-scroll" onScroll=${(e) => setScrolled(e.currentTarget.scrollTop > 2)}>
      ${children}
      <div class="page-end"></div>
    </div>
  </div>`;
}

function DialogView({ entry }) {
  const cancel = () => closeDialog(entry, entry.onCancel);
  return html`<div class=${`as-root ${entry.closing ? 'is-closing' : ''}`}>
    <div class="as-backdrop" onClick=${cancel}></div>
    <div class="as-panel" role="dialog" aria-modal="true">
      <div class="as-group">
        ${entry.title || entry.message ? html`<div class="as-head">
          ${entry.title ? html`<div class="as-title">${entry.title}</div>` : null}
          ${entry.message ? html`<div class="as-msg">${entry.message}</div>` : null}
        </div>` : null}
        ${entry.actions.map((a) => html`<button class=${`as-btn ${a.role || ''} ${a.checked ? 'is-checked' : ''}`}
          onClick=${() => { haptic(); closeDialog(entry, a.onSelect); }}>
          ${a.checked ? html`<span class="as-check">✓</span>` : null}${a.label}</button>`)}
      </div>
      <button class="as-btn as-cancel" onClick=${cancel}>${entry.cancel}</button>
    </div>
  </div>`;
}

export function Overlays() {
  useBus(overlayBus);
  const sheetOpen = overlay.sheets.some((s) => !s.closing);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('sheet-open', sheetOpen);
  }, [sheetOpen]);
  return html`
    ${overlay.sheets.map((s) => html`<${SheetView} key=${s.key} entry=${s} />`)}
    ${overlay.dialogs.map((d) => html`<${DialogView} key=${d.key} entry=${d} />`)}
  `;
}

// ---------- number field + keyboard accessory ----------

export const kbd = { target: null };
export const kbdBus = createBus();

/** Text field bound to an optional number that doesn't fight you while you type "72.". */
export function NumberField({ value, onChange, placeholder, decimal = true, increment = 2.5, adjustable = false, class: cls = '' }) {
  const fmt = (v) => (v == null ? '' : decimal ? Fmt.weight(v) : String(Math.round(v)));
  const [text, setText] = useState(fmt(value));
  const focused = useRef(false);
  const latest = useRef({});
  latest.current = { value, onChange, increment };
  const token = useRef({});

  const parse = (s) => {
    const t = s.replace(',', '.').trim();
    if (t === '') return focused.current ? (value ?? null) : null;
    const n = Number(t);
    return Number.isFinite(n) ? n : undefined;
  };

  useEffect(() => {
    const p = parse(text);
    if (p !== (value ?? null)) setText(fmt(value));
  }, [value]);

  const onFocus = (e) => {
    focused.current = true;
    // Select-all feel: clear on focus so typing replaces the prefilled value; restored if left empty.
    setText('');
    kbd.target = {
      token: token.current,
      el: e.currentTarget,
      adjust: adjustable ? (dir) => {
        const { value: v, onChange: oc, increment: inc } = latest.current;
        const step = inc > 0 ? inc : 2.5;
        oc(Math.max(0, Math.round(((v ?? 0) + dir * step) * 1000) / 1000));
        haptic();
      } : null,
    };
    kbdBus.emit();
  };
  const onBlur = () => {
    focused.current = false;
    setText((t) => (t.trim() === '' ? fmt(latest.current.value) : t));
    setTimeout(() => {
      if (kbd.target?.token === token.current) { kbd.target = null; kbdBus.emit(); }
      // iOS sometimes leaves the page shifted after the keyboard closes.
      if (!document.activeElement || document.activeElement === document.body) window.scrollTo(0, 0);
    }, 60);
  };
  const onInput = (e) => {
    const t = e.currentTarget.value;
    setText(t);
    const p = parse(t);
    if (p !== undefined && p !== (value ?? null)) onChange(p);
  };

  return html`<input class=${`numfield ${cls}`} type="text" inputmode=${decimal ? 'decimal' : 'numeric'}
    pattern=${decimal ? null : '[0-9]*'} enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false"
    value=${text} placeholder=${value == null ? placeholder : fmt(value)}
    onFocus=${onFocus} onBlur=${onBlur} onInput=${onInput}
    onKeyDown=${(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />`;
}

/** −/+ bar that floats just above the on-screen keyboard while a weight field is focused. */
export function KeyboardBar() {
  useBus(kbdBus);
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const f = () => setBottom(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener('resize', f);
    vv.addEventListener('scroll', f);
    f();
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); };
  }, []);
  const t = kbd.target;
  if (!t) return null;
  const keep = (e) => e.preventDefault(); // don't steal focus from the field
  return html`<div class="kbd-bar" style=${`bottom:${bottom}px`} onPointerDown=${keep} onMouseDown=${keep}>
    ${t.adjust ? html`
      <button class="kbd-btn" onClick=${() => t.adjust(-1)} aria-label="Decrease weight">−</button>
      <button class="kbd-btn" onClick=${() => t.adjust(1)} aria-label="Increase weight">+</button>` : null}
    <span class="kbd-spacer"></span>
    <button class="kbd-done" onClick=${() => t.el?.blur()}>Done</button>
  </div>`;
}

// ---------- swipe-to-delete row ----------

export function SwipeRow({ onDelete, children, class: cls = '', deleteLabel = 'Delete' }) {
  const ref = useRef();
  const onDeleteRef = useRef(onDelete);
  onDeleteRef.current = onDelete;
  useEffect(() => {
    const wrap = ref.current;
    const content = wrap.querySelector('.swipe-content');
    const action = wrap.querySelector('.swipe-action');
    const OPEN = 88;
    let g = null;
    let offset = 0;
    const set = (x, animate) => {
      offset = x;
      content.style.transition = animate ? 'transform .3s cubic-bezier(.2,.8,.25,1)' : 'none';
      action.style.transition = animate ? 'width .3s cubic-bezier(.2,.8,.25,1)' : 'none';
      content.style.transform = x ? `translate3d(${x}px,0,0)` : '';
      action.style.width = `${Math.max(0, -x)}px`;
      wrap.classList.toggle('is-open', x < 0);
    };
    const start = (e) => {
      const t = e.touches[0];
      if (t.clientX < 28) return; // leave the screen edge to the back gesture
      g = { x0: t.clientX, y0: t.clientY, base: offset, decided: false, horiz: false };
    };
    const move = (e) => {
      if (!g) return;
      const t = e.touches[0];
      const dx = t.clientX - g.x0, dy = t.clientY - g.y0;
      if (!g.decided) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        g.decided = true;
        g.horiz = Math.abs(dx) > Math.abs(dy) * 1.2;
        if (!g.horiz) { g = null; return; }
        document.activeElement?.blur?.();
      }
      e.preventDefault();
      let x = g.base + dx;
      if (x > 0) x = x / 4;
      set(x, false);
    };
    const end = () => {
      if (!g) return;
      const w = wrap.clientWidth;
      if (g.horiz) {
        if (offset < -w * 0.55) { // full swipe
          set(-w, true);
          haptic();
          setTimeout(() => { onDeleteRef.current(); }, 220);
        } else if (offset < -OPEN / 2) set(-OPEN, true);
        else set(0, true);
      }
      g = null;
    };
    const tapWhileOpen = (e) => {
      if (offset < 0 && !e.target.closest('.swipe-action')) { e.stopPropagation(); e.preventDefault(); set(0, true); }
    };
    wrap.addEventListener('touchstart', start, { passive: true });
    wrap.addEventListener('touchmove', move, { passive: false });
    wrap.addEventListener('touchend', end);
    wrap.addEventListener('touchcancel', end);
    content.addEventListener('click', tapWhileOpen, true);
    wrap._close = () => set(0, true);
    return () => {
      wrap.removeEventListener('touchstart', start);
      wrap.removeEventListener('touchmove', move);
      wrap.removeEventListener('touchend', end);
      wrap.removeEventListener('touchcancel', end);
      content.removeEventListener('click', tapWhileOpen, true);
    };
  }, []);
  return html`<div class=${`swipe ${cls}`} ref=${ref}>
    <button class="swipe-action" onClick=${() => { haptic(); onDeleteRef.current(); }} aria-label=${deleteLabel}><span>${deleteLabel}</span></button>
    <div class="swipe-content">${children}</div>
  </div>`;
}

// ---------- misc ----------

/** Keeps something mounted for its exit animation. */
export function usePresence(show, ms = 400) {
  const [mounted, setMounted] = useState(show);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (show) { setMounted(true); setLeaving(false); return; }
    if (!mounted) return;
    setLeaving(true);
    const t = setTimeout(() => { setMounted(false); setLeaving(false); }, ms);
    return () => clearTimeout(t);
  }, [show]);
  return { mounted: mounted || show, leaving: !show && mounted };
}

export function Disclosure({ label, open, onToggle, children }) {
  return html`
    <button class=${`row row-link disclosure ${open ? 'is-open' : ''}`} onClick=${onToggle}>
      <div class="row-main">${label}</div>
      <${Icon} name="chevron" size=${14} class="row-chevron disc-chevron" />
    </button>
    ${open ? children : null}`;
}

let toastTimer = null;
export const toast = { text: null };
export const toastBus = createBus();
export function showToast(text) {
  toast.text = text;
  toastBus.emit();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.text = null; toastBus.emit(); }, 2200);
}
export function Toast() {
  useBus(toastBus);
  return toast.text ? html`<div class="toast" role="status">${toast.text}</div>` : null;
}
