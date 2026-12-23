import { html, useState } from '../../vendor/preact-htm-3.1.1.module.js';
import { state, commit, currentWeek, currentWeekIndex, setWeekIndex, deleteAll, backupJSON, importText } from '../store.js';
import { DAYS, day as getDay, slotExercise, targetText, Program } from '../program.js';
import { Fmt, iso } from '../model.js';
import {
  Page, Section, LinkRow, KV, Badge, Toggle, Segmented, Stepper, SheetPage, Icon,
  openSheet, actionSheet, push, showToast, haptic,
} from '../ui.js';

export function PlanView() {
  const [previewBlock, setPreviewBlock] = useState(null);
  const w = currentWeek();
  const block = previewBlock || w.block;
  const idx = currentWeekIndex() % Program.cycleWeeks;

  const wipe = () => actionSheet({
    title: "Delete every logged workout? This can't be undone.",
    actions: [{ label: 'Delete everything', role: 'destructive', onSelect: deleteAll }],
  });

  return html`<${Page} title="Plan">
    <${Section} header="Program position" footer="Weeks advance every Monday. Use the stepper if you missed a week or want to jump ahead.">
      <${KV} label="Now" value=${w.label} />
      <div class="row stepper-row">
        <div>
          <div>Week ${w.weekInCycle} of ${Program.cycleWeeks}</div>
          <div class="caption secondary">${w.rirText}</div>
        </div>
        <${Stepper} minusDisabled=${idx <= 0} plusDisabled=${idx >= Program.cycleWeeks - 1}
          onMinus=${() => setWeekIndex(idx - 1)} onPlus=${() => setWeekIndex(idx + 1)} />
      </div>
    </${Section}>

    <${Section} header="Workouts" footer="Rotate A → B → C with a rest day between (e.g. Sun/Tue/Thu or Mon/Wed/Fri). The app always queues the next one.">
      <div class="row">
        <${Segmented} value=${block} onChange=${setPreviewBlock}
          options=${[{ value: 1, label: 'Block 1 · wk 1–5' }, { value: 2, label: 'Block 2 · wk 6–10' }]} />
      </div>
      ${DAYS.map((d) => html`<${LinkRow} key=${d.id} onClick=${() => push('day', { id: d.id, block })}>
        <div class="headline">${d.title}</div>
        <div class="caption secondary">${d.focus}</div>
      </${LinkRow}>`)}
    </${Section}>

    <${Section} header="Why this plan">
      <${LinkRow} onClick=${() => push('rationale')}>How the plan works and what changed</${LinkRow}>
    </${Section}>

    <${Section} header="Settings" footer="The rest timer beeps and buzzes when the app is open. Keeping the screen on stops the phone locking between sets, so the alert is never missed.">
      <${Toggle} label="Rest-timer sound" checked=${state.settings.restSound} onChange=${(v) => commit((s) => { s.settings.restSound = v; })} />
      <${Toggle} label="Keep screen on during workout" checked=${state.settings.keepScreenOn} onChange=${(v) => commit((s) => { s.settings.keepScreenOn = v; })} />
    </${Section}>

    <${Section} header="Data" footer=${`${state.history.length} workout${state.history.length === 1 ? '' : 's'} stored on this device. Export a backup now and then — deleting the app from the Home Screen erases its data.`}>
      <${LinkRow} chevron=${false} onClick=${() => openSheet(ImportSheet)}>
        <span class="with-icon c-accent"><${Icon} name="importIcon" size=${20} /> Import backup</span>
      </${LinkRow}>
      <${LinkRow} chevron=${false} onClick=${exportBackup}>
        <span class="with-icon c-accent"><${Icon} name="exportIcon" size=${20} /> Export backup (.json)</span>
      </${LinkRow}>
      <button class="row row-btn destructive" onClick=${wipe}>Delete all data</button>
    </${Section}>
  </${Page}>`;
}

