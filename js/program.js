// The training program: a 10-week cycle of three rotating full-body days.
// Block 1 = weeks 1–5, Block 2 = weeks 6–10. Main lifts stay; accessories rotate in Block 2.
// Each block: weeks 1–4 build effort (RIR 3 → 1), week 5 is a deload.

/** Exercise template with the same defaults as the native app. */
function ex(o) {
  return {
    startWeight: null,
    increment: 2.5,
    unit: 'kg',
    perSide: false,
    optional: false,
    warmup: null,
    cues: [],
    swaps: [],
    ...o,
  };
}

/** One position in a workout; `group` pairs exercises into supersets / paired sets. */
function slot(block1, opts = {}) {
  return { block1, block2: opts.block2 || null, group: opts.group || null };
}

export const Program = {
  name: 'Upper/Lower Full-Body A·B·C',
  weeksPerBlock: 5,
  blocks: 2,
  get cycleWeeks() { return this.weeksPerBlock * this.blocks; },
};

const dayA = {
  id: 'A',
  title: 'Workout A',
  focus: 'Strength · Incline, Pull-up, Squat',
  warmup: [
    'Easy bike / rower — 3–4 min',
    'Band pull-apart × 15, scapular pull-up × 6',
    'Bodyweight squat × 10, hip hinge × 10',
    'Optional: box jump 3 × 3 — fresh, quiet landings',
  ],
  slots: [
    slot(ex({ id: 'incline-bench', name: 'Incline Barbell Bench Press', kind: 'weighted',
      sets: 4, repLow: 4, repHigh: 6, restSec: 90, startWeight: 65, increment: 2.5,
      warmup: '20×10, 40×5, 50×3, 60×1',
      cues: ['Paired with pull-ups: bench → 90 s → pull-ups → 90 s → bench.',
        'Same bench angle (~30°) and grip every week.',
        'Add 2.5 kg once all 4 sets hit 6 reps.'],
      swaps: ['incline-db-press', 'incline-smith'] }), { group: 'A' }),
    slot(ex({ id: 'weighted-pullup', name: 'Weighted Pull-up', kind: 'bodyweight',
      sets: 4, repLow: 4, repHigh: 6, restSec: 90, startWeight: 16, increment: 2.5, unit: 'added kg',
      warmup: 'Bodyweight × 5, +8 kg × 3',
      cues: ['Dead hang to chin over bar, no kipping.',
        'Add 2.5 kg once all sets hit 6 reps.'],
      swaps: ['pullup', 'chinup', 'lat-pulldown'] }), { group: 'A' }),
    slot(ex({ id: 'back-squat', name: 'Back Squat', kind: 'weighted',
      sets: 3, repLow: 5, repHigh: 7, restSec: 180, startWeight: 92.5, increment: 2.5,
      warmup: '20×8, 50×5, 70×3, 80×1',
      cues: ['You squatted 90×8 — 92.5 for 5–7 at RIR 2 is a fair start.',
        'Add 2.5 kg once all sets hit 7 reps.'],
      swaps: ['front-squat', 'hack-squat', 'leg-press'] })),
    slot(ex({ id: 'machine-row', name: 'Machine Row', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 12, restSec: 120, startWeight: 75, increment: 5,
      cues: ['1 s squeeze with handles at the torso.'],
      swaps: ['cs-db-row', 'cable-row', 'tbar-row'] }), {
      block2: ex({ id: 'cs-db-row', name: 'Chest-Supported Dumbbell Row', kind: 'weighted',
        sets: 3, repLow: 8, repHigh: 12, restSec: 120, increment: 2, unit: 'kg / hand',
        cues: ['Elbows ~45°, pause at the top.'],
        swaps: ['machine-row', 'cable-row', 'tbar-row'] }) }),
    slot(ex({ id: 'lateral-raise', name: 'Dumbbell Lateral Raise', kind: 'weighted',
      sets: 3, repLow: 12, repHigh: 20, restSec: 30, increment: 1, unit: 'kg / hand',
      cues: ['Superset with the core move. Lead with elbows, no swinging.'],
      swaps: ['cable-lateral-raise', 'machine-lateral-raise'] }), {
      block2: ex({ id: 'cable-lateral-raise', name: 'Cable Lateral Raise', kind: 'weighted',
        sets: 3, repLow: 12, repHigh: 20, restSec: 30, increment: 1.25,
        cues: ['Cable behind the body, slight lean away.'],
        swaps: ['lateral-raise', 'machine-lateral-raise'] }),
      group: 'B' }),
    slot(ex({ id: 'hanging-knee-raise', name: 'Hanging Knee Raise', kind: 'reps',
      sets: 3, repLow: 10, repHigh: 15, restSec: 75,
      cues: ["Curl the pelvis up, don't just lift the knees."],
      swaps: ['hanging-leg-raise', 'cable-crunch', 'ab-wheel'] }), {
      block2: ex({ id: 'hanging-leg-raise', name: 'Hanging Leg Raise', kind: 'reps',
        sets: 3, repLow: 8, repHigh: 12, restSec: 75,
        cues: ['Slow lowering, no swinging.'],
        swaps: ['hanging-knee-raise', 'cable-crunch', 'ab-wheel'] }),
      group: 'B' }),
    slot(ex({ id: 'ez-curl', name: 'EZ-Bar Curl', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 12, restSec: 30, increment: 2.5,
      cues: ['Superset with triceps. Elbows still, 2 s lowering.'],
      swaps: ['db-curl', 'bayesian-curl', 'preacher-curl'] }), {
      block2: ex({ id: 'bayesian-curl', name: 'Bayesian Cable Curl', kind: 'weighted',
        sets: 3, repLow: 10, repHigh: 15, restSec: 30, increment: 1.25, perSide: true,
        cues: ['Face away from the cable, arm behind you — stretch focus.'],
        swaps: ['ez-curl', 'db-curl', 'incline-db-curl'] }),
      group: 'C' }),
    slot(ex({ id: 'oh-cable-ext', name: 'Overhead Cable Triceps Extension', kind: 'weighted',
      sets: 3, repLow: 10, repHigh: 15, restSec: 75, increment: 2.5,
      cues: ['Long-head stretch at the bottom, elbows in.'],
      swaps: ['skull-crusher', 'rope-pushdown', 'db-oh-ext'] }), { group: 'C' }),
  ],
};

