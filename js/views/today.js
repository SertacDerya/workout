import { html, useState } from '../../vendor/preact-htm-3.1.1.module.js';
import { state, commit, currentWeek, nextDayId, sessionsThisWeek, startWorkout } from '../store.js';
import { DAYS, day as getDay, slotExercise, setsFor, Program } from '../program.js';
import { Fmt, doneSetCount, supersetLabels } from '../model.js';
import { Page, Badge, Icon, Segmented, actionSheet, haptic, openSheet } from '../ui.js';
import { ImportSheet } from './plan.js';

const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

export function TodayView() {
  const [chosen, setChosen] = useState(null);
  const [hideInstall, setHideInstall] = useState(() => { try { return localStorage.getItem('workout.hideInstall') === '1'; } catch { return false; } });
  const next = nextDayId();
  const dayId = chosen || next;
  const w = currentWeek();
  const last = state.history[state.history.length - 1];

  const start = () => {
    const go = () => { haptic(); startWorkout(dayId); setChosen(null); };
    if (state.active) {
      actionSheet({
        title: `“${state.active.title}” is still in progress. Starting a new workout discards it.`,
        actions: [{ label: `Start ${getDay(dayId).title}`, role: 'destructive', onSelect: go }],
      });
    } else go();
  };

  return html`<${Page} title="Today" kicker=${Fmt.today()}>
    <div class="cards">
      ${!isStandalone() && !hideInstall ? html`<div class="card install-card">
        <div class="card-row">
          <div class="card-kicker c-accent">Install</div>
          <button class="icon-btn small" aria-label="Dismiss" onClick=${() => { try { localStorage.setItem('workout.hideInstall', '1'); } catch {} setHideInstall(true); }}><${Icon} name="xmark" size=${14} /></button>
        </div>
        <div class="body-text">Add this to your Home Screen to use it full-screen like an app: tap <b>Share</b> in Safari, then <b>Add to Home Screen</b>. It never expires and works offline.</div>
      </div>` : null}

      <${WeekCard} w=${w} />

      ${state.active && state.minimised ? html`<button class="card resume-card pressable" onClick=${() => commit((s) => { s.minimised = false; })}>
        <div class="grow">
          <div class="card-kicker c-orange">In progress</div>
          <div class="headline">${state.active.title}</div>
          <div class="caption secondary">${doneSetCount(state.active)} sets logged · started ${Fmt.time(state.active.date)}</div>
        </div>
        <${Icon} name="play" size=${40} class="c-accent" />
      </button>` : null}

      ${state.history.length === 0 ? html`<div class="card">
        <div class="headline with-icon"><${Icon} name="importIcon" size=${20} class="c-accent" /> Bring your workouts over</div>
        <div class="body-text secondary">From the iOS app: Plan → Data → Export backup, save it to Files, then import it here.</div>
        <button class="btn btn-tinted" onClick=${() => openSheet(ImportSheet)}>Import</button>
      </div>` : null}

      <div class="card workout-card">
        <div class="card-row">
          <div class="card-kicker">${dayId === next ? 'Up next' : 'Chosen'}</div>
          <${Segmented} class="seg-small" value=${dayId} onChange=${setChosen}
            options=${DAYS.map((d) => ({ value: d.id, label: d.id }))} />
        </div>
        <${DayPreview} dayId=${dayId} w=${w} />
        <button class="btn btn-prominent btn-large" onClick=${start}>
          ${state.active ? 'Start new (replaces current)' : `Start ${getDay(dayId).title}`}
        </button>
      </div>

      ${last ? html`<div class="card">
        <div class="card-row">
          <div class="card-kicker">Last workout</div>
          <div class="caption secondary">${Fmt.day(last.date)}</div>
        </div>
        <div class="headline">${last.title}</div>
        ${last.exercises.slice(0, 4).map((ex) => html`<div class="caption secondary one-line">${ex.name}: ${Fmt.summary(ex)}</div>`)}
      </div>` : null}
    </div>
  </${Page}>`;
}

function WeekCard({ w }) {
  const done = sessionsThisWeek().length;
  return html`<div class="card">
    <div class="card-row">
      <div class="headline">${w.label}</div>
      <${Badge} text=${w.rirShort} color=${w.isDeload ? 'teal' : 'accent'} />
    </div>
    <div class="week-bar">
      ${Array.from({ length: Program.weeksPerBlock }, (_, k) => {
        const i = k + 1;
        return html`<span class=${`week-pill ${i < w.weekInBlock ? 'past' : i === w.weekInBlock ? 'now' : ''}`}></span>`;
      })}
    </div>
    <div class="subhead secondary">${w.rirText}</div>
    <div class="caption mono secondary">This week: ${done} of 3 workouts</div>
  </div>`;
}

function DayPreview({ dayId, w }) {
  const d = getDay(dayId);
  const labels = supersetLabels(d.slots);
  return html`
    <div>
      <div class="title2">${d.title}</div>
      <div class="subhead secondary">${d.focus}</div>
    </div>
    <div class="preview-list">
      ${d.slots.map((sl, i) => {
        const t = slotExercise(sl, w.block);
        return html`<div class="preview-row">
          <span class="preview-label">${labels[i] || ''}</span>
          <span class="preview-name">${t.name}</span>
          <span class="caption mono secondary">${setsFor(t, w.isDeload)} × ${t.repLow}–${t.repHigh}${t.kind === 'timed' ? 's' : ''}</span>
        </div>`;
      })}
    </div>`;
}
