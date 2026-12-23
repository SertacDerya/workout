import { html, useState, useEffect } from '../../vendor/preact-htm-3.1.1.module.js';
import {
  state, commit, currentWeek, finishActive, discardActive, templateFor, swapTemplateFor, swapOptions,
  swapExercise, newSetLike, nextUp, timer, timerBus, timerStateBus, startTimer, addTime, stopTimer,
  dismissFinished, onTimerFinish, useBus, saveNow,
} from '../store.js';
import { day as getDay, LIBRARY, hasWeight } from '../program.js';
import { Fmt, weekInfo, lastPerformance, suggest, exerciseTargetText, supersetLabels } from '../model.js';
import {
  Icon, Badge, Section, Disclosure, NumberField, SwipeRow, actionSheet, haptic, TREND,
} from '../ui.js';

// ---------- rest-finished feedback ----------

let audio = null;
function unlockAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { /* no audio */ }
}
addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });

function beep() {
  if (!audio) return;
  const t0 = audio.currentTime + 0.02;
  [0, 0.18, 0.36].forEach((dt, i) => {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'sine';
    o.frequency.value = i === 2 ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t0 + dt);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + dt + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.14);
    o.connect(g).connect(audio.destination);
    o.start(t0 + dt);
    o.stop(t0 + dt + 0.16);
  });
}

onTimerFinish(() => {
  haptic();
  setTimeout(haptic, 180);
  if (state.settings.restSound) beep();
});

// ---------- screen wake lock ----------

function useWakeLock(enabled) {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return;
    let lock = null, dead = false;
    const acquire = async () => {
      try { if (!document.hidden) lock = await navigator.wakeLock.request('screen'); } catch { /* denied */ }
    };
    const onVis = () => { if (!document.hidden && !dead) acquire(); };
    acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => { dead = true; document.removeEventListener('visibilitychange', onVis); lock?.release?.().catch(() => {}); };
  }, [enabled]);
}

// ---------- live session ----------

export function SessionView({ session, leaving }) {
  useBus(timerStateBus);
  const [showWarmup, setShowWarmup] = useState(false);
  useWakeLock(state.settings.keepScreenOn && !leaving);

  const d = getDay(session.dayId);
  const labels = supersetLabels(session.exercises);
  const remaining = session.exercises.reduce((n, e) => n + e.sets.filter((x) => !x.done).length, 0);
  const info = session.week ? weekInfo(session.week - 1) : null;
  const restVisible = !!timer.endAt || timer.justFinished;

  const finish = () => actionSheet({
    title: remaining > 0
      ? `${remaining} planned set${remaining === 1 ? '' : 's'} not ticked — they won't be saved.`
      : 'Save this workout?',
    actions: [{ label: 'Finish & save', role: 'bold', onSelect: () => { stopTimer(); finishActive(); haptic(); } }],
    cancel: 'Keep training',
  });

  const menu = () => actionSheet({
    actions: [
      { label: 'Minimise (keep session)', onSelect: () => { commit((s) => { s.minimised = true; }); saveNow(); } },
      {
        label: 'Discard workout', role: 'destructive',
        onSelect: () => actionSheet({
          title: 'Discard this workout? Nothing will be saved.',
          actions: [{ label: 'Discard', role: 'destructive', onSelect: () => { stopTimer(); discardActive(); } }],
        }),
      },
    ],
  });

  const afterSetDone = (exId) => {
    const s = state.active;
    if (!s) return;
    const i = s.exercises.findIndex((e) => e.id === exId);
    if (i < 0) return;
    const next = nextUp(s, i);
    if (!next) return; // workout complete
    startTimer(s.exercises[i].restSec, next);
  };

  const mutate = (fn) => commit(() => { if (state.active) fn(state.active); });

  return html`<div class=${`cover ${leaving ? 'is-leaving' : ''}`}>
    <div class="page">
      <header class="navbar is-scrolled">
        <div class="nb-side nb-leading">
          <button class="nb-icon" onClick=${menu} aria-label="Session options"><${Icon} name="chevronDownCircle" size=${26} /></button>
        </div>
        <div class="nb-title">${session.title}</div>
        <div class="nb-side nb-trailing">
          <button class="nb-text bold" onClick=${finish}>Finish</button>
        </div>
      </header>
      <div class=${`page-scroll ${restVisible ? 'has-restbar' : ''}`}>
        <div class="nb-spacer"></div>
        <${Section}>
          <div class="row session-head">
            <div class="card-row">
              <span class="subhead bold">${info ? `Block ${session.block} · Week ${info.weekInBlock}` : ''}</span>
              <${Elapsed} since=${session.date} />
            </div>
            <div class=${`caption ${session.isDeload ? 'c-teal' : 'secondary'}`}>${currentWeek().rirText}</div>
          </div>
          ${d ? html`<${Disclosure} label="General warm-up" open=${showWarmup} onToggle=${() => setShowWarmup(!showWarmup)}>
            ${d.warmup.map((w) => html`<div class="row subhead">${w}</div>`)}
          </${Disclosure}>` : null}
        </${Section}>

        ${session.exercises.map((ex, i) => html`<${ExerciseSection}
          key=${ex.id} exercise=${ex} session=${session} label=${labels[i]} live=${true}
          mutate=${(fn) => mutate((s) => { const e = s.exercises.find((x) => x.id === ex.id); if (e) fn(e); })}
          onSetDone=${() => afterSetDone(ex.id)}
          onHold=${(si) => { const sec = ex.sets[si].durationSec ?? ex.repLow; startTimer(sec, `${ex.name} — hold`); }}
          onSwap=${(key) => swapExercise(ex.id, key)}
          onRemove=${() => mutate((s) => { s.exercises = s.exercises.filter((x) => x.id !== ex.id); })}
        />`)}

        <${Section} header="Notes">
          <div class="row">
            <textarea class="notes" rows="2" placeholder="How did it feel? Sleep, pain, PRs…"
              value=${session.notes} onInput=${(e) => { const v = e.currentTarget.value; mutate((s) => { s.notes = v; }); autosize(e.currentTarget); }}
              ref=${(el) => el && autosize(el)}></textarea>
          </div>
        </${Section}>

        <div class="sec sec-plain">
          <button class="btn btn-prominent btn-large" onClick=${finish}>Finish workout</button>
        </div>
      </div>
      ${restVisible ? html`<${RestBar} />` : null}
    </div>
  </div>`;
}

