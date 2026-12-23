import { Program, hasWeight } from './program.js';

// ---------- dates ----------

/** ISO-8601 without milliseconds, the format the native app reads and writes. */
export function iso(date = new Date()) {
  return new Date(date).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Monday 00:00 (local time) of the week containing `date`. */
export function mondayOf(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

const DAY_MS = 86400000;

/** Whole weeks between the Monday of `start` and the Monday of `now` (DST-safe). */
export function weeksBetween(start, now = new Date()) {
  const days = Math.round((mondayOf(now) - mondayOf(start)) / DAY_MS);
  return Math.max(0, Math.floor(days / 7));
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

// ---------- program position ----------

export function weekInfo(index) {
  const inCycle = index % Program.cycleWeeks;
  const w = {
    cycle: Math.floor(index / Program.cycleWeeks) + 1,
    block: Math.floor(inCycle / Program.weeksPerBlock) + 1,
    weekInBlock: (inCycle % Program.weeksPerBlock) + 1,
    weekInCycle: inCycle + 1,
  };
  w.isDeload = w.weekInBlock === Program.weeksPerBlock;
  w.label = `Block ${w.block} · Week ${w.weekInBlock} of ${Program.weeksPerBlock}`;
  switch (w.weekInBlock) {
    case 1: w.rirText = 'Leave ~3 reps in reserve'; w.rirShort = 'RIR 3'; w.targetRIR = 3; break;
    case 2: case 3: w.rirText = 'Leave ~2 reps in reserve'; w.rirShort = 'RIR 2'; w.targetRIR = 2; break;
    case 4: w.rirText = 'Push: ~1 rep in reserve (isolation 0–1)'; w.rirShort = 'RIR 1'; w.targetRIR = 1; break;
    default: w.rirText = 'Deload: ½ the sets, ~10% lighter, stay well short of failure'; w.rirShort = 'Deload'; w.targetRIR = 4;
  }
  return w;
}

// ---------- formatting ----------

const fmtDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const fmtDayYear = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const fmtMonth = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const fmtToday = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
const fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const fmtShort = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

export const Fmt = {
  weight(w) {
    if (w == null || Number.isNaN(w)) return '–';
    return String(Math.round(w * 1000) / 1000);
  },
  clock(sec) {
    const s = Math.max(0, Math.round(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  },
  set(s, kind) {
    switch (kind) {
      case 'weighted': return `${Fmt.weight(s.weight)}×${s.reps ?? 0}`;
      case 'bodyweight': {
        const w = s.weight ?? 0;
        return w === 0 ? `BW×${s.reps ?? 0}` : `+${Fmt.weight(w)}×${s.reps ?? 0}`;
      }
      case 'reps': return `${s.reps ?? 0}`;
      default: return `${s.durationSec ?? 0}s`;
    }
  },
  summary(ex) {
    return doneSets(ex).map((s) => Fmt.set(s, ex.kind)).join(', ');
  },
  day: (d) => fmtDay.format(new Date(d)),
  dayYear: (d) => fmtDayYear.format(new Date(d)),
  month: (d) => fmtMonth.format(new Date(d)),
  today: (d = new Date()) => fmtToday.format(d),
  time: (d) => fmtTime.format(new Date(d)),
  short: (d) => fmtShort.format(new Date(d)),
};

/** Epley estimated 1RM. For bodyweight moves only the added load counts, so it's a relative trend. */
export function e1rm(weight, reps) {
  if (!(reps > 0)) return weight;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

// ---------- logged data helpers ----------

export const doneSets = (ex) => ex.sets.filter((s) => s.done);
export const doneSetCount = (session) => session.exercises.reduce((n, e) => n + doneSets(e).length, 0);

export function durationText(session) {
  if (!session.endDate) return null;
  const mins = Math.floor((new Date(session.endDate) - new Date(session.date)) / 60000);
  return mins > 0 && mins < 600 ? `${mins} min` : null;
}

export function exerciseTargetText(ex) {
  const reps = ex.repLow === ex.repHigh ? `${ex.repLow}` : `${ex.repLow}–${ex.repHigh}`;
  const suffix = ex.kind === 'timed' ? ' s' : '';
  return `${ex.sets.length} × ${reps}${suffix}${ex.perSide ? ' / side' : ''}`;
}

/** Labels like "A1", "A2" for items sharing a superset group. */
export function supersetLabels(items, groupOf = (x) => x.group) {
  const totals = {};
  for (const x of items) { const g = groupOf(x); if (g) totals[g] = (totals[g] || 0) + 1; }
  const counts = {};
  return items.map((x) => {
    const g = groupOf(x);
    if (!g || totals[g] < 2) return null;
    counts[g] = (counts[g] || 0) + 1;
    return `${g}${counts[g]}`;
  });
}

// ---------- progression ----------
// Double progression: work inside the rep range at a fixed load; when every set reaches
// the top of the range, add the smallest increment and start again at the bottom.

/** Most recent performance of `key`, preferring the same workout day (A's incline ≠ C's incline). */
export function lastPerformance(key, dayId, history, excludingId = null) {
  let anyDay = null;
  // Deload sessions are deliberately light, so they never drive progression.
  for (let i = history.length - 1; i >= 0; i--) {
    const s = history[i];
    if (s.id === excludingId || s.isDeload) continue;
    const ex = s.exercises.find((e) => e.key === key && doneSets(e).length > 0);
    if (!ex) continue;
    if (s.dayId === dayId) return { session: s, exercise: ex };
    if (!anyDay) anyDay = { session: s, exercise: ex };
  }
  return anyDay;
}

export function roundDown(w, inc) {
  if (!(inc > 0)) return w;
  return Math.round(Math.floor(w / inc + 1e-9) * inc * 1000) / 1000;
}

const repeat = (v, n) => Array.from({ length: n }, () => v);

export function suggest(t, sets, last, deload) {
  const low = t.repLow, high = t.repHigh;
  const unit = t.kind === 'bodyweight' ? 'kg added' : t.unit;

  if (!last || doneSets(last).length === 0) {
    if (t.kind === 'timed') {
      return { weight: null, reps: [], durationSec: low, text: `Aim for ${low}–${high} s`, trend: 'new' };
    }
    if (t.startWeight != null) {
      const w = t.startWeight;
      const wText = t.kind === 'bodyweight' && w === 0 ? 'bodyweight' : `${Fmt.weight(w)} ${unit}`;
      return {
        weight: deload ? roundDown(w * 0.9, t.increment) : w,
        reps: repeat(low, sets),
        text: deload ? `Deload — start ~10% under ${wText}` : `Start at ${wText}`,
        trend: deload ? 'deload' : 'new',
      };
    }
    const txt = hasWeight(t.kind)
      ? `First time — pick a load you could lift ~${high + 2} times`
      : `Aim for ${low}–${high} clean reps`;
    return { weight: t.kind === 'bodyweight' ? 0 : null, reps: repeat(low, sets), text: txt, trend: 'new' };
  }

  const done = doneSets(last);
  const sameScheme = last.repLow === low && last.repHigh === high;

  if (t.kind === 'timed') {
    const durations = done.map((s) => s.durationSec).filter((v) => v != null);
    const best = durations.length ? Math.min(...durations) : low;
    const target = best >= high ? high : Math.min(high, best + 5);
    return {
      weight: null, reps: [], durationSec: target,
      text: best >= high ? 'Top of range — make it harder' : `Hold ${target} s (+5 s)`,
      trend: best >= high ? 'same' : 'up',
    };
  }

  if (t.kind === 'reps') {
    const reps = done.map((s) => s.reps).filter((v) => v != null);
    const allTop = reps.length >= sets && reps.every((r) => r >= high);
    const perSet = Array.from({ length: sets }, (_, i) => (i < reps.length ? Math.min(high, Math.max(low, reps[i])) : low));
    return {
      weight: null, reps: perSet,
      text: allTop ? `All sets at ${high} — slow the tempo or pause` : 'Beat last time: one more rep somewhere',
      trend: allTop ? 'same' : 'up',
    };
  }

  // weighted / bodyweight
  if (!sameScheme) {
    // Different rep scheme (e.g. imported from the old plan): use the planned start
    // weight, or convert the best set to this rep range via estimated 1RM.
    if (t.startWeight != null) {
      const w = t.startWeight;
      const wText = t.kind === 'bodyweight' && w === 0 ? 'bodyweight' : `${Fmt.weight(w)} ${unit}`;
      return {
        weight: deload ? roundDown(w * 0.9, t.increment) : w,
        reps: repeat(low, sets),
        text: deload ? 'Deload — ~10% lighter, easy reps' : `New rep range — start at ${wText}`,
        trend: deload ? 'deload' : 'new',
      };
    }
    if (t.kind === 'weighted') {
      const best = Math.max(0, ...done.map((s) => e1rm(s.weight ?? 0, s.reps ?? 0)));
      if (best > 0) {
        let w = roundDown(best / (1 + (low + 2) / 30), Math.max(t.increment, 0.5));
        if (deload) w = roundDown(w * 0.9, t.increment);
        return {
          weight: w, reps: repeat(low, sets),
          text: `New rep range — ${Fmt.weight(w)} ${unit} estimated from your best set`, trend: 'new',
        };
      }
    }
  }

  const weights = done.map((s) => s.weight).filter((v) => v != null);
  const top = weights.length ? Math.max(...weights) : 0;
  const atTop = done.filter((s) => (s.weight ?? 0) === top);
  const topReps = atTop.map((s) => s.reps).filter((v) => v != null);
  const belowRange = topReps.filter((r) => r < low).length;

  let weight = top, reps, text, trend;

  if (belowRange * 2 > topReps.length) {
    // Most sets at the top weight missed the range: drop back.
    const lighter = done.filter((s) => (s.reps ?? 0) >= low).map((s) => s.weight).filter((w) => w != null && w < top);
    weight = lighter.length ? Math.max(...lighter) : Math.max(0, top - t.increment);
    reps = repeat(low, sets);
    text = `${Fmt.weight(top)} fell under ${low} reps — build at ${Fmt.weight(weight)} first`;
    trend = 'down';
  } else if (atTop.length >= sets && topReps.every((r) => r >= high) && t.increment > 0) {
    weight = Math.round((top + t.increment) * 1000) / 1000;
    reps = repeat(low, sets);
    text = `Hit ${high} on every set — add ${Fmt.weight(t.increment)} ${t.kind === 'bodyweight' ? 'kg' : ''}`.trim();
    trend = 'up';
  } else {
    const prev = done.map((s) => ((s.weight ?? 0) === top ? (s.reps ?? low) : low));
    reps = Array.from({ length: sets }, (_, i) => (i < prev.length ? Math.min(high, Math.max(low, prev[i])) : low));
    text = `Same load — beat ${Fmt.summary(last)}`;
    trend = 'same';
  }

  if (deload) {
    weight = roundDown(weight * 0.9, t.increment);
    reps = repeat(low, sets);
    text = 'Deload — ~10% lighter, easy reps';
    trend = 'deload';
  }
  return { weight, reps, durationSec: null, text, trend };
}
