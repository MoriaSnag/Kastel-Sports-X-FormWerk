// Fitness-Check: vier Bereiche (Drücken, Ziehen, Beine, Rumpf) mit je einer Test-Übung und leichteren oder Studio-Varianten.
// Jeder Test ergibt 0–100 Punkte, der Durchschnitt das Level 1–3 (Einsteiger, Fortgeschritten, Profi). Kein DOM.
//
// Grenzen [Fortgeschritten ab, Profi ab] je Geschlecht – Startwerte, angelehnt an gängige Fitness-Normen
// (ACSM-Liegestütz-Test, US-Army/Marine-Klimmzug-Tabellen, Strength-Level-Tabellen für 1RM/Körpergewicht).
// Einheiten: 'wdh' = Wiederholungen am Stück, 'wdh60' = Wiederholungen in 60 s, 's' = Sekunden halten, 'kg' = Gewicht × Wdh → 1RM / Körpergewicht.
// f = Umrechnung einer leichteren Variante auf die Standard-Übung (z. B. 20 Knie-Liegestütze ≈ 10 Liegestütze).
export const AREAS = [
  { id: 'push', n: 'Drücken', v: [
    { ex: 'liegestuetz', n: 'Normal', u: 'wdh', m: [10, 30], w: [5, 20] },
    { ex: 'knie_liegestuetz', n: 'Auf Knien', u: 'wdh', f: 0.5, m: [10, 30], w: [5, 20] },
    { ex: 'erhoehte_liegestuetz', n: 'An der Bank', u: 'wdh', f: 0.6, m: [10, 30], w: [5, 20] },
    { ex: 'bankdruecken', n: 'Bankdrücken', u: 'kg', gym: 1, m: [0.75, 1.25], w: [0.5, 0.8] }] },
  { id: 'pull', n: 'Ziehen', v: [
    { ex: 'klimmzug', n: 'Klimmzüge', u: 'wdh', m: [3, 12], w: [1, 7] },
    { ex: 'australian', n: 'Rudern am Tisch/Stange', u: 'wdh', f: 0.33, m: [3, 12], w: [1, 7] },
    { ex: 'latzug', n: 'Latzug', u: 'kg', gym: 1, m: [0.6, 1.0], w: [0.4, 0.7] }] },
  { id: 'legs', n: 'Beine', v: [
    { ex: 'kniebeuge_kg', n: 'Kniebeugen', u: 'wdh60', m: [30, 45], w: [25, 40] },
    { ex: 'kniebeuge', n: 'Langhantel', u: 'kg', gym: 1, m: [1.0, 1.5], w: [0.75, 1.25] },
    { ex: 'kreuzheben', n: 'Kreuzheben', u: 'kg', gym: 1, m: [1.25, 2.0], w: [1.0, 1.5] }] },
  { id: 'core', n: 'Rumpf', v: [
    { ex: 'plank', n: 'Unterarmstütz', u: 's', m: [60, 120], w: [60, 120] },
    { ex: 'hollow', n: 'Hollow Hold', u: 's', f: 2, m: [60, 120], w: [60, 120] }] },
];
export const UNIT = { wdh: 'max. Wdh am Stück', wdh60: 'Wdh in 60 s', s: 'Sekunden halten', kg: 'kg × Wdh' };
/** Fragen zum Trainingsalltag: Häufigkeit (0–3) und Erfahrung (0–3). */
export const FREQ = ['gar nicht', '1–2×', '3–4×', '5+×'];
export const EXP = ['neu', '< 6 Mon.', '½–2 J.', '> 2 J.'];
/** Abstand bis zur Erinnerung an einen neuen Check. */
export const RETEST_DAYS = 42;

/** Geschätztes Maximalgewicht für 1 Wiederholung nach Epley; mehr als 12 Wdh werden wie 12 gerechnet. */
export const e1rm = (kg, reps) => !kg || !reps ? 0 : reps === 1 ? kg : kg * (1 + Math.min(reps, 12) / 30);