const dayB = {
  id: 'B',
  title: 'Workout B',
  focus: 'Flat Bench, Hinge, Single-leg',
  warmup: [
    'Easy bike / rower — 3–4 min',
    'Reverse lunge × 6 / side, hip hinge × 10',
    'Push-up × 8, band row × 12',
    'Optional: broad jump 3 × 3',
  ],
  slots: [
    slot(ex({ id: 'flat-bench', name: 'Flat Barbell Bench Press', kind: 'weighted',
      sets: 3, repLow: 6, repHigh: 8, restSec: 180, startWeight: 75, increment: 2.5,
      warmup: '20×10, 40×5, 60×3, 70×1',
      cues: ['You did 75×6×3 — build to 75×8×3, then add 2.5 kg.',
        'Use safeties or a spotter.'],
      swaps: ['db-bench', 'machine-press'] })),
    slot(ex({ id: 'rdl', name: 'Romanian Deadlift', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 10, restSec: 150, startWeight: 50, increment: 5,
      warmup: '20×8, 40×5',
      cues: ['Barbell RDL replaces the 8 kg DB version — that was too light to grow hamstrings.',
        'Start ~50 kg and add 5 kg a session while the back stays flat.',
        'Hips back, bar on the legs, stop when the hamstrings stop stretching.'],
      swaps: ['db-rdl', 'trap-bar-dl', 'hip-thrust'] })),
    slot(ex({ id: 'cable-row', name: 'Seated Cable Row', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 12, restSec: 60, increment: 5,
      cues: ['Paired with shoulder press: row → 60 s → press → 90 s.'],
      swaps: ['machine-row', 'cs-db-row', 'lat-pulldown'] }), {
      block2: ex({ id: 'sa-db-row', name: 'Single-Arm Dumbbell Row', kind: 'weighted',
        sets: 3, repLow: 8, repHigh: 12, restSec: 60, increment: 2, unit: 'kg / hand', perSide: true,
        cues: ['Pull to the hip, full stretch at the bottom.'],
        swaps: ['cable-row', 'machine-row', 'lat-pulldown'] }),
      group: 'A' }),
    slot(ex({ id: 'db-shoulder-press', name: 'Seated Dumbbell Shoulder Press', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 12, restSec: 90, startWeight: 18, increment: 2, unit: 'kg / hand',
      cues: ['You did 18×10 — go to 20s once 18×12 on all sets.'],
      swaps: ['machine-shoulder-press', 'ohp'] }), {
      block2: ex({ id: 'machine-shoulder-press', name: 'Machine Shoulder Press', kind: 'weighted',
        sets: 3, repLow: 8, repHigh: 12, restSec: 90, increment: 5,
        swaps: ['db-shoulder-press', 'ohp'] }),
      group: 'A' }),
    slot(ex({ id: 'bss', name: 'Bulgarian Split Squat', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 10, restSec: 90, startWeight: 12, increment: 2, unit: 'kg / hand', perSide: true,
      cues: ['Second quad stimulus of the week. Start light if balance limits you.'],
      swaps: ['walking-lunge', 'leg-press', 'hack-squat'] }), {
      block2: ex({ id: 'walking-lunge', name: 'Dumbbell Walking Lunge', kind: 'weighted',
        sets: 3, repLow: 10, repHigh: 12, restSec: 90, increment: 2, unit: 'kg / hand', perSide: true,
        swaps: ['bss', 'leg-press'] }) }),
    slot(ex({ id: 'hammer-curl', name: 'Hammer Curl', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 12, restSec: 30, startWeight: 16, increment: 2, unit: 'kg / hand',
      cues: ['Superset with pushdowns.'],
      swaps: ['rope-hammer-curl', 'db-curl'] }), { group: 'B' }),
    slot(ex({ id: 'rope-pushdown', name: 'Rope Pushdown', kind: 'weighted',
      sets: 3, repLow: 10, repHigh: 15, restSec: 75, startWeight: 28.5, increment: 2.5,
      cues: ['Spread the rope at the bottom, elbows pinned.'],
      swaps: ['bar-pushdown', 'oh-cable-ext', 'skull-crusher'] }), { group: 'B' }),
    slot(ex({ id: 'calf-raise', name: 'Standing Calf Raise', kind: 'weighted',
      sets: 3, repLow: 10, repHigh: 15, restSec: 30, increment: 5,
      cues: ['2 s pause in the bottom stretch.'],
      swaps: ['seated-calf-raise', 'leg-press-calf'] }), { group: 'C' }),
    slot(ex({ id: 'pallof', name: 'Pallof Press', kind: 'reps',
      sets: 3, repLow: 10, repHigh: 12, restSec: 60, perSide: true,
      cues: ["Pause 2 s with arms extended, torso doesn't rotate."],
      swaps: ['side-plank', 'cable-woodchop'] }), {
      block2: ex({ id: 'side-plank', name: 'Side Plank', kind: 'timed',
        sets: 3, repLow: 30, repHigh: 45, restSec: 45, perSide: true,
        swaps: ['pallof', 'cable-woodchop'] }),
      group: 'C' }),
  ],
};

