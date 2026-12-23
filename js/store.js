import { useState, useEffect } from '../vendor/preact-htm-3.1.1.module.js';
import { DAYS, day as getDay, slotExercise, setsFor, nextDay, hasWeight, LIBRARY, keyForName, Program } from './program.js';
import { iso, mondayOf, addDays, weeksBetween, weekInfo, lastPerformance, suggest, doneSets } from './model.js';

const STORAGE_KEY = 'workout.data.v1';
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`).toUpperCase();

// ---------- tiny observable ----------

export function createBus() {
  const subs = new Set();
  return {
    emit() { subs.forEach((f) => f()); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
}

export function useBus(bus) {
  const [, set] = useState(0);
  useEffect(() => bus.subscribe(() => set((n) => n + 1)), [bus]);
}

export const dataBus = createBus();

// ---------- state ----------
// Same shape as the native app's backup file, so exports go both ways.

function defaultSettings() {
  return { programStart: iso(mondayOf()), restSound: true, keepScreenOn: true };
}

export const state = {
  history: [],
  active: null,
  settings: defaultSettings(),
  /** Session cover hidden but workout still in progress (not persisted). */
  minimised: false,
};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    state.history = (p.history || []).map(normaliseSession).sort(byDate);
    state.active = p.active ? normaliseSession(p.active) : null;
    state.settings = { ...defaultSettings(), ...(p.settings || {}) };
  } catch (e) {
    console.error('Could not read saved data', e);
  }
}

const byDate = (a, b) => new Date(a.date) - new Date(b.date);

let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}

export function saveNow() {
  clearTimeout(saveTimer);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted(true)));
  } catch (e) {
    console.error('Save failed', e);
  }
}

function persisted(includeActive) {
  return {
    format: 'workout-ios-backup',
    version: 1,
    history: state.history,
    ...(includeActive && state.active ? { active: state.active } : {}),
    settings: state.settings,
  };
}

/** Mutate state, re-render, and save. */
export function commit(mutator) {
  if (mutator) mutator(state);
  dataBus.emit();
  scheduleSave();
}

load();
addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
// Ask the browser not to evict our storage (home-screen apps are already exempt on iOS).
navigator.storage?.persist?.().catch(() => {});

// ---------- normalisation (fills defaults the native app always writes) ----------

function normaliseSet(s) {
  return {
    id: s.id || uuid(),
    ...(s.weight != null ? { weight: Number(s.weight) } : {}),
    ...(s.reps != null ? { reps: Math.round(Number(s.reps)) } : {}),
    ...(s.durationSec != null ? { durationSec: Math.round(Number(s.durationSec)) } : {}),
    ...(s.rir != null ? { rir: Math.round(Number(s.rir)) } : {}),
    done: !!s.done,
  };
}

function normaliseExercise(e) {
  return {
    id: e.id || uuid(),
    key: e.key,
    name: e.name,
    kind: e.kind,
    repLow: e.repLow ?? 0,
    repHigh: e.repHigh ?? 0,
    restSec: e.restSec ?? 90,
    unit: e.unit ?? 'kg',
    increment: e.increment ?? 2.5,
    perSide: !!e.perSide,
    optional: !!e.optional,
    ...(e.group ? { group: e.group } : {}),
    sets: (e.sets || []).map(normaliseSet),
    note: e.note ?? '',
  };
}

function normaliseSession(s) {
  return {
    id: s.id || uuid(),
    dayId: s.dayId,
    title: s.title,
    date: iso(s.date),
    ...(s.endDate ? { endDate: iso(s.endDate) } : {}),
    ...(s.block != null ? { block: s.block } : {}),
    ...(s.week != null ? { week: s.week } : {}),
    isDeload: !!s.isDeload,
    imported: !!s.imported,
    exercises: (s.exercises || []).map(normaliseExercise),
    notes: s.notes ?? '',
  };
}

// ---------- program position ----------

export const currentWeekIndex = () => weeksBetween(new Date(state.settings.programStart));
export const currentWeek = () => weekInfo(currentWeekIndex());

/** Move the program so the current calendar week becomes `index` (0-based). */
export function setWeekIndex(index) {
  commit((s) => { s.settings.programStart = iso(addDays(mondayOf(), -7 * Math.max(0, index))); });
}

export const nextDayId = () => nextDay(state.history[state.history.length - 1]?.dayId);

export function sessionsThisWeek() {
  const monday = mondayOf();
  return state.history.filter((s) => new Date(s.date) >= monday);
}

// ---------- sessions ----------

function makeExercise(t, group, dayId, week, excluding = null) {
  const count = setsFor(t, week.isDeload);
  const last = lastPerformance(t.id, dayId, state.history, excluding)?.exercise;
  const sug = suggest(t, count, last, week.isDeload);
  const sets = Array.from({ length: count }, (_, i) => normaliseSet({
    weight: hasWeight(t.kind) ? sug.weight : null,
    reps: t.kind === 'timed' ? null : (i < sug.reps.length ? sug.reps[i] : t.repLow),
    durationSec: t.kind === 'timed' ? (sug.durationSec ?? t.repLow) : null,
  }));
  return normaliseExercise({
    key: t.id, name: t.name, kind: t.kind, repLow: t.repLow, repHigh: t.repHigh,
    restSec: t.restSec, unit: t.unit, increment: t.increment, perSide: t.perSide,
    optional: t.optional, group, sets,
  });
}

export function startWorkout(dayId) {
  const d = getDay(dayId);
  if (!d) return;
  const w = currentWeek();
  commit((s) => {
    s.minimised = false;
    s.active = normaliseSession({
      dayId: d.id, title: d.title, date: iso(), block: w.block, week: w.weekInCycle, isDeload: w.isDeload,
      exercises: d.slots.map((sl) => makeExercise(slotExercise(sl, w.block), sl.group, d.id, w)),
    });
  });
}

export function finishActive() {
  const a = state.active;
  if (!a) return;
  commit((s) => {
    a.endDate = iso();
    a.exercises = a.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
      .filter((e) => e.sets.length > 0);
    if (a.exercises.length) {
      s.history.push(a);
      s.history.sort(byDate);
    }
    s.active = null;
  });
  saveNow();
}

export function discardActive() {
  commit((s) => { s.active = null; });
  saveNow();
}

/** Template behind a logged exercise, from the day's plan. */
export function templateFor(ex, dayId) {
  const d = getDay(dayId);
  if (!d) return null;
  for (const sl of d.slots) {
    for (const t of [sl.block1, sl.block2]) if (t && t.id === ex.key) return t;
  }
  return null;
}

/** Template for an exercise that was swapped in (not in the day's plan). */
export function swapTemplateFor(ex) {
  const e = LIBRARY[ex.key];
  if (!e) return null;
  return {
    id: ex.key, name: e.name, kind: e.kind, sets: ex.sets.length, repLow: ex.repLow, repHigh: ex.repHigh,
    restSec: ex.restSec, startWeight: e.kind === 'bodyweight' ? 0 : null, increment: e.increment,
    unit: e.unit, perSide: e.perSide, optional: false, warmup: null, cues: [], swaps: [],
  };
}

export function swapOptions(ex, dayId) {
  const t = templateFor(ex, dayId);
  if (t) return t.swaps.filter((k) => k !== ex.key);
  // Swapped-in exercise: offer the original slot's options.
  const d = getDay(dayId);
  if (!d) return [];
  for (const sl of d.slots) {
    for (const tt of [sl.block1, sl.block2]) {
      if (tt && tt.swaps.includes(ex.key)) return [tt.id, ...tt.swaps].filter((k) => k !== ex.key);
    }
  }
  return [];
}

/** Replace an exercise in the active session with a library swap, keeping sets/reps/rest. */
export function swapExercise(exerciseId, key) {
  const a = state.active;
  const entry = LIBRARY[key];
  if (!a || !entry) return;
  const i = a.exercises.findIndex((e) => e.id === exerciseId);
  if (i < 0) return;
  const old = a.exercises[i];
  const t = {
    id: key, name: entry.name, kind: entry.kind, sets: old.sets.length, repLow: old.repLow,
    repHigh: old.repHigh, restSec: old.restSec, startWeight: entry.kind === 'bodyweight' ? 0 : null,
    increment: entry.increment, unit: entry.unit, perSide: entry.perSide, optional: false,
  };
  const week = a.isDeload ? weekInfo(Program.weeksPerBlock - 1) : currentWeek();
  const next = makeExercise(t, old.group || null, a.dayId, week);
  next.sets = next.sets.slice(0, old.sets.length);
  commit(() => { a.exercises[i] = next; });
}

export function deleteSession(id) {
  commit((s) => { s.history = s.history.filter((x) => x.id !== id); });
}

export function deleteAll() {
  commit((s) => { s.history = []; s.active = null; });
  saveNow();
}

export function newSetLike(ex) {
  const last = ex.sets[ex.sets.length - 1];
  const base = last ? { ...last } : { reps: ex.repLow };
  return normaliseSet({ ...base, id: null, done: false, rir: null });
}

// ---------- import / export ----------

export function backupJSON() {
  return JSON.stringify(persisted(false), null, 2);
}

/** Reads this app's / the native app's backup, or the old web app's export. */
export function parseImport(text) {
  let data;
  try { data = JSON.parse(text.trim()); } catch {
    throw new Error("That isn't valid JSON. Pick the .json backup file exported from the app.");
  }
  if (data && data.format === 'workout-ios-backup') {
    if (!data.history?.length) throw new Error('The backup contained no workouts.');
    return { sessions: data.history.map(normaliseSession), settings: data.settings };
  }
  if (data && data.format === 'workoutapp-export') {
    const sessions = (data.sessions || []).map(convertOldWeb).filter(Boolean);
    if (!sessions.length) throw new Error('The export contained no workouts.');
    return { sessions, settings: null };
  }
  throw new Error("That doesn't look like a workout backup. In the iOS app use Plan → Data → Export backup; in the old web app use History → Copy workout data.");
}

function convertOldWeb(s) {
  const date = new Date(s.date);
  if (Number.isNaN(+date)) return null;
  const exercises = (s.exercises || []).map((e) => {
    const isVolume = e.name.includes('Volume');
    let key = keyForName(e.name);
    if (isVolume && key === 'weighted-pullup') key = 'pullup';
    const kind = e.mode === 'reps' ? 'reps'
      : (e.mode === 'hold' || e.mode === 'round') ? 'timed'
        : (e.weightLabel === 'added kg' ? 'bodyweight' : 'weighted');
    let name = e.name;
    const cut = name.indexOf(' — ');
    if (cut >= 0) name = name.slice(0, cut);
    if (key === 'pullup') name = 'Pull-up';
    const sets = (e.sets || []).map((w) => ({
      weight: hasWeight(kind) ? (w.weight ?? 0) : null,
      reps: w.reps, durationSec: w.durationSec, rir: w.rir, done: true,
    }));
    if (!sets.length) return null;
    // repLow/High = 0 marks "unknown scheme" so progression won't treat it as the same rep range.
    return { key, name, kind, repLow: 0, repHigh: 0, restSec: 90, unit: e.weightLabel || 'kg', sets };
  }).filter(Boolean);
  if (!exercises.length) return null;
  const dayId = String(s.workoutId || 'A').toUpperCase();
  return normaliseSession({
    dayId, title: s.workoutTitle || `Workout ${dayId}`, date: iso(date), imported: true, exercises,
  });
}

export function importText(text) {
  const { sessions, settings } = parseImport(text);
  let added = 0, skipped = 0;
  const firstImport = state.history.length === 0;
  commit((s) => {
    for (const x of sessions) {
      const t = new Date(x.date);
      const dup = s.history.some((h) => h.id === x.id || (Math.abs(new Date(h.date) - t) < 60000 && h.dayId === x.dayId));
      if (dup) { skipped++; continue; }
      s.history.push(x);
      added++;
    }
    s.history.sort(byDate);
    // A first import from the native app also carries over where you are in the program.
    if (firstImport && settings?.programStart) s.settings.programStart = iso(settings.programStart);
  });
  saveNow();
  return { added, skipped };
}

// ---------- rest timer ----------
// The end is a wall-clock time, so it stays right if the app is backgrounded or reloaded.

const REST_KEY = 'workout.rest.v1';
export const timerBus = createBus();       // every tick
export const timerStateBus = createBus();  // start / stop / finish only

export const timer = { endAt: null, total: 0, remaining: 0, label: '', justFinished: false };
let tickHandle = null;
let finishedHandle = null;
const finishListeners = new Set();
export const onTimerFinish = (f) => { finishListeners.add(f); return () => finishListeners.delete(f); };

function persistTimer() {
  try {
    if (timer.endAt) localStorage.setItem(REST_KEY, JSON.stringify({ endAt: timer.endAt, total: timer.total, label: timer.label }));
    else localStorage.removeItem(REST_KEY);
  } catch { /* ignore */ }
}

function tick() {
  if (!timer.endAt) return;
  timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
  if (timer.remaining === 0) finishTimer();
  timerBus.emit();
}

function run() {
  clearInterval(tickHandle);
  tickHandle = setInterval(tick, 250);
  tick();
}

function finishTimer() {
  clearInterval(tickHandle);
  const late = Date.now() - timer.endAt > 5000; // finished while the app was closed
  timer.endAt = null;
  timer.justFinished = !late;
  persistTimer();
  if (!late) finishListeners.forEach((f) => f());
  timerStateBus.emit();
  clearTimeout(finishedHandle);
  finishedHandle = setTimeout(() => { timer.justFinished = false; timerStateBus.emit(); timerBus.emit(); }, 4000);
}

export function startTimer(seconds, label) {
  if (!(seconds > 0)) return;
  clearTimeout(finishedHandle);
  timer.total = seconds;
  timer.label = label || '';
  timer.justFinished = false;
  timer.endAt = Date.now() + seconds * 1000;
  persistTimer();
  run();
  timerStateBus.emit();
}

export function addTime(seconds) {
  if (!timer.endAt) return;
  const end = timer.endAt + seconds * 1000;
  if (end <= Date.now()) { stopTimer(); return; }
  timer.endAt = end;
  timer.total = Math.max(timer.total, Math.round((end - Date.now()) / 1000));
  persistTimer();
  tick();
}

export function stopTimer() {
  clearInterval(tickHandle);
  clearTimeout(finishedHandle);
  timer.endAt = null;
  timer.remaining = 0;
  timer.justFinished = false;
  persistTimer();
  timerStateBus.emit();
  timerBus.emit();
}

export function dismissFinished() {
  timer.justFinished = false;
  timerStateBus.emit();
  timerBus.emit();
}

(function restoreTimer() {
  try {
    const t = JSON.parse(localStorage.getItem(REST_KEY) || 'null');
    if (t && t.endAt > Date.now() && state.active) {
      Object.assign(timer, { endAt: t.endAt, total: t.total, label: t.label });
      run();
    } else {
      localStorage.removeItem(REST_KEY);
    }
  } catch { /* ignore */ }
})();

document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

/** What comes next after finishing a set (superset partner first). */
export function nextUp(session, i) {
  const ex = session.exercises[i];
  const hasUndone = (e) => e.sets.some((x) => !x.done);
  if (ex.group) {
    const members = session.exercises.map((e, j) => (e.group === ex.group ? j : -1)).filter((j) => j >= 0);
    const pos = members.indexOf(i);
    if (pos >= 0) {
      const rotated = [...members.slice(pos + 1), ...members.slice(0, pos + 1)];
      const m = rotated.find((j) => hasUndone(session.exercises[j]));
      if (m != null) return session.exercises[m].name;
    }
  } else if (hasUndone(ex)) {
    return ex.name;
  }
  return session.exercises.slice(i + 1).find(hasUndone)?.name ?? session.exercises.find(hasUndone)?.name ?? null;
}

export { DAYS, doneSets };