/** Punkte 0–100 aus einem Wert und den Grenzen [t2, t3]: t2 = 40 Punkte (Fortgeschritten), t3 = 75 (Profi), danach bis 100. */
export function points(v, [t2, t3]) {
  if (!(v > 0)) return 0;
  const p = v < t2 ? 40 * v / t2 : v < t3 ? 40 + 35 * (v - t2) / (t3 - t2) : 75 + 25 * Math.min(1, (v - t3) / (t3 - t2));
  return Math.round(Math.max(0, Math.min(100, p)));
}
export const variant = (area, ex) => { const a = AREAS.find((x) => x.id === area); return a && (a.v.find((x) => x.ex === ex) || a.v[0]); };
/** Punkte eines Tests r = { ex, v, kg } im Bereich area; sex 'f' nimmt die Frauen-Grenzen, bw = Körpergewicht für kg-Tests. */
export function testPoints(area, r, sex, bw) {
  const vt = variant(area, r && r.ex); if (!vt || !r || !(r.v > 0)) return null;
  const lim = sex === 'f' ? vt.w : vt.m;
  if (vt.u === 'kg') return r.kg > 0 ? points(e1rm(r.kg, r.v) / (bw || 75), lim) : null;
  return points(r.v * (vt.f || 1), lim);
}
/** Level nur aus den Fragen (ohne Test): Erfahrung zählt, Häufigkeit hebt eine Stufe. */
export function levelFromRoutine(freq = 0, exp = 0) {
  if (exp <= 1) return 1;
  if (exp === 2) return freq >= 2 ? 2 : 1;
  return freq >= 2 ? 3 : 2;
}
export const lvlOf = (score) => score < 40 ? 1 : score < 75 ? 2 : 3;
/**
 * Auswertung eines Checks. tests = { push: {ex, v, kg}, … }, p = Profil (sex, kg, freq, exp).
 * Liefert { score, lvl, areas: {push: 0–100 …}, weak, strong, tested }. Wer neu ist oder unter 6 Monaten trainiert,
 * kommt höchstens auf Fortgeschritten (Sehnen und Technik brauchen Zeit). Ohne Test: Level aus den Fragen.
 */
export function evaluate(tests, p = {}) {
  const areas = {};
  for (const a of AREAS) { const pt = testPoints(a.id, (tests || {})[a.id], p.sex, p.kg); if (pt !== null) areas[a.id] = pt; }
  const ks = Object.keys(areas);
  if (!ks.length) return { score: 0, lvl: levelFromRoutine(p.freq, p.exp), areas, weak: null, strong: null, tested: 0 };
  const score = Math.round(ks.reduce((s, k) => s + areas[k], 0) / ks.length);
  let lvl = lvlOf(score); if ((p.exp ?? 2) <= 1) lvl = Math.min(lvl, 2);
  const by = ks.sort((x, y) => areas[x] - areas[y]);
  return { score, lvl, areas, weak: by.length > 1 && areas[by[0]] < areas[by[by.length - 1]] - 10 ? by[0] : null, strong: by.length > 1 ? by[by.length - 1] : null, tested: ks.length };
}
export const label = (pt) => pt >= 75 ? 'stark' : pt >= 40 ? 'gut' : 'Baustelle';
/** Skill-Stufen, die nach dem Test als geschafft gelten (Calisthenics-Pläne setzen dann passend an). */
export function skillsFrom(tests) {
  const out = {}, pull = tests && tests.pull, legs = tests && tests.legs;
  if (pull && pull.ex === 'klimmzug' && pull.v >= 1) out.australian = 1;
  if (pull && pull.ex === 'australian' && pull.v >= 12) out.australian = 1;
  if (pull && pull.ex === 'klimmzug' && pull.v >= 5) out.klimmzug = 1;
  if (legs && legs.ex === 'kniebeuge_kg' && legs.v >= 30) out.kniebeuge_kg = 1;
  return out;
}
/** Muster für eine Zusatzübung im schwächsten Bereich (generate in plans.js). */
export const WEAK_PAT = { push: 'push_h dip push_v', pull: 'pull_h pull_v', legs: 'lunge knee', core: 'core_s core' };