function autosize(el) {
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
}

function Elapsed({ since }) {
  const [, tick] = useState(0);
  useEffect(() => { const h = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(h); }, []);
  return html`<span class="subhead bold mono-digits">${Math.max(0, Math.floor((Date.now() - new Date(since)) / 60000))} min</span>`;
}

// ---------- one exercise (live session and history editing) ----------

export function ExerciseSection({ exercise: ex, session, label, live, mutate, onSetDone = () => {}, onHold = () => {}, onSwap = () => {}, onRemove }) {
  const [showInfo, setShowInfo] = useState(false);
  const t = templateFor(ex, session.dayId);
  const last = lastPerformance(ex.key, session.dayId, state.history, session.id);
  const sugT = live ? (t || swapTemplateFor(ex)) : null;
  const sug = sugT ? suggest(sugT, ex.sets.length, last?.exercise, session.isDeload) : null;
  const trend = sug ? TREND[sug.trend] : null;

  const menu = () => {
    const actions = [];
    if (live) {
      const options = swapOptions(ex, session.dayId);
      if (options.length) {
        actions.push({
          label: 'Swap exercise',
          onSelect: () => actionSheet({
            title: `Swap ${ex.name} for…`,
            message: 'Sets, reps and rest stay the same.',
            actions: options.map((k) => ({ label: LIBRARY[k]?.name ?? k, onSelect: () => onSwap(k) })),
          }),
        });
      }
    }
    actions.push({ label: showInfo ? 'Hide tips' : 'Show tips & warm-up', onSelect: () => setShowInfo(!showInfo) });
    actions.push({ label: live ? 'Skip exercise' : 'Delete exercise', role: 'destructive', onSelect: onRemove });
    actionSheet({ title: ex.name, actions });
  };

  const toggle = (i) => {
    let nowDone = false;
    mutate((e) => {
      const s = e.sets[i];
      if (!s) return;
      s.done = !s.done;
      nowDone = s.done;
      // Carry an edited load forward to the remaining sets.
      if (s.done && hasWeight(e.kind) && s.weight != null) {
        e.sets.forEach((x, j) => { if (j > i && !x.done) x.weight = s.weight; });
      }
    });
    haptic();
    if (nowDone) onSetDone(i);
  };

  const meta = [
    ex.repLow > 0 ? exerciseTargetText(ex) : `${ex.sets.length} sets`,
    hasWeight(ex.kind) && ex.unit !== 'kg' ? ex.unit : null,
    live ? `rest ${Fmt.clock(ex.restSec)}` : null,
  ].filter(Boolean).join(' · ');

  return html`<${Section} class="ex-sec">
    <div class="row ex-head" onClick=${(e) => { if (!e.target.closest('button')) setShowInfo(!showInfo); }}>
      <div class="ex-title-row">
        ${label ? html`<${Badge} text=${label} />` : null}
        <span class="headline ex-name">${ex.name}</span>
        ${ex.optional ? html`<${Badge} text="OPTIONAL" color="gray" />` : null}
        <button class="icon-btn" onClick=${menu} aria-label=${`${ex.name} options`}><${Icon} name="ellipsis" size=${24} /></button>
      </div>
      <div class="caption mono secondary">${meta}</div>
      ${sug ? html`<div class=${`caption with-icon c-${trend.color}`}><${Icon} name=${trend.icon} size=${14} /> ${sug.text}</div>` : null}
      ${last ? html`<div class="caption secondary two-lines">Last · ${Fmt.day(last.session.date)}: ${Fmt.summary(last.exercise)}</div>` : null}
      ${showInfo ? html`<div class="ex-info caption secondary">
        ${t?.warmup ? html`<div class="bold">Warm-up sets: ${t.warmup}</div>` : null}
        ${(t?.cues || []).map((c) => html`<div>• ${c}</div>`)}
        ${!t || (!t.cues.length && !t.warmup) ? html`<div>No extra notes.</div>` : null}
      </div>` : null}
    </div>

    ${ex.sets.map((s, i) => html`<${SwipeRow} key=${s.id} class=${s.done ? 'is-done' : ''}
        onDelete=${() => mutate((e) => { e.sets = e.sets.filter((x) => x.id !== s.id); })}>
      <${SetRow} set=${s} index=${i} ex=${ex}
        update=${(fn) => mutate((e) => { const x = e.sets.find((y) => y.id === s.id); if (x) fn(x); })}
        onToggle=${() => toggle(i)} onHold=${() => onHold(i)} />
    </${SwipeRow}>`)}

    <button class="row row-link add-set" onClick=${() => { haptic(); mutate((e) => { e.sets.push(newSetLike(e)); }); }}>
      <${Icon} name="plusCircle" size=${20} /> <span>Add set</span>
    </button>
  </${Section}>`;
}