const dayC = {
  id: 'C',
  title: 'Workout C',
  focus: 'Volume · Incline, Pull-up, Legs',
  warmup: [
    'Easy bike / rower — 3–4 min',
    'Scapular pull-up × 6, push-up × 8',
    'Bodyweight squat × 10, leg swings × 10',
    'Optional: low pogo jumps 2 × 15',
  ],
  slots: [
    slot(ex({ id: 'incline-bench', name: 'Incline Barbell Bench Press', kind: 'weighted',
      sets: 3, repLow: 8, repHigh: 12, restSec: 90, startWeight: 55, increment: 2.5,
      warmup: '20×10, 40×5',
      cues: ['Paired with pull-ups, 90 s between each.',
        'You did 55×9 — add weight once 3×12.'],
      swaps: ['incline-db-press', 'incline-smith'] }), {
      block2: ex({ id: 'incline-db-press', name: 'Incline Dumbbell Press', kind: 'weighted',
        sets: 3, repLow: 8, repHigh: 12, restSec: 90, increment: 2, unit: 'kg / hand',
        cues: ['Deeper stretch than the barbell; same ~30° angle.'],
        swaps: ['incline-bench', 'incline-smith'] }),
      group: 'A' }),
    slot(ex({ id: 'pullup', name: 'Pull-up', kind: 'bodyweight',
      sets: 3, repLow: 6, repHigh: 10, restSec: 90, startWeight: 0, increment: 2.5, unit: 'added kg',
      cues: ['Bodyweight. Once 3×10, add 2.5 kg.'],
      swaps: ['chinup', 'lat-pulldown'] }), {
      block2: ex({ id: 'chinup', name: 'Chin-up', kind: 'bodyweight',
        sets: 3, repLow: 6, repHigh: 10, restSec: 90, startWeight: 0, increment: 2.5, unit: 'added kg',
        cues: ['Supinated grip — extra biceps work.'],
        swaps: ['pullup', 'lat-pulldown'] }),
      group: 'A' }),
    slot(ex({ id: 'leg-press', name: 'Leg Press', kind: 'weighted',
      sets: 3, repLow: 10, repHigh: 15, restSec: 120, increment: 10,
      cues: ["Replaces a second back squat — similar quad stimulus, less fatigue for A's squat.",
        'Deep as your hips allow without the low back lifting.'],
      swaps: ['hack-squat', 'back-squat', 'bss'] }), {
      block2: ex({ id: 'hack-squat', name: 'Hack Squat', kind: 'weighted',
        sets: 3, repLow: 8, repHigh: 12, restSec: 120, increment: 5,
        swaps: ['leg-press', 'back-squat'] }) }),
    slot(ex({ id: 'leg-curl', name: 'Seated Leg Curl', kind: 'weighted',
      sets: 3, repLow: 10, repHigh: 15, restSec: 90, increment: 5,
      cues: ['Lean forward for a bigger hamstring stretch.'],
      swaps: ['lying-leg-curl', 'nordic-curl'] }), {
      block2: ex({ id: 'lying-leg-curl', name: 'Lying Leg Curl', kind: 'weighted',
        sets: 3, repLow: 10, repHigh: 15, restSec: 90, increment: 5,
        swaps: ['leg-curl', 'nordic-curl'] }) }),
    slot(ex({ id: 'lateral-raise', name: 'Dumbbell Lateral Raise', kind: 'weighted',
      sets: 3, repLow: 12, repHigh: 20, restSec: 30, increment: 1, unit: 'kg / hand',
      cues: ['Superset with reverse fly.'],
      swaps: ['cable-lateral-raise', 'machine-lateral-raise'] }), {
      block2: ex({ id: 'cable-lateral-raise', name: 'Cable Lateral Raise', kind: 'weighted',
        sets: 3, repLow: 12, repHigh: 20, restSec: 30, increment: 1.25,
        swaps: ['lateral-raise', 'machine-lateral-raise'] }),
      group: 'B' }),
    slot(ex({ id: 'reverse-fly', name: 'Dumbbell Reverse Fly', kind: 'weighted',
      sets: 3, repLow: 12, repHigh: 20, restSec: 60, startWeight: 7, increment: 1, unit: 'kg / hand',
      swaps: ['reverse-pec-deck', 'face-pull'] }), {
      block2: ex({ id: 'reverse-pec-deck', name: 'Reverse Pec Deck', kind: 'weighted',
        sets: 3, repLow: 12, repHigh: 20, restSec: 60, increment: 2.5,
        swaps: ['reverse-fly', 'face-pull'] }),
      group: 'B' }),
    slot(ex({ id: 'incline-db-curl', name: 'Incline Dumbbell Curl', kind: 'weighted',
      sets: 3, repLow: 10, repHigh: 15, restSec: 30, increment: 2, unit: 'kg / hand',
      cues: ['Superset with triceps. Arms hang behind the body.'],
      swaps: ['preacher-curl', 'db-curl', 'bayesian-curl'] }), {
      block2: ex({ id: 'preacher-curl', name: 'Preacher Curl', kind: 'weighted',
        sets: 3, repLow: 10, repHigh: 15, restSec: 30, increment: 2.5,
        swaps: ['incline-db-curl', 'ez-curl'] }),
      group: 'C' }),
    slot(ex({ id: 'skull-crusher', name: 'EZ-Bar Skull Crusher', kind: 'weighted',
      sets: 3, repLow: 10, repHigh: 15, restSec: 75, increment: 2.5,
      cues: ['Lower behind the head for more stretch.'],
      swaps: ['db-oh-ext', 'oh-cable-ext', 'dips'] }), {
      block2: ex({ id: 'dips', name: 'Dips', kind: 'bodyweight',
        sets: 3, repLow: 8, repHigh: 12, restSec: 75, startWeight: 0, increment: 2.5, unit: 'added kg',
        cues: ['Upright torso for triceps; stop if shoulders complain.'],
        swaps: ['skull-crusher', 'db-oh-ext'] }),
      group: 'C' }),
    slot(ex({ id: 'calf-raise', name: 'Standing Calf Raise', kind: 'weighted',
      sets: 3, repLow: 12, repHigh: 20, restSec: 30, increment: 5,
      swaps: ['seated-calf-raise', 'leg-press-calf'] }), { group: 'D' }),
    slot(ex({ id: 'ab-wheel', name: 'Ab Wheel', kind: 'reps',
      sets: 3, repLow: 8, repHigh: 12, restSec: 75,
      cues: ['Only the range you control without the low back sagging.'],
      swaps: ['cable-crunch', 'hanging-leg-raise'] }), {
      block2: ex({ id: 'cable-crunch', name: 'Cable Crunch', kind: 'weighted',
        sets: 3, repLow: 10, repHigh: 15, restSec: 75, increment: 5,
        swaps: ['ab-wheel', 'hanging-leg-raise'] }),
      group: 'D' }),
  ],
};