async function exportBackup() {
  const name = `workout-backup-${iso().slice(0, 10)}.json`;
  const text = backupJSON();
  const file = new File([text], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return;
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  showToast('Backup downloaded');
}

export function ImportSheet({ close }) {
  const [msg, setMsg] = useState(null);
  const [pasted, setPasted] = useState('');

  const run = (text) => {
    try {
      const r = importText(text);
      haptic();
      setMsg({ ok: true, text: `Imported ${r.added} workout${r.added === 1 ? '' : 's'}${r.skipped ? ` (${r.skipped} already here)` : ''}.` });
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    }
  };
  const fromFile = (e) => {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    f.text().then(run, () => setMsg({ ok: false, text: "Couldn't read that file." }));
  };
  const fromClipboard = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) run(t); else setMsg({ ok: false, text: 'The clipboard is empty.' });
    } catch {
      setMsg({ ok: false, text: 'No clipboard access — paste into the box below instead.' });
    }
  };

  return html`<${SheetPage} title="Import"
    trailing=${html`<button class="nb-text bold" onClick=${close}>Done</button>`}>
    <div class="nb-spacer"></div>
    <${Section} header="From the iOS app" footer="Importing twice is safe — workouts already here are skipped. The first import also carries over your program week.">
      <div class="row subhead">
        <ol class="steps">
          <li>Open the old <b>Workout</b> iOS app → <b>Plan</b> → <b>Export backup (.json)</b>.</li>
          <li>Choose <b>Save to Files</b>.</li>
          <li>Come back here and pick that file.</li>
        </ol>
      </div>
      <label class="row row-link file-row">
        <span class="with-icon c-accent"><${Icon} name="doc" size=${20} /> Choose .json file</span>
        <input type="file" accept=".json,application/json,text/plain" onChange=${fromFile} />
      </label>
    </${Section}>

    <${Section} header="From the clipboard" footer="Also works with the old web app's History → Copy workout data.">
      <button class="row row-link" onClick=${fromClipboard}>
        <span class="with-icon c-accent"><${Icon} name="clipboard" size=${20} /> Paste from clipboard</span>
      </button>
      <div class="row">
        <textarea class="notes mono small" rows="3" placeholder="…or paste the JSON here" value=${pasted}
          onInput=${(e) => setPasted(e.currentTarget.value)}></textarea>
      </div>
      ${pasted.trim() ? html`<button class="row row-link" onClick=${() => run(pasted)}><span class="c-accent bold">Import pasted text</span></button>` : null}
    </${Section}>

    ${msg ? html`<${Section}>
      <div class=${`row with-icon ${msg.ok ? 'c-green' : 'c-orange'}`}>
        <${Icon} name=${msg.ok ? 'check' : 'info'} size=${20} /> <span>${msg.text}</span>
      </div>
    </${Section}>` : null}
  </${SheetPage}>`;
}

export function DayDetailView({ id, block }) {
  const d = getDay(id);
  return html`<${Page} title=${`${d.title} · Block ${block}`} large=${false} back="Plan">
    <div class="nb-spacer"></div>
    <${Section} header="Warm-up">
      ${d.warmup.map((w) => html`<div class="row subhead">${w}</div>`)}
    </${Section}>
    ${d.slots.map((sl, i) => {
      const t = slotExercise(sl, block);
      return html`<${Section} key=${i} class="compact">
        <div class="row">
          <div class="ex-title-row">
            ${sl.group ? html`<${Badge} text=${`Pair ${sl.group}`} />` : null}
            <span class="headline">${t.name}</span>
            ${sl.block2 ? html`<${Badge} text="ROTATES" color="purple" />` : null}
          </div>
          <div class="caption mono secondary">${targetText(t)} · rest ${Fmt.clock(t.restSec)}${t.startWeight != null ? ` · start ${Fmt.weight(t.startWeight)} ${t.unit}` : ''}</div>
          ${t.warmup ? html`<div class="caption">Warm-up: ${t.warmup}</div>` : null}
          ${t.cues.map((c) => html`<div class="caption secondary">• ${c}</div>`)}
        </div>
      </${Section}>`;
    })}
  </${Page}>`;
}