function SetRow({ set, index, ex, update, onToggle, onHold }) {
  const rirMenu = () => actionSheet({
    title: 'Reps in reserve',
    message: 'How many more clean reps could you have done?',
    actions: [
      { label: 'Not set', checked: set.rir == null, onSelect: () => update((x) => { delete x.rir; }) },
      ...[0, 1, 2, 3, 4].map((r) => ({
        label: r === 4 ? '4+ RIR' : `${r} RIR`, checked: set.rir === r,
        onSelect: () => update((x) => { x.rir = r; }),
      })),
    ],
  });

  return html`<div class="row set-row">
    <span class="set-idx">${index + 1}</span>
    ${hasWeight(ex.kind) ? html`
      <${NumberField} class="nf-weight" value=${set.weight ?? null} placeholder=${ex.kind === 'bodyweight' ? '+kg' : 'kg'}
        increment=${ex.increment} adjustable=${true}
        onChange=${(v) => update((x) => { if (v == null) delete x.weight; else x.weight = v; })} />
      <span class="secondary times">×</span>` : null}
    ${ex.kind === 'timed' ? html`
      <${NumberField} class="nf-weight" value=${set.durationSec ?? null} placeholder="sec" decimal=${false}
        onChange=${(v) => update((x) => { if (v == null) delete x.durationSec; else x.durationSec = Math.round(v); })} />
      <span class="secondary times">s</span>
      <button class="icon-btn c-accent" onClick=${onHold} aria-label="Start hold timer"><${Icon} name="timer" size=${22} /></button>
    ` : html`
      <${NumberField} class="nf-reps" value=${set.reps ?? null} placeholder="reps" decimal=${false}
        onChange=${(v) => update((x) => { if (v == null) delete x.reps; else x.reps = Math.round(v); })} />`}
    <span class="grow"></span>
    <button class=${`rir-btn ${set.rir == null ? 'unset' : ''}`} onClick=${rirMenu}>
      ${set.rir == null ? 'RIR' : `RIR ${set.rir === 4 ? '4+' : set.rir}`}
    </button>
    <button class=${`check-btn ${set.done ? 'on' : ''}`} onClick=${onToggle} aria-label=${set.done ? 'Mark set not done' : 'Mark set done'} aria-pressed=${set.done}>
      <${Icon} name=${set.done ? 'check' : 'circle'} size=${28} />
    </button>
  </div>`;
}

// ---------- floating rest bar ----------

function RestBar() {
  useBus(timerBus);
  const running = !!timer.endAt;
  const progress = running && timer.total > 0 ? timer.remaining / timer.total : 0;
  const R = 15, C = 2 * Math.PI * R;
  return html`<div class=${`restbar ${timer.justFinished ? 'is-finished' : ''}`} role="timer" aria-live="off">
    <svg class="ring" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r=${R} class="ring-track" />
      <circle cx="18" cy="18" r=${R} class="ring-fill" style=${`stroke-dasharray:${C};stroke-dashoffset:${C * (1 - (timer.justFinished ? 1 : progress))}`} />
    </svg>
    <div class="grow rest-text">
      <div class="rest-time">${timer.justFinished ? 'Go!' : Fmt.clock(timer.remaining)}</div>
      <div class="caption secondary one-line">${timer.label ? `Next: ${timer.label}` : 'Rest'}</div>
    </div>
    ${running ? html`
      <button class="pill-btn" onClick=${() => { haptic(); addTime(-15); }}>−15</button>
      <button class="pill-btn" onClick=${() => { haptic(); addTime(15); }}>+15</button>
      <button class="pill-btn gray" onClick=${() => { haptic(); stopTimer(); }} aria-label="Stop rest timer"><${Icon} name="xmark" size=${16} /></button>
    ` : html`<button class="pill-btn gray" onClick=${dismissFinished} aria-label="Dismiss"><${Icon} name="xmark" size=${16} /></button>`}
  </div>`;
}