export const DAYS = [dayA, dayB, dayC];

export function day(id) {
  return DAYS.find((d) => d.id === id) || null;
}

export function slotExercise(s, block) {
  return block === 2 ? (s.block2 || s.block1) : s.block1;
}

export function nextDay(dayId) {
  switch ((dayId || '').toUpperCase()) {
    case 'A': return 'B';
    case 'B': return 'C';
    default: return 'A';
  }
}

/** Deload: half the sets (at least 2). */
export function setsFor(t, deload) {
  return deload ? Math.max(2, Math.ceil(t.sets / 2)) : t.sets;
}

export function targetText(t, setCount = t.sets) {
  const reps = t.repLow === t.repHigh ? `${t.repLow}` : `${t.repLow}–${t.repHigh}`;
  const suffix = t.kind === 'timed' ? ' s' : '';
  return `${setCount} × ${reps}${suffix}${t.perSide ? ' / side' : ''}`;
}

export const hasWeight = (kind) => kind === 'weighted' || kind === 'bodyweight';

/** Swap targets. When swapping, sets/reps/rest stay from the original slot. */
const lib = (name, kind, unit, increment, perSide = false) => ({ name, kind, unit, increment, perSide });

export const LIBRARY = {
  'incline-bench': lib('Incline Barbell Bench Press', 'weighted', 'kg', 2.5),
  'incline-db-press': lib('Incline Dumbbell Press', 'weighted', 'kg / hand', 2),
  'incline-smith': lib('Incline Smith Machine Press', 'weighted', 'kg', 2.5),
  'flat-bench': lib('Flat Barbell Bench Press', 'weighted', 'kg', 2.5),
  'db-bench': lib('Dumbbell Bench Press', 'weighted', 'kg / hand', 2),
  'machine-press': lib('Machine Chest Press', 'weighted', 'kg', 5),
  'weighted-pullup': lib('Weighted Pull-up', 'bodyweight', 'added kg', 2.5),
  'pullup': lib('Pull-up', 'bodyweight', 'added kg', 2.5),
  'chinup': lib('Chin-up', 'bodyweight', 'added kg', 2.5),
  'lat-pulldown': lib('Lat Pulldown', 'weighted', 'kg', 5),
  'back-squat': lib('Back Squat', 'weighted', 'kg', 2.5),
  'front-squat': lib('Front Squat', 'weighted', 'kg', 2.5),
  'hack-squat': lib('Hack Squat', 'weighted', 'kg', 5),
  'leg-press': lib('Leg Press', 'weighted', 'kg', 10),
  'bss': lib('Bulgarian Split Squat', 'weighted', 'kg / hand', 2, true),
  'walking-lunge': lib('Dumbbell Walking Lunge', 'weighted', 'kg / hand', 2, true),
  'machine-row': lib('Machine Row', 'weighted', 'kg', 5),
  'cs-db-row': lib('Chest-Supported Dumbbell Row', 'weighted', 'kg / hand', 2),
  'cable-row': lib('Seated Cable Row', 'weighted', 'kg', 5),
  'tbar-row': lib('T-Bar Row', 'weighted', 'kg', 2.5),
  'sa-db-row': lib('Single-Arm Dumbbell Row', 'weighted', 'kg / hand', 2, true),
  'rdl': lib('Romanian Deadlift', 'weighted', 'kg', 5),
  'db-rdl': lib('Dumbbell Romanian Deadlift', 'weighted', 'kg / hand', 2),
  'trap-bar-dl': lib('Trap Bar Deadlift', 'weighted', 'kg', 5),
  'hip-thrust': lib('Barbell Hip Thrust', 'weighted', 'kg', 5),
  'leg-curl': lib('Seated Leg Curl', 'weighted', 'kg', 5),
  'lying-leg-curl': lib('Lying Leg Curl', 'weighted', 'kg', 5),
  'nordic-curl': lib('Nordic Curl', 'reps', '', 0),
  'db-shoulder-press': lib('Seated Dumbbell Shoulder Press', 'weighted', 'kg / hand', 2),
  'machine-shoulder-press': lib('Machine Shoulder Press', 'weighted', 'kg', 5),
  'ohp': lib('Standing Overhead Press', 'weighted', 'kg', 2.5),
  'lateral-raise': lib('Dumbbell Lateral Raise', 'weighted', 'kg / hand', 1),
  'cable-lateral-raise': lib('Cable Lateral Raise', 'weighted', 'kg', 1.25),
  'machine-lateral-raise': lib('Machine Lateral Raise', 'weighted', 'kg', 2.5),
  'reverse-fly': lib('Dumbbell Reverse Fly', 'weighted', 'kg / hand', 1),
  'reverse-pec-deck': lib('Reverse Pec Deck', 'weighted', 'kg', 2.5),
  'face-pull': lib('Face Pull', 'weighted', 'kg', 2.5),
  'ez-curl': lib('EZ-Bar Curl', 'weighted', 'kg', 2.5),
  'db-curl': lib('Dumbbell Curl', 'weighted', 'kg / hand', 2),
  'bayesian-curl': lib('Bayesian Cable Curl', 'weighted', 'kg', 1.25, true),
  'incline-db-curl': lib('Incline Dumbbell Curl', 'weighted', 'kg / hand', 2),
  'preacher-curl': lib('Preacher Curl', 'weighted', 'kg', 2.5),
  'hammer-curl': lib('Hammer Curl', 'weighted', 'kg / hand', 2),
  'rope-hammer-curl': lib('Rope Hammer Curl', 'weighted', 'kg', 2.5),
  'rope-pushdown': lib('Rope Pushdown', 'weighted', 'kg', 2.5),
  'bar-pushdown': lib('Straight-Bar Pushdown', 'weighted', 'kg', 2.5),
  'oh-cable-ext': lib('Overhead Cable Triceps Extension', 'weighted', 'kg', 2.5),
  'skull-crusher': lib('EZ-Bar Skull Crusher', 'weighted', 'kg', 2.5),
  'db-oh-ext': lib('Dumbbell Overhead Triceps Extension', 'weighted', 'kg', 2),
  'dips': lib('Dips', 'bodyweight', 'added kg', 2.5),
  'calf-raise': lib('Standing Calf Raise', 'weighted', 'kg', 5),
  'seated-calf-raise': lib('Seated Calf Raise', 'weighted', 'kg', 5),
  'leg-press-calf': lib('Leg Press Calf Raise', 'weighted', 'kg', 10),
  'hanging-knee-raise': lib('Hanging Knee Raise', 'reps', '', 0),
  'hanging-leg-raise': lib('Hanging Leg Raise', 'reps', '', 0),
  'cable-crunch': lib('Cable Crunch', 'weighted', 'kg', 5),
  'ab-wheel': lib('Ab Wheel', 'reps', '', 0),
  'pallof': lib('Pallof Press', 'reps', '', 0, true),
  'side-plank': lib('Side Plank', 'timed', '', 0, true),
  'cable-woodchop': lib('Cable Woodchop', 'weighted', 'kg', 2.5, true),
};

