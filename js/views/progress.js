import { html, useState, useRef, useLayoutEffect } from '../../vendor/preact-htm-3.1.1.module.js';
import { state } from '../store.js';
import { Fmt, doneSets, e1rm } from '../model.js';
import { Page, Section, LinkRow, KV, EmptyState, push, haptic } from '../ui.js';

const MAIN_LIFTS = ['incline-bench', 'weighted-pullup', 'back-squat', 'flat-bench', 'rdl'];

function items() {
  const map = new Map();
  for (const s of state.history) {
    for (const ex of s.exercises) {
      if (!doneSets(ex).length) continue;
      const prev = map.get(ex.key);
      map.set(ex.key, { key: ex.key, name: ex.name, kind: ex.kind, count: (prev?.count || 0) + 1, lastDate: s.date });
    }
  }
  return [...map.values()].sort((a, b) => new Date(b.lastDate) - new Date(a.lastDate));
}

export function ProgressView() {
  const all = items();
  const main = all.filter((i) => MAIN_LIFTS.includes(i.key));
  const rest = all.filter((i) => !MAIN_LIFTS.includes(i.key));
  const link = (i) => html`<${LinkRow} key=${i.key} onClick=${() => push('exercise', { key: i.key })}>
    <div>${i.name}</div>
    <div class="caption secondary">${i.count} session${i.count === 1 ? '' : 's'} · last ${Fmt.day(i.lastDate)}</div>
  </${LinkRow}>`;

  return html`<${Page} title="Progress">
    ${all.length === 0
      ? html`<${EmptyState} icon="chartEmpty" title="Nothing to chart yet" text="Log a few workouts and your lifts appear here." />`
      : html`
        ${main.length ? html`<${Section} header="Main lifts">${main.map(link)}</${Section}>` : null}
        ${rest.length ? html`<${Section} header="Everything else">${rest.map(link)}</${Section}>` : null}`}
  </${Page}>`;
}

const METRIC = {
  weighted: 'Estimated 1RM (kg)',
  bodyweight: 'Best set (added kg, e1RM)',
  reps: 'Total reps',
  timed: 'Longest hold (s)',
};

export function ExerciseProgressView({ exKey }) {
  const entries = state.history
    .map((s) => ({ s, ex: s.exercises.find((e) => e.key === exKey && doneSets(e).length) }))
    .filter((x) => x.ex);
  const kind = entries[entries.length - 1]?.ex.kind || 'weighted';
  const name = entries[entries.length - 1]?.ex.name || exKey;

  const points = entries.map(({ s, ex }) => {
    const done = doneSets(ex);
    let value;
    if (kind === 'weighted' || kind === 'bodyweight') value = Math.max(0, ...done.map((x) => e1rm(x.weight ?? 0, x.reps ?? 0)));
    else if (kind === 'reps') value = done.reduce((n, x) => n + (x.reps ?? 0), 0);
    else value = Math.max(0, ...done.map((x) => x.durationSec ?? 0));
    const best = done.reduce((b, x) => (!b || e1rm(x.weight ?? 0, x.reps ?? 0) > e1rm(b.weight ?? 0, b.reps ?? 0) ? x : b), null);
    return { date: new Date(s.date), value, top: best ? Fmt.set(best, ex.kind) : '', dayId: s.dayId };
  });
  const best = points.reduce((b, p) => (!b || p.value > b.value ? p : b), null);

  return html`<${Page} title=${name} large=${false} back="Progress">
    <div class="nb-spacer"></div>
    <${Section} header=${METRIC[kind]}>
      <div class="row chart-row">
        ${points.length >= 2
          ? html`<${Chart} points=${points} />`
          : html`<div class="secondary">Needs at least two sessions to draw a trend.</div>`}
      </div>
      ${best && best.value > 0 ? html`<${KV} label="Best"
        value=${`${Fmt.weight(Math.round(best.value * 10) / 10)} · ${best.top} on ${Fmt.day(best.date)}`} />` : null}
    </${Section}>
    <${Section} header="Sessions">
      ${[...entries].reverse().map(({ s, ex }) => html`<div class="row" key=${s.id}>
        <div class="subhead bold">${Fmt.day(s.date)} · ${s.title}</div>
        <div class="caption mono secondary">${Fmt.summary(ex)}</div>
      </div>`)}
    </${Section}>
  </${Page}>`;
}

