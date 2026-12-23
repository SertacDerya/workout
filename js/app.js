import { html, render, useRef } from '../vendor/preact-htm-3.1.1.module.js';
import { state, dataBus, useBus } from './store.js';
import { NavStack, nav, setTab, TABS, Icon, Overlays, KeyboardBar, Toast, usePresence } from './ui.js';
import { TodayView } from './views/today.js';
import { SessionView } from './views/session.js';
import { HistoryView, SessionDetailView } from './views/history.js';
import { ProgressView, ExerciseProgressView } from './views/progress.js';
import { PlanView, DayDetailView, RationaleView } from './views/plan.js';

const ROOTS = {
  today: () => html`<${TodayView} />`,
  history: () => html`<${HistoryView} />`,
  progress: () => html`<${ProgressView} />`,
  plan: () => html`<${PlanView} />`,
};

const ROUTES = {
  session: (p) => html`<${SessionDetailView} id=${p.id} />`,
  exercise: (p) => html`<${ExerciseProgressView} exKey=${p.key} />`,
  day: (p) => html`<${DayDetailView} id=${p.id} block=${p.block} />`,
  rationale: () => html`<${RationaleView} />`,
};

const TAB_META = {
  today: { label: 'Today', icon: 'dumbbell' },
  history: { label: 'History', icon: 'history' },
  progress: { label: 'Progress', icon: 'chart' },
  plan: { label: 'Plan', icon: 'list' },
};

function TabBar() {
  return html`<nav class="tabbar" role="tablist">
    ${TABS.map((t) => html`<button role="tab" aria-selected=${nav.tab === t} class=${`tab ${nav.tab === t ? 'on' : ''}`}
      onClick=${() => setTab(t)}>
      <${Icon} name=${TAB_META[t].icon} size=${26} />
      <span>${TAB_META[t].label}</span>
    </button>`)}
  </nav>`;
}

function App() {
  useBus(dataBus);
  const showCover = !!state.active && !state.minimised;
  const { mounted, leaving } = usePresence(showCover, 420);
  // Keep rendering the last session while the cover slides away.
  const lastSession = useRef(null);
  if (state.active) lastSession.current = state.active;

  return html`
    <div id="shell">
      ${TABS.map((t) => html`<${NavStack} key=${t} tab=${t} active=${nav.tab === t} root=${ROOTS[t]} routes=${ROUTES} />`)}
      <${TabBar} />
    </div>
    ${mounted && lastSession.current ? html`<${SessionView} session=${state.active || lastSession.current} leaving=${leaving} />` : null}
    <${Overlays} />
    <${KeyboardBar} />
    <${Toast} />
  `;
}

render(html`<${App} />`, document.getElementById('app'));

// :active styles on iOS need a touch listener somewhere.
document.addEventListener('touchstart', () => {}, { passive: true });

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