/** Maps names from the old web app (and other spellings) onto library keys. */
const ALIASES = {
  'incline barbell bench press': 'incline-bench',
  'weighted pull-ups': 'weighted-pullup',
  'weighted pull-up': 'weighted-pullup',
  'pull-ups': 'pullup',
  'bodyweight pull-ups': 'pullup',
  'back squat': 'back-squat',
  'machine row': 'machine-row',
  'hamstring curl': 'leg-curl',
  'seated leg curl': 'leg-curl',
  'flat barbell bench press': 'flat-bench',
  'dumbbell romanian deadlift': 'db-rdl',
  'romanian deadlift': 'rdl',
  'bulgarian split squat': 'bss',
  'seated dumbbell shoulder press': 'db-shoulder-press',
  'rope pushdown': 'rope-pushdown',
  'hammer curl': 'hammer-curl',
  'pallof press': 'pallof',
  'dumbbell reverse fly': 'reverse-fly',
  'standing calf raise': 'calf-raise',
  'ab wheel': 'ab-wheel',
  'side plank': 'side-plank',
  'dumbbell lateral raise': 'lateral-raise',
  'seated cable row': 'cable-row',
};

export function keyForName(raw) {
  let name = raw.toLowerCase();
  // Old web app marked volume-day variants with " — Volume".
  for (const sep of [' — ', ' – ', ' - ']) {
    const i = name.indexOf(sep);
    if (i >= 0) name = name.slice(0, i);
  }
  name = name.trim();
  if (ALIASES[name]) return ALIASES[name];
  const hit = Object.entries(LIBRARY).find(([, v]) => v.name.toLowerCase() === name);
  if (hit) return hit[0];
  return name.replace(/'/g, '').split(/[^a-z0-9]+/).filter(Boolean).join('-');
}