export function RationaleView() {
  const point = (title, body) => html`<div class="row point">
    <div class="subhead bold">${title}</div>
    <div class="subhead secondary">${body}</div>
  </div>`;
  const kv = (k, v) => html`<${KV} label=${k} value=${v} />`;
  return html`<${Page} title="Why this plan" large=${false} back="Plan">
    <div class="nb-spacer"></div>
    <${Section} header="Structure">
      ${point('3 full-body days, A → B → C', 'Each muscle is trained 2–3× a week. Your logs show you already train every other day, so the app queues the next workout instead of fixing weekdays.')}
      ${point('10-week cycle, two 5-week blocks', 'Weeks 1–4 build effort (about 3 → 2 → 2 → 1 reps in reserve). Week 5 is a deload: half the sets, ~10% lighter. Deloads are reduced-stress weeks that let fatigue clear (Bell et al. 2023 Delphi consensus).')}
      ${point('Main lifts fixed, accessories rotate', 'Incline, weighted pull-up, squat, flat bench and RDL stay the same in both blocks so strength can build. Rows, curls, triceps, core and leg accessories swap in Block 2. Planned variation helps regional growth, while random constant change hurts progress (Kassiano et al. 2022).')}
      ${point('Double progression', 'Stay at a load until every set reaches the top of the rep range, then add the smallest jump. The app suggests this from your last session of the same workout day.')}
    </${Section}>
    <${Section} header="Weekly hard sets" footer="About 10–20 hard sets a week per muscle is the usual target. Gains keep rising with volume but level off, and more frequency mostly helps strength (Pelland et al. 2024 meta-regressions).">
      ${kv('Chest', '10 (+ shoulder press)')}
      ${kv('Back / lats', '13')}
      ${kv('Quads', '9')}
      ${kv('Hamstrings', '6 (+ squats)')}
      ${kv('Side delts', '6 (+ pressing)')}
      ${kv('Biceps', '9 direct, every workout')}
      ${kv('Triceps', '9 direct, every workout')}
      ${kv('Core', '9 (one move every workout)')}
      ${kv('Calves', '6')}
    </${Section}>
    <${Section} header="Changes from the ChatGPT draft">
      ${point('Biceps + triceps every workout', 'As you asked: A = EZ curl + overhead extension, B = hammer curl + rope pushdown, C = incline curl + skull crusher. They run as supersets, so they add little time.')}
      ${point('3 sets for accessories', 'Matches what you already do, instead of 2.')}
      ${point('Core every workout', 'A: hanging knee/leg raise, B: Pallof press, C: ab wheel (cable crunch in Block 2).')}
      ${point('Paired heavy sets', "Incline and pull-ups alternate with 90 s between them, and so do B's row and press. You still get ~3 min before repeating a lift, in much less total time.")}
      ${point('More quad work', "The draft had only 6 quad sets. B adds Bulgarian split squats. C uses leg press instead of a second back squat, so Day A's squat stays fresh.")}
      ${point('Real RDL', 'Your 8 kg dumbbell RDL was too light to build hamstrings. B uses a barbell RDL starting around 50 kg, plus leg curls on C.')}
      ${point('Squat start 92.5 × 5–7', 'Your 90 × 8 suggests ~92.5 for 5–7 reps with 2 in reserve.')}
      ${point('Effort guidance', 'Growth improves as sets get closer to failure, and strength barely depends on it (Robinson et al. 2024). So isolation work goes to 0–1 RIR in week 4, and the big lifts stop at ~1–2.')}
    </${Section}>
    <${Section} header="Athletic work">
      <div class="row subhead">The jumps from your old plan are now optional warm-up items. You weren't logging them, and they work best fresh rather than as tracked sets.</div>
    </${Section}>
  </${Page}>`;
}
