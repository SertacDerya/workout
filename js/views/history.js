import { html, useState } from '../../vendor/preact-htm-3.1.1.module.js';
import { state, commit, deleteSession } from '../store.js';
import { hasWeight } from '../program.js';
import { Fmt, doneSets, doneSetCount, durationText, weekInfo, supersetLabels } from '../model.js';
import { Page, Section, LinkRow, KV, Badge, SwipeRow, EmptyState, actionSheet, push, pop } from '../ui.js';
import { ExerciseSection } from './session.js';

export function HistoryView() {
  const groups = [];
  for (const s of [...state.history].reverse()) {
    const m = Fmt.month(s.date);
    const g = groups[groups.length - 1];
    if (g && g.month === m) g.items.push(s); else groups.push({ month: m, items: [s] });
  }

  return html`<${Page} title="History">
    ${state.history.length === 0
      ? html`<${EmptyState} icon="clock" title="No workouts yet" text="Finished workouts show up here. You can import your old ones from Plan → Data." />`
      : groups.map((g) => html`<${Section} key=${g.month} header=${g.month}>
        ${g.items.map((s) => html`<${SwipeRow} key=${s.id} onDelete=${() => deleteSession(s.id)}>
          <${LinkRow} onClick=${() => push('session', { id: s.id })}>
            <div class="hist-title">
              <span class="headline">${Fmt.day(s.date)} · ${s.title}</span>
              ${s.isDeload ? html`<${Badge} text="DELOAD" color="teal" />` : null}
              ${s.imported ? html`<${Badge} text="OLD PLAN" color="gray" />` : null}
            </div>
            <div class="caption mono secondary">${[`${doneSetCount(s)} sets`, durationText(s)].filter(Boolean).join(' · ')}</div>
            <div class="caption secondary one-line">${s.exercises.map((e) => e.name).join(', ')}</div>
          </${LinkRow}>
        </${SwipeRow}>`)}
      </${Section}>`)}
  </${Page}>`;
}

export function SessionDetailView({ id }) {
  const [editing, setEditing] = useState(false);
  const s = state.history.find((x) => x.id === id);
  if (!s) {
    return html`<${Page} title="Workout" large=${false} back="History">
      <${EmptyState} icon="trash" title="Workout deleted" text="" />
    </${Page}>`;
  }
  const mutate = (fn) => commit(() => { const x = state.history.find((y) => y.id === id); if (x) fn(x); });
  const labels = supersetLabels(s.exercises);

  const confirmDelete = () => actionSheet({
    title: 'Delete this workout?',
    actions: [{ label: 'Delete', role: 'destructive', onSelect: () => { pop(); setTimeout(() => deleteSession(id), 430); } }],
  });

  return html`<${Page} title=${s.title} large=${false} back="History"
    trailing=${html`<button class=${`nb-text ${editing ? 'bold' : ''}`} onClick=${() => { document.activeElement?.blur?.(); setEditing(!editing); }}>${editing ? 'Done' : 'Edit'}</button>`}>
    <div class="nb-spacer"></div>
    <${Section}>
      <${KV} label="Date" value=${Fmt.dayYear(s.date)} />
      ${durationText(s) ? html`<${KV} label="Duration" value=${durationText(s)} />` : null}
      ${s.block != null && s.week != null ? html`<${KV} label="Program"
        value=${`Block ${s.block} · Week ${weekInfo(s.week - 1).weekInBlock}${s.isDeload ? ' (deload)' : ''}`} />` : null}
      <${KV} label="Sets" value=${String(doneSetCount(s))} />
    </${Section}>

    ${editing
      ? s.exercises.map((ex, i) => html`<${ExerciseSection} key=${ex.id} exercise=${ex} session=${s} label=${labels[i]} live=${false}
          mutate=${(fn) => mutate((x) => { const e = x.exercises.find((y) => y.id === ex.id); if (e) fn(e); })}
          onRemove=${() => mutate((x) => { x.exercises = x.exercises.filter((y) => y.id !== ex.id); })} />`)
      : s.exercises.map((ex) => html`<${Section} key=${ex.id} header=${ex.name}>
          ${doneSets(ex).map((set, n) => html`<div class="row set-view">
            <span class="set-idx">${n + 1}</span>
            <span class="mono-digits">${Fmt.set(set, ex.kind)}</span>
            ${hasWeight(ex.kind) && ex.unit !== 'kg' ? html`<span class="caption secondary">${ex.unit}</span>` : null}
            <span class="grow"></span>
            ${set.rir != null ? html`<span class="caption mono secondary">RIR ${set.rir}</span>` : null}
          </div>`)}
        </${Section}>`)}

    <${Section} header="Notes">
      ${editing
        ? html`<div class="row"><textarea class="notes" rows="3" placeholder="Notes" value=${s.notes}
            onInput=${(e) => { const v = e.currentTarget.value; mutate((x) => { x.notes = v; }); }}></textarea></div>`
        : html`<div class=${`row ${s.notes ? '' : 'secondary'}`}>${s.notes || '—'}</div>`}
    </${Section}>

    <${Section}>
      <button class="row row-btn destructive" onClick=${confirmDelete}>Delete workout</button>
    </${Section}>
  </${Page}>`;
}