// ---------- line chart (monotone curve, points coloured by workout day) ----------

const DAY_COLOR = { A: 'var(--blue)', B: 'var(--green)', C: 'var(--orange)' };

function niceTicks(min, max, count = 4) {
  const span = max - min || 1;
  const raw = span / (count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

/** Fritsch–Carlson monotone cubic through the points, as an SVG path. */
function monotonePath(pts) {
  const n = pts.length;
  if (n < 2) return '';
  const dx = [], dy = [], m = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    dy.push(pts[i + 1][1] - pts[i][1]);
    m.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
  }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

function Chart({ points }) {
  const ref = useRef();
  const [width, setWidth] = useState(320);
  const [sel, setSel] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth || 320));
    ro.observe(el);
    setWidth(el.clientWidth || 320);
    return () => ro.disconnect();
  }, []);

  const H = 220, padL = 4, padR = 40, padT = 14, padB = 24;
  const vals = points.map((p) => p.value);
  const ticks = niceTicks(Math.min(...vals), Math.max(...vals));
  const yMin = ticks[0], yMax = ticks[ticks.length - 1];
  const t0 = +points[0].date, t1 = +points[points.length - 1].date;
  const x = (d) => padL + ((+d - t0) / Math.max(1, t1 - t0)) * (width - padL - padR);
  const y = (v) => padT + (1 - (v - yMin) / Math.max(1e-9, yMax - yMin)) * (H - padT - padB);
  const xy = points.map((p) => [x(p.date), y(p.value)]);
  const days = [...new Set(points.map((p) => p.dayId))].sort();
  const xLabels = points.length > 2 ? [points[0], points[Math.floor((points.length - 1) / 2)], points[points.length - 1]] : points;

  const pick = (e) => {
    const r = ref.current.getBoundingClientRect();
    const px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    let bi = 0;
    xy.forEach(([cx], i) => { if (Math.abs(cx - px) < Math.abs(xy[bi][0] - px)) bi = i; });
    if (bi !== sel) { setSel(bi); haptic(); }
  };
  const p = sel != null ? points[sel] : null;

  return html`<div class="chart" ref=${ref}>
    <div class="chart-readout">
      ${p ? html`<span class="headline mono-digits">${Fmt.weight(Math.round(p.value * 10) / 10)}</span>
        <span class="caption secondary"> ${p.top ? `${p.top} · ` : ''}${Fmt.day(p.date)} · ${p.dayId}</span>`
        : html`<span class="caption secondary">Touch the chart to inspect a session</span>`}
    </div>
    <svg width=${width} height=${H} onPointerDown=${pick} onPointerMove=${(e) => { if (e.buttons || e.pointerType === 'touch') pick(e); }}
      onPointerLeave=${() => setSel(null)} style="touch-action: pan-y">
      ${ticks.map((v) => html`<g>
        <line x1=${padL} x2=${width - padR + 6} y1=${y(v)} y2=${y(v)} class="grid" />
        <text x=${width - padR + 10} y=${y(v) + 4} class="axis">${Fmt.weight(v)}</text>
      </g>`)}
      ${xLabels.map((pt, i) => html`<text x=${x(pt.date)} y=${H - 6} class="axis"
        text-anchor=${i === 0 ? 'start' : i === xLabels.length - 1 ? 'end' : 'middle'}>${Fmt.short(pt.date)}</text>`)}
      <path d=${monotonePath(xy)} class="line" />
      ${p ? html`<line x1=${xy[sel][0]} x2=${xy[sel][0]} y1=${padT - 6} y2=${H - padB} class="rule" />` : null}
      ${xy.map(([cx, cy], i) => html`<circle cx=${cx} cy=${cy} r=${sel === i ? 6 : 4}
        style=${`fill:${DAY_COLOR[points[i].dayId] || 'var(--purple)'}`} class="dot" />`)}
    </svg>
    <div class="legend">
      ${days.map((d) => html`<span class="legend-item"><span class="legend-dot" style=${`background:${DAY_COLOR[d] || 'var(--purple)'}`}></span>Workout ${d}</span>`)}
    </div>
  </div>`;
}
