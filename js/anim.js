import { armCircle } from './rom.js';
// Animierte Figur für Übungen ohne Foto. Jede Bewegung besteht aus zwei Haltungen (a → b → a),
// angegeben über Hüfte h, Schulter s, Hand ha, Fuß f (Seitenansicht, Blick nach rechts, Boden bei y = 90).
// Ellbogen und Knie werden berechnet. Neue Bewegungen: Eintrag in MOVES, Zuordnung in BY_ID oder BY_PAT.
export const L = { torso: 26, arm: 13, leg: 17 };
const STAND = { h: [50, 56], s: [50, 30], ha: [53, 55], f: [50, 90] };
/** Kreis-Bewegung aus n Schritten: a = erster Schritt, k = die übrigen, b = wieder der erste (zusammen mit loop: 1). */
const ring = (steps, fn, base = {}) => { const P = steps.map(fn); return { a: { ...STAND, ...base, ...P[0] }, k: P.slice(1), b: { ...P[0] } }; };
// Armkreisen: Richtungen (vorn, oben, außen) → Handpunkt um die Schulter (26 Einheiten = 0,634 m, etwas weiter als der Arm reicht – so bleibt er gestreckt; Schulterbreite 0,192 m)
const ARMC = armCircle(12).map(([f, u, o]) => { const n = Math.hypot(f, u) || 1; return [+(50 + 26 * f / n).toFixed(1), +(30 - 26 * u / n).toFixed(1), +(0.192 + 0.634 * o).toFixed(3)]; });
const HANG = { h: [50, 60], s: [50, 34], ha: [50, 8], f: [50, 94] };
const PUSH = { h: [44, 74], s: [70, 62], ha: [72, 90], f: [14, 90] };
const SUPPORT = { h: [50, 56], s: [50, 30], ha: [50, 56], f: [38, 80] };
const BAR = ['bar', 50, 8], FLOOR = ['floor'];

const MOVES = {
  stand: { a: STAND, b: { s: [50, 29] }, p: [FLOOR], hold: 1 },
  pushup: { a: PUSH, b: { h: [47.5, 84.3], s: [73, 80] }, p: [FLOOR] },
  kneepush: { a: { ...PUSH, h: [44, 73], f: [20, 80] }, b: { h: [44, 80], s: [70, 80] }, p: [FLOOR] },
  archer: { a: { ...PUSH, ha2: [86, 90] }, b: { h: [47.5, 84.3], s: [73, 80] }, p: [FLOOR] },
  ppush: { a: { ...PUSH, s: [78, 64], h: [50, 72], f: [20, 90] }, b: { s: [79, 80], h: [53.5, 84.3] }, p: [FLOOR] },
  pike: { a: { h: [46, 48], s: [66, 68], ha: [74, 90], f: [28, 90] }, b: { h: [48, 54], s: [72, 82] }, p: [FLOOR] },
  pikehi: { a: { h: [40, 40], s: [62, 66], ha: [70, 90], f: [14, 66] }, b: { h: [42, 46], s: [68, 82] }, p: [FLOOR, ['box', 4, 66, 20]] },
  hund: { a: { h: [46, 48], s: [66, 68], ha: [76, 90], f: [26, 90] }, b: { h: [45, 46] }, p: [FLOOR], hold: 1 },
  hs: { a: { ha: [50, 90], s: [50, 64], h: [50, 38], f: [50, 4] }, b: { h: [51, 38], f: [48, 4] }, p: [FLOOR], hold: 1 },
  hswall: { a: { ha: [42, 90], s: [40, 64], h: [38, 38], f: [33, 5] }, b: { h: [39, 38] }, p: [FLOOR, ['wall', 30]], hold: 1 },
  hspu: { a: { ha: [50, 90], s: [50, 64], h: [50, 38], f: [50, 4] }, b: { s: [50, 79], h: [50, 53], f: [50, 19] }, p: [FLOOR] },
  wallwalk: { a: { ...PUSH, f: [22, 90], h: [50, 74], s: [76, 62], ha: [78, 90] }, b: { ha: [36, 90], s: [34, 64], h: [28, 39], f: [20, 6] }, p: [FLOOR, ['wall', 16]], dur: 3.4 },
  crow: { a: { ha: [58, 90], s: [56, 68], h: [38, 60], f: [36, 68] }, b: { h: [38, 58], f: [36, 66] }, p: [FLOOR], hold: 1 },
  lean: { a: PUSH, b: { h: [50, 73], s: [79, 65] }, p: [FLOOR], hold: 1 },
  pltuck: { a: { ha: [52, 90], s: [60, 65], h: [38, 60], f: [48, 74] }, b: { h: [38, 58], f: [48, 72] }, p: [FLOOR], hold: 1 },
  pladv: { ed: 1, a: { ha: [60, 89.5], ha2: [60, 89.5], s: [65, 72], h: [46, 69], f: [32, 79], f2: [32, 79], k: [50, 82], k2: [50, 82] }, b: { h: [46, 68], f: [32, 78], f2: [32, 78], k: [50, 81], k2: [50, 81] }, p: [FLOOR], hold: 1 },
  planche: { a: { ha: [52, 90], s: [60, 65], h: [34, 63], f: [0, 62] }, b: { h: [34, 62], f: [0, 60] }, p: [FLOOR], hold: 1 },
  lsittuck: { a: { ha: [50, 78], s: [48, 52], h: [44, 74], f: [62, 74] }, b: { f: [62, 72] }, p: [FLOOR, ['grip', 50, 78]], hold: 1 },
  lsitone: { a: { ha: [50, 78], s: [48, 52], h: [44, 74], f: [78, 72], f2: [62, 74] }, b: { f: [78, 70] }, p: [FLOOR, ['grip', 50, 78]], hold: 1 },
  lsit: { a: { ha: [50, 78], s: [48, 52], h: [44, 74], f: [78, 73] }, b: { f: [78, 71] }, p: [FLOOR, ['grip', 50, 78]], hold: 1 },
  vsit: { a: { ha: [46, 78], s: [42, 52], h: [48, 74], f: [70, 48] }, b: { f: [69, 46] }, p: [FLOOR, ['grip', 46, 78]], hold: 1 },
  plank: { a: { h: [44, 78], s: [70, 74], ha: [82, 88], f: [14, 90] }, b: { h: [44, 77] }, p: [FLOOR], hold: 1 },
  hollow: { a: { h: [50, 86], s: [74, 80], ha: [98, 72], f: [18, 78] }, b: { f: [18, 76], ha: [98, 70] }, p: [FLOOR], hold: 1 },
  superman: { a: { h: [50, 86], s: [76, 84], ha: [100, 86], f: [16, 88] }, b: { s: [75, 78], ha: [99, 70], f: [17, 78] }, p: [FLOOR] },
  crunch: { a: { h: [52, 86], s: [26, 86], ha: [18, 80], f: [72, 88] }, b: { s: [29, 74], ha: [22, 66] }, p: [FLOOR] },
  legraise: { a: { h: [50, 86], s: [24, 86], ha: [50, 89], f: [84, 84] }, b: { f: [58, 53] }, p: [FLOOR] },
  dragon: { a: { s: [30, 78], ha: [18, 78], h: [56, 76], f: [90, 74] }, b: { h: [48, 56], f: [66, 27] }, p: [FLOOR, ['box', 10, 82, 80]] },
  bridge_g: { a: { s: [24, 86], ha: [50, 89], h: [50, 86], f: [68, 90] }, b: { h: [50, 67], ha: [54, 89], hd: 50 }, p: [FLOOR] },
  hang: { a: HANG, b: { h: [51, 60], f: [52, 94] }, p: [BAR], hold: 1 },
  scap: { a: HANG, b: { s: [50, 31], h: [50, 57], f: [50, 91] }, p: [BAR] },
  pullup: { a: HANG, b: { s: [46, 13], h: [47, 39], f: [44, 73] }, p: [BAR] },
  pullneg: { a: { ...HANG, s: [46, 13], h: [47, 39], f: [44, 73] }, b: { s: [50, 34], h: [50, 60], f: [50, 94] }, p: [BAR], dur: 4.4 },
  pullhi: { a: HANG, b: { s: [44, 6], h: [47, 32], f: [50, 66] }, p: [BAR], dur: 1.6 },
  kneeraise: { a: HANG, b: { f: [64, 66] }, p: [BAR] },
  hlegraise: { a: HANG, b: { f: [84, 58] }, p: [BAR] },
  t2b: { a: HANG, b: { h: [44, 58], f: [52, 12] }, p: [BAR] },
  wiper: { a: { ...HANG, h: [46, 56], f: [34, 24] }, b: { f: [70, 26] }, p: [BAR] },
  fltuck: { a: { ha: [30, 8], s: [28, 34], h: [54, 35], f: [48, 50] }, b: { h: [54, 34] }, p: [['bar', 30, 8]], hold: 1 },
  fladv: { a: { ha: [30, 8], s: [28, 34], h: [54, 35], f: [64, 52] }, b: { h: [54, 34] }, p: [['bar', 30, 8]], hold: 1, kb: 1 },
  flone: { a: { ha: [30, 8], s: [28, 34], h: [54, 35], f: [88, 36], f2: [48, 50] }, b: { f: [88, 35] }, p: [['bar', 30, 8]], hold: 1 },
  fl: { a: { ha: [30, 8], s: [28, 34], h: [54, 35], f: [88, 36] }, b: { h: [54, 34], f: [88, 35] }, p: [['bar', 30, 8]], hold: 1 },
  skincat: { a: HANG, b: { s: [52, 33], h: [60, 12], f: [46, 22] }, p: [BAR], dur: 3.4 },
  bltuck: { a: { ha: [60, 8], s: [62, 34], h: [36, 35], f: [46, 50] }, b: { h: [36, 34] }, p: [['bar', 60, 8]], hold: 1, kb: 1 },
  bl: { a: { ha: [60, 8], s: [62, 34], h: [36, 35], f: [2, 36] }, b: { h: [36, 34], f: [2, 35] }, p: [['bar', 60, 8]], hold: 1 },
  bardip: { a: { ha: [50, 50], s: [50, 24], h: [47, 50], f: [44, 84] }, b: { s: [56, 40], h: [45, 62], f: [40, 96] }, p: [['bar', 50, 50]] },
  muneg: { a: { ha: [50, 50], s: [50, 24], h: [47, 50], f: [44, 84] }, k: [{ s: [57, 42], h: [45, 64], f: [36, 94] }, { s: [56, 51], h: [44, 75], f: [38, 106] }, { s: [47, 55], h: [50, 81], f: [56, 113] }], b: { s: [50, 76], h: [50, 102], f: [50, 136] }, p: [['bar', 50, 50]], dur: 4.4 },
  mu: { a: { ha: [50, 50], s: [50, 76], h: [50, 102], f: [50, 136] }, k: [{ s: [47, 55], h: [50, 81], f: [56, 113] }, { s: [56, 51], h: [44, 75], f: [38, 106] }, { s: [57, 42], h: [45, 64], f: [36, 94] }], b: { s: [50, 24], h: [47, 50], f: [44, 84] }, p: [['bar', 50, 50]], dur: 4.4 },
  support: { a: SUPPORT, b: { s: [50, 29] }, p: [['bars', 50, 56]], hold: 1 },
  dips: { a: SUPPORT, b: { s: [55, 45], h: [48, 69], f: [34, 92] }, p: [['bars', 50, 56]] },
  dipneg: { a: SUPPORT, b: { s: [55, 45], h: [48, 69], f: [34, 92] }, p: [['bars', 50, 56]], dur: 4.4 },
  benchdip: { a: { ha: [40, 64], s: [40, 38], h: [46, 66], f: [70, 90] }, b: { s: [42, 52], h: [47, 80] }, p: [FLOOR, ['box', 18, 64, 26]] },
  row: { a: { ha: [46, 52], s: [36, 76], h: [60, 82], f: [90, 90] }, b: { s: [41, 60], h: [63, 72] }, p: [FLOOR, ['bar', 46, 52]] },
  bandrow: { a: { h: [40, 84], s: [42, 58], ha: [66, 70], f: [74, 86] }, b: { s: [39, 58], ha: [48, 72] }, p: [FLOOR, ['band']] },
  curl: { a: { ...STAND, ha: [54, 56] }, b: { ha: [58, 37] }, p: [FLOOR, ['band']] },
  raise: { a: STAND, b: { ha: [74, 30] }, p: [FLOOR] },
  squat: { a: { ...STAND, ha: [62, 44] }, b: { h: [38, 76], s: [50, 53], ha: [76, 52] }, p: [FLOOR] },
  deepsquat: { a: { h: [40, 80], s: [47, 55], ha: [60, 66], f: [50, 90] }, b: { s: [47, 54] }, p: [FLOOR], hold: 1 },
  wallsit: { a: { h: [36, 72], s: [36, 46], ha: [48, 70], f: [53, 90] }, b: { s: [36, 45] }, p: [FLOOR, ['wall', 30]], hold: 1 },
  jump: { a: { h: [40, 74], s: [52, 52], ha: [44, 70], f: [50, 90] }, k: [{ h: [45, 58], s: [51, 32], ha: [74, 28], f: [50, 88] }], b: { h: [50, 40], s: [50, 14], ha: [56, -10], f: [50, 74] }, p: [FLOOR], dur: 1.5 },
  lunge: { a: { ...STAND, f: [58, 90], f2: [42, 90] }, b: { h: [50, 70], s: [50, 44], ha: [53, 69], f: [66, 90], f2: [30, 90] }, p: [FLOOR] },
  bulgarian: { a: { h: [48, 58], s: [49, 32], ha: [52, 57], f: [58, 90], f2: [24, 66] }, b: { h: [46, 72], s: [48, 46], ha: [50, 71] }, p: [FLOOR, ['box', 6, 66, 22]] },
  cossack: { a: { h: [50, 60], s: [50, 34], ha: [64, 48], f: [34, 90], f2: [70, 90] }, b: { h: [40, 77], s: [46, 52], ha: [66, 58] }, p: [FLOOR], kb: 1 },
  pistol: { a: { ...STAND, ha: [70, 40], f2: [54, 88] }, b: { h: [40, 78], s: [52, 57], ha: [78, 62], f2: [74, 80] }, p: [FLOOR] },
  shrimp: { a: { ...STAND, ha: [66, 44], f2: [40, 72] }, b: { h: [42, 72], s: [54, 50], ha: [76, 56], f2: [22, 70] }, p: [FLOOR] },
  hinge1: { a: { ...STAND, f2: [48, 90] }, b: { s: [75, 52], ha: [72, 78], f2: [17, 52] }, p: [FLOOR] },
  hinge: { a: STAND, b: { h: [44, 58], s: [67, 46], ha: [64, 72] }, p: [FLOOR] },
  calf: { a: STAND, b: { h: [50, 52], s: [50, 26], ha: [53, 51], f: [50, 87] }, p: [FLOOR] },
  run: { a: { h: [50, 54], s: [53, 29], ha: [62, 42], ha2: [42, 46], f: [62, 80], f2: [38, 84] }, b: { ha: [42, 46], ha2: [62, 42], f: [38, 84], f2: [62, 80] }, p: [FLOOR], dur: 0.9, lin: 1 },
  knees: { a: { ...STAND, ha: [58, 40], ha2: [46, 56], f: [60, 68], f2: [50, 90] }, b: { ha: [46, 56], ha2: [58, 40], f: [50, 90], f2: [60, 68] }, p: [FLOOR], dur: 0.7, lin: 1 },
  jack: { a: STAND, b: { h: [50, 54], s: [50, 28], ha: [62, 6], ha2: [38, 6], f: [62, 88], f2: [38, 88] }, p: [FLOOR], dur: 0.8 },
  crawl: { a: { h: [42, 68], s: [68, 66], ha: [74, 90], ha2: [64, 90], f: [30, 90], f2: [44, 90] }, b: { ha: [64, 90], ha2: [74, 90], f: [44, 90], f2: [30, 90] }, p: [FLOOR], dur: 1.2, lin: 1 },
  swim: { a: { h: [44, 60], s: [70, 58], ha: [96, 56], ha2: [58, 68], f: [10, 58], f2: [10, 66] }, b: { ha: [58, 68], ha2: [96, 56], f: [10, 66], f2: [10, 58] }, p: [['water', 54]], dur: 1.6, lin: 1 },
  fold: { a: STAND, b: { h: [46, 56], s: [58, 78], ha: [56, 90] }, p: [FLOOR], hold: 1, dur: 4 },
  cobra: { a: { h: [40, 87], s: [64, 80], ha: [68, 89], f: [6, 88] }, b: { s: [58, 64] }, p: [FLOOR], hold: 1, dur: 4 },
  bridge: { a: { ha: [72, 90], s: [68, 64], h: [50, 58], f: [34, 90] }, b: { h: [50, 55] }, p: [FLOOR], hold: 1, kb: 1 },
  pigeon: { a: { h: [44, 82], s: [50, 56], ha: [62, 88], f: [56, 87], f2: [10, 88] }, b: { s: [60, 66], ha: [76, 88] }, p: [FLOOR], hold: 1, dur: 4 },
  butterfly: { a: { h: [44, 86], s: [45, 60], ha: [56, 80], f: [58, 86] }, b: { s: [52, 63] }, p: [FLOOR], hold: 1, dur: 4 },
  pancake: { a: { h: [40, 86], s: [42, 60], ha: [58, 76], f: [74, 86] }, b: { s: [58, 70], ha: [76, 84] }, p: [FLOOR], hold: 1, dur: 4 },
};
const BY_ID = {
  knie_liegestuetz: 'kneepush', archer_liegestuetz: 'archer', pseudo_planche_pu: 'ppush', pike_pu: 'pike', erhoehte_pike_pu: 'pikehi', hspu_frei: 'hspu', hspu_wand: 'hspu',
  stuetz: 'support', dip_neg: 'dipneg', dead_hang: 'hang', scap_pull: 'scap', neg_klimmzug: 'pullneg', explosiv_klimmzug: 'pullhi', band_rudern: 'bandrow', band_curl: 'curl',
  wandsitzen: 'wallsit', shrimp: 'shrimp', pistol: 'pistol', bulgarian_kg: 'bulgarian', cossack: 'cossack', einbein_rdl_kg: 'hinge1', wadenheben: 'calf', hollow: 'hollow',
  knieheben_haeng: 'kneeraise', beinheben_haeng: 'hlegraise', toes_to_bar: 't2b', scheibenwischer: 'wiper', dragon_flag: 'dragon', beinheben_liegend: 'legraise',
  lsit_tuck: 'lsittuck', lsit_ein: 'lsitone', lsit: 'lsit', vsit: 'vsit', crow: 'crow', wall_walk: 'wallwalk', hs_wand: 'hswall', hs_frei: 'hs',
  pl_lean: 'lean', pl_tuck: 'pltuck', pl_adv: 'pladv', pl_straddle: 'planche', planche: 'planche', fl_tuck: 'fltuck', fl_adv: 'fladv', fl_ein: 'flone', fl_straddle: 'fl', front_lever: 'fl',
  skin_cat: 'skincat', bl_tuck: 'bltuck', back_lever: 'bl', stangen_dips: 'bardip', mu_neg: 'muneg', muscle_up: 'mu', ring_mu: 'mu',
  schwimmen: 'swim', high_knees: 'knees', bear_crawl: 'crawl', hampelmann: 'jack', tiefe_hocke: 'deepsquat', taube: 'pigeon', schmetterling: 'butterfly', pancake: 'pancake', hund: 'hund', kobra: 'cobra', bruecke: 'bridge', superman: 'superman',
};
const BY_PAT = { push_h: 'pushup', push_v: 'pike', dip: 'dips', triceps: 'benchdip', pull_v: 'pullup', pull_h: 'row', hang: 'hang', knee: 'squat', quad_iso: 'squat', lunge: 'lunge', hinge: 'hinge', glute: 'bridge_g', ham_iso: 'bridge_g', calves: 'calf', core: 'crunch', core_s: 'plank', back_ext: 'superman', biceps: 'curl', forearm: 'curl', delts: 'raise', reardelt: 'raise', cardio: 'run', carry: 'run', hiit: 'knees', plyo: 'jump', mob: 'fold' };
const BY_MUS = { brust: 'pushup', trizeps: 'benchdip', schulter: 'pike', lat: 'pullup', ruecken: 'row', bizeps: 'curl', bauch: 'crunch', po: 'bridge_g', quad: 'squat', beinb: 'hinge', waden: 'calf', ruecken_u: 'superman' };
// ---------- Bewegungen mit Geräten, Ausdauer, Dehnen (dritte Zahl = seitlicher Abstand in Metern) ----------
const BENCH = ['box', 24, 72, 44, 0.34], SEAT = ['box', 34, 70, 18], LIE = { h: [58, 68], s: [32, 68], f: [74, 90] }, SIT = { h: [44, 66], s: [44, 40], f: [61, 90] }, BENT = { h: [44, 58], s: [66, 45], f: [50, 90] }, SUP = { h: [50, 86], s: [24, 86] };
Object.assign(MOVES, {
  pushwide: { a: { ...PUSH, ha: [72, 90, 0.4] }, b: { h: [47.5, 84.3], s: [73, 80] }, p: [FLOOR] },
  pushclose: { a: { ...PUSH, ha: [72, 90, 0.07] }, b: { h: [47.5, 84.3], s: [73, 80] }, p: [FLOOR] },
  pushfast: { a: PUSH, b: { h: [47.5, 84.3], s: [73, 80] }, p: [FLOOR], dur: 1.3 },
  pushone: { a: { ...PUSH, ha: [72, 90, 0.05], ha2: [46, 66], f: [14, 90, 0.3] }, b: { h: [44, 82], s: [70, 80] }, p: [FLOOR] },
  pushring: { a: { ...PUSH, ha: [72, 84] }, b: { h: [44, 80], s: [70, 76] }, p: [FLOOR, ['ring']], an: 'f', c2: 'ha' },
  inclpush: { a: { h: [42, 66], s: [66, 50], ha: [72, 72], f: [14, 90] }, b: { h: [43, 72], s: [69, 63] }, p: [FLOOR, ['box', 64, 72, 22]] },
  declpush: { a: { h: [44, 66], s: [70, 62], ha: [72, 90], f: [14, 68] }, b: { h: [44, 73], s: [70, 80] }, p: [FLOOR, ['box', 0, 72, 22]] },
  hspuwall: { a: { ha: [42, 90], s: [40, 64], h: [38, 38], f: [33, 5] }, b: { s: [40, 79], h: [38, 53], f: [33, 20] }, p: [FLOOR, ['wall', 30]] },
  ringdip: { a: SUPPORT, b: { s: [55, 45], h: [48, 69], f: [34, 92] }, p: [['ring']] },
  bench: { a: { ...LIE, ha: [35, 65, 0.33] }, b: { ha: [33, 44, 0.3] }, p: [FLOOR, BENCH, ['bb']], an: 'h' },
  benchclose: { a: { ...LIE, ha: [37, 63, 0.13] }, b: { ha: [33, 44, 0.13] }, p: [FLOOR, BENCH, ['bb', 'k']], an: 'h' },
  benchdb: { a: { ...LIE, ha: [35, 65, 0.34] }, b: { ha: [33, 44, 0.2] }, p: [FLOOR, BENCH, ['db']], an: 'h' },
  incline: { a: { h: [56, 74], s: [36, 54], f: [72, 90], ha: [42, 52, 0.33] }, b: { ha: [38, 30, 0.3] }, p: [FLOOR, ['box', 46, 78, 18, 0.34], ['slab', 30, 52, 54, 78], ['bb']], an: 'h' },
  inclinedb: { a: { h: [56, 74], s: [36, 54], f: [72, 90], ha: [42, 52, 0.34] }, b: { ha: [38, 30, 0.2] }, p: [FLOOR, ['box', 46, 78, 18, 0.34], ['slab', 30, 52, 54, 78], ['db']], an: 'h' },
  floorpress: { a: { ...SUP, h: [58, 86], s: [32, 86], f: [76, 89], ha: [35, 82, 0.34] }, b: { ha: [33, 62, 0.2] }, p: [FLOOR, ['db']], an: 'h' },
  chestpress: { a: { ...SIT, ha: [50, 43, 0.3] }, b: { ha: [68, 43, 0.26] }, p: [FLOOR, SEAT, ['slab', 39, 34, 39, 68]], an: 'h' },
  fly: { a: { ...LIE, ha: [32, 62, 0.64] }, b: { ha: [32, 45, 0.08] }, p: [FLOOR, BENCH, ['db', 'z']], an: 'h', view: 'front' },
  crossover: { a: { ...STAND, s: [53, 30], ha: [50, 32, 0.66] }, b: { ha: [66, 50, 0.05] }, p: [FLOOR], view: 'front' },
  pecdeck: { a: { ...SIT, ha: [52, 38, 0.6] }, b: { ha: [66, 40, 0.06] }, p: [FLOOR, SEAT, ['slab', 39, 34, 39, 68]], an: 'h', view: 'front' },
  ohp: { a: { ...STAND, ha: [57, 31, 0.3] }, b: { ha: [50, 5, 0.3] }, p: [FLOOR, ['bb']] },
  ohpdb: { a: { ...STAND, ha: [53, 29, 0.36] }, b: { ha: [50, 5, 0.24] }, p: [FLOOR, ['db']], view: 'front' },
  ohpkb: { a: { ...STAND, ha: [55, 32, 0.26] }, b: { ha: [50, 5, 0.22] }, p: [FLOOR, ['kb', 2]] },
  ohpseat: { a: { ...SIT, ha: [50, 39, 0.36] }, b: { ha: [45, 15, 0.26] }, p: [FLOOR, SEAT, ['slab', 39, 30, 39, 68]], an: 'h', view: 'front' },
  latraise: { a: { ...STAND, ha: [52, 55, 0.24] }, b: { ha: [52, 31, 0.76] }, p: [FLOOR, ['db', 'z']], view: 'front' },
  latraiseband: { a: { ...STAND, ha: [52, 55, 0.24] }, b: { ha: [52, 31, 0.76] }, p: [FLOOR, ['band']], view: 'front' },
  frontraise: { a: { ...STAND, ha: [54, 55] }, b: { ha: [75, 30] }, p: [FLOOR, ['db']] },
  revfly: { a: { ...BENT, ha: [67, 70, 0.14] }, b: { ha: [66, 47, 0.74] }, p: [FLOOR, ['db', 'z']], view: 'front' },
  facepull: { a: { ...STAND, ha: [75, 33, 0.1] }, b: { ha: [57, 27, 0.36] }, p: [FLOOR, ['cable', 100, 28]] },
  pullapart: { a: { ...STAND, ha: [74, 32, 0.1] }, b: { ha: [66, 32, 0.66] }, p: [FLOOR, ['bandh']], view: 'front' },
  revpec: { a: { ...SIT, s: [46, 40], ha: [68, 38, 0.08] }, b: { ha: [48, 38, 0.74] }, p: [FLOOR, SEAT], an: 'h', view: 'front' },
  shrug: { a: { ...STAND, ha: [52, 55, 0.24] }, b: { shr: 22, ha: [52, 52, 0.24] }, p: [FLOOR, ['db', 'z']], view: 'front' },
  pullwide: { a: { ...HANG, ha: [50, 8, 0.44] }, b: { s: [46, 15], h: [47, 41], f: [44, 75] }, p: [BAR], view: 'back' },
  pullclose: { a: { ...HANG, ha: [50, 8, 0.12] }, b: { s: [46, 13], h: [47, 39], f: [44, 73] }, p: [BAR] },
  pullarcher: { a: { ...HANG, ha: [50, 8, 0.2], ha2: [50, 8, 0.6] }, b: { s: [46, 14], h: [47, 40], f: [44, 74] }, p: [BAR], view: 'back' },
  pullone: { a: { ...HANG, ha: [50, 8, 0.05], ha2: [53, 58] }, b: { s: [46, 13], h: [47, 39], f: [44, 73], ha2: [56, 30] }, p: [BAR] },
  pulldown: { a: { ...SIT, ha: [48, 14, 0.42] }, b: { ha: [50, 37, 0.36] }, p: [FLOOR, SEAT, ['cable', 48, -8]], an: 'h', view: 'back' },
  pulldownclose: { a: { ...SIT, ha: [48, 14, 0.13] }, b: { ha: [52, 40, 0.13] }, p: [FLOOR, SEAT, ['cable', 48, -8]], an: 'h' },
  sapd: { a: { ...STAND, s: [54, 31], ha: [70, 20, 0.2] }, b: { ha: [58, 56, 0.2] }, p: [FLOOR, ['cable', 84, 2]] },
  rowring: { a: { ha: [46, 52], s: [36, 76], h: [60, 82], f: [90, 90] }, b: { s: [41, 60], h: [63, 72] }, p: [FLOOR, ['ring']], an: 'ha', c2: 'f' },
  bentrow: { a: { ...BENT, ha: [65, 71, 0.26] }, b: { ha: [57, 57, 0.26] }, p: [FLOOR, ['bb']] },
  bentrowdb: { a: { ...BENT, ha: [65, 71, 0.22] }, b: { ha: [56, 56, 0.24] }, p: [FLOOR, ['db', 'z']] },
  bentrowkb: { a: { ...BENT, ha: [65, 71, 0.22] }, b: { ha: [56, 56, 0.24] }, p: [FLOOR, ['kb', 2]] },
  cablerow: { a: { h: [40, 84], s: [45, 58], ha: [68, 68, 0.1], f: [76, 86] }, b: { s: [39, 58], ha: [50, 70, 0.1] }, p: [FLOOR, ['cable', 98, 70]], an: 'h' },
  machrow: { a: { ...SIT, s: [47, 40], ha: [72, 44, 0.2] }, b: { s: [44, 40], ha: [52, 46, 0.22] }, p: [FLOOR, SEAT, ['cable', 96, 44]], an: 'h' },
  backext: { a: { h: [50, 64], s: [70, 80], ha: [66, 74, 0.1], f: [18, 80] }, b: { s: [76, 60], ha: [70, 58, 0.1] }, p: [FLOOR, ['box', 38, 68, 16]], an: 'h' },
  curldb: { a: { ...STAND, ha: [54, 56, 0.22] }, b: { ha: [59, 37, 0.22] }, p: [FLOOR, ['db']] },
  curlham: { a: { ...STAND, ha: [54, 56, 0.22] }, b: { ha: [59, 37, 0.22] }, p: [FLOOR, ['db', 'z']] },
  curlbb: { a: { ...STAND, ha: [54, 56, 0.2] }, b: { ha: [59, 37, 0.2] }, p: [FLOOR, ['bb', 'k']] },
  curlcable: { a: { ...STAND, ha: [54, 56, 0.12] }, b: { ha: [59, 37, 0.12] }, p: [FLOOR, ['cable', 66, 90]] },
  pushdown: { a: { ...STAND, s: [52, 30], ha: [61, 38, 0.1] }, b: { ha: [57, 55, 0.1] }, p: [FLOOR, ['cable', 64, -2]] },
  tricepoh: { a: { ...STAND, ha: [40, 20, 0.07] }, b: { ha: [50, 5, 0.07] }, p: [FLOOR, ['db', 'z']] },
  skull: { a: { ...LIE, ha: [21, 61, 0.12] }, b: { ha: [32, 44, 0.12] }, p: [FLOOR, BENCH, ['bb', 'k']], an: 'h' },
  kickback: { a: { ...BENT, ha: [58, 62, 0.24] }, b: { ha: [38, 43, 0.24] }, p: [FLOOR, ['db', 'z']] },
  wristcurl: { a: { ...SIT, s: [50, 42], ha: [66, 63, 0.14] }, b: { ha: [66, 60, 0.14] }, p: [FLOOR, SEAT, ['db']], an: 'h' },
  walk: { a: { h: [50, 56], s: [51, 30], ha: [57, 54], ha2: [47, 55], f: [60, 89], f2: [42, 90] }, b: { ha: [47, 55], ha2: [57, 54], f: [42, 90], f2: [60, 89] }, p: [FLOOR], dur: 1.3, lin: 1, an: 'h' },
  farmer: { a: { h: [50, 56], s: [51, 30], ha: [52, 55, 0.26], f: [60, 89], f2: [42, 90] }, b: { f: [42, 90], f2: [60, 89] }, p: [FLOOR, ['db', 'z']], dur: 1.3, lin: 1, an: 'h' },
  squatbb: { a: { ...STAND, ha: [47, 31, 0.42] }, b: { h: [38, 76], s: [52, 54], ha: [49, 55, 0.42] }, p: [FLOOR, ['bb']] },
  squatfront: { a: { ...STAND, ha: [57, 31, 0.26] }, b: { h: [39, 76], s: [48, 52], ha: [55, 53, 0.26] }, p: [FLOOR, ['bb']] },
  goblet: { a: { ...STAND, ha: [58, 38, 0.07] }, b: { h: [38, 76], s: [49, 53], ha: [57, 61, 0.07] }, p: [FLOOR, ['kb', 1]] },
  legpress: { a: { h: [40, 80], s: [20, 64], ha: [42, 84], f: [60, 58] }, b: { f: [70, 50] }, p: [FLOOR, ['slab', 14, 60, 44, 86], ['slab', 66, 36, 82, 66]], an: 'h' },
  legext: { a: { ...SIT, s: [42, 40], ha: [46, 68], f: [61, 84] }, b: { f: [78, 67] }, p: [FLOOR, SEAT, ['slab', 39, 34, 39, 68]], an: 'h' },
  legcurlseat: { a: { ...SIT, s: [42, 40], ha: [46, 68], f: [78, 67] }, b: { f: [56, 84] }, p: [FLOOR, SEAT, ['slab', 39, 34, 39, 68]], an: 'h' },
  legcurl: { a: { h: [50, 68], s: [76, 68], ha: [86, 74], f: [16, 69] }, b: { f: [34, 52] }, p: [FLOOR, ['box', 28, 72, 58, 0.34]], an: 'h' },
  sissy: { a: { ...STAND, ha: [66, 46] }, b: { h: [44, 66], s: [33, 43], ha: [56, 40] }, p: [FLOOR] },
  // Nordic Squat (Reverse Nordic): kniend, Schienbeine am Boden, Körper von den Knien bis zum Kopf gerade nach hinten lehnen
  revnordic: { ed: 1, a: { h: [50, 72], s: [50, 46], ha: [55, 60], ha2: [55, 60], f: [32, 89], f2: [32, 89], k: [50, 88], k2: [50, 88], e: [52, 66], e2: [52, 66] }, b: { h: [38.4, 76.4], s: [20, 58], ha: [32.7, 65.1], ha2: [32.7, 65.1], e: [35, 72], e2: [35, 72] }, p: [FLOOR], dur: 3.6 },
  lungedb: { a: { ...STAND, ha: [52, 55, 0.24], f: [58, 90], f2: [42, 90] }, b: { h: [50, 70], s: [50, 44], ha: [52, 69, 0.24], f: [66, 90], f2: [30, 90] }, p: [FLOOR, ['db', 'z']] },
  lungebb: { a: { ...STAND, ha: [47, 31, 0.42], f: [58, 90], f2: [42, 90] }, b: { h: [50, 70], s: [50, 44], ha: [47, 45, 0.42], f: [66, 90], f2: [30, 90] }, p: [FLOOR, ['bb']] },
  bulgariandb: { a: { h: [48, 58], s: [49, 32], ha: [52, 57, 0.24], f: [58, 90], f2: [24, 66] }, b: { h: [46, 72], s: [48, 46], ha: [50, 71, 0.24] }, p: [FLOOR, ['box', 6, 66, 22], ['db', 'z']] },
  stepup: { a: { h: [52, 56], s: [54, 30], ha: [56, 55], f: [62, 72], f2: [46, 90] }, b: { h: [62, 38], s: [62, 12], ha: [65, 37], f: [62, 72], f2: [60, 72] }, p: [FLOOR, ['box', 54, 72, 22]], an: 'h' },
  bridge1: { a: { s: [24, 86], ha: [50, 89], h: [50, 86], f: [68, 90], f2: [84, 70] }, b: { h: [50, 67], ha: [54, 89], f2: [76, 58], hd: 50 }, p: [FLOOR] },
  donkey: { a: { h: [42, 68], s: [68, 66], ha: [72, 90], f: [24, 88], f2: [24, 88] }, b: { f: [12, 58] }, p: [FLOOR] },
  hipthrust: { a: { s: [30, 70], h: [52, 84], ha: [52, 80, 0.3], f: [70, 90] }, b: { h: [54, 70], ha: [54, 66, 0.3] }, p: [FLOOR, ['box', 12, 72, 20], ['bb', 'k']] },
  slider: { a: { s: [24, 86], ha: [50, 89], h: [50, 72], f: [68, 90], hd: 30 }, b: { h: [50, 80], f: [84, 90] }, p: [FLOOR] },
  nordic: { a: { h: [40, 71], s: [40, 45], ha: [50, 50], f: [22, 88] }, b: { h: [52, 76], s: [74, 64], ha: [82, 84] }, p: [FLOOR], dur: 3.6 },
  hingedb: { a: { ...STAND, ha: [54, 56, 0.22] }, b: { h: [44, 58], s: [67, 46], ha: [64, 72, 0.22] }, p: [FLOOR, ['db']] },
  hingebb: { a: { ...STAND, ha: [54, 56, 0.24] }, b: { h: [44, 58], s: [67, 46], ha: [64, 72, 0.24] }, p: [FLOOR, ['bb']] },
  hinge1kb: { a: { ...STAND, f2: [48, 90] }, b: { s: [75, 52], ha: [72, 78], f2: [17, 52] }, p: [FLOOR, ['kb', 2]] },
  deadlift: { a: { h: [38, 70], s: [60, 54], ha: [59, 79, 0.25], f: [50, 90] }, b: { h: [50, 56], s: [50, 30], ha: [54, 56, 0.25] }, p: [FLOOR, ['bb']] },
  sumo: { a: { h: [44, 72], s: [58, 50], ha: [56, 79, 0.14], f: [50, 90, 0.42] }, b: { h: [50, 58], s: [50, 32], ha: [54, 58, 0.14] }, p: [FLOOR, ['bb']], view: 'front' },
  goodmorning: { a: { ...STAND, ha: [47, 31, 0.42] }, b: { h: [44, 58], s: [67, 47], ha: [66, 51, 0.42] }, p: [FLOOR, ['bb']] },
  swing: { a: { h: [42, 60], s: [62, 49], ha: [48, 72, 0.05], f: [50, 90, 0.22] }, b: { h: [50, 56], s: [50, 30], ha: [77, 32, 0.05] }, p: [FLOOR, ['kb', 1]], dur: 1.6 },
  abduct: { a: { ...SIT, s: [42, 40], ha: [48, 68], f: [61, 88, 0.12] }, b: { f: [61, 88, 0.46] }, p: [FLOOR, SEAT], an: 'h', view: 'front' },
  adduct: { a: { ...SIT, s: [42, 40], ha: [48, 68], f: [61, 88, 0.46] }, b: { f: [61, 88, 0.1] }, p: [FLOOR, SEAT], an: 'h', view: 'front' },
  calfdb: { a: { ...STAND, ha: [52, 55, 0.24] }, b: { h: [50, 52], s: [50, 26], ha: [52, 51, 0.24], f: [50, 87] }, p: [FLOOR, ['db', 'z']] },
  calfsit: { a: { ...SIT, ha: [58, 66] }, b: { f: [61, 86] }, p: [FLOOR, SEAT], an: 'h' },
  sideplank: { a: { h: [44, 76], s: [68, 64], ha: [69, 90], ha2: [68, 24], f: [14, 90], tw: 90 }, b: { h: [44, 74] }, p: [FLOOR], hold: 1, an: 'f', c2: null },
  crunch2: { a: { h: [52, 86], s: [26, 86], ha: [18, 80, 0.2], f: [72, 89] }, b: { s: [27, 80], ha: [20, 70, 0.2], c: 55 }, p: [FLOOR], an: 'h' },
  situp: { a: { h: [52, 86], s: [26, 86], ha: [18, 80, 0.2], f: [72, 89] }, b: { s: [46, 61], ha: [44, 52, 0.2], c: 20 }, p: [FLOOR], an: 'h' },
  revcrunch: { a: { ...SUP, ha: [44, 88], f: [70, 69] }, b: { h: [49, 80], f: [40, 58], c: 25 }, p: [FLOOR], an: 'h' },
  bicycle: { a: { h: [52, 86], s: [27, 80], ha: [20, 72, 0.2], f: [86, 80], f2: [62, 68], c: 30, tw: 18 }, b: { f: [62, 68], f2: [86, 80], tw: -18 }, p: [FLOOR], lin: 1, dur: 1.6, an: 'h' },
  twist: { a: { h: [48, 86], s: [36, 62], ha: [56, 66, 0.03], f: [72, 78], tw: 38 }, b: { tw: -38 }, p: [FLOOR], lin: 1, dur: 1.8, an: 'h', cam: 40 },
  flutter: { a: { ...SUP, ha: [44, 88], f: [86, 83], f2: [86, 75] }, b: { f: [86, 75], f2: [86, 83] }, p: [FLOOR], lin: 1, dur: 0.8, an: 'h' },
  vup: { a: { ...SUP, ha: [0, 84], f: [84, 85] }, b: { s: [34, 66], ha: [54, 52], f: [70, 56] }, p: [FLOOR], an: 'h' },
  deadbug: { a: { ...SUP, ha: [24, 62], ha2: [0, 84], f: [84, 84], f2: [67, 69] }, b: { ha: [0, 84], ha2: [24, 62], f: [67, 69], f2: [84, 84] }, p: [FLOOR], lin: 1, dur: 3, an: 'h' },
  climber: { a: { ...PUSH, f: [40, 86], f2: [14, 90] }, b: { f: [14, 90], f2: [40, 86] }, p: [FLOOR], lin: 1, dur: 0.7 },
  wheel: { a: { h: [42, 72], s: [60, 56], ha: [62, 80], f: [22, 88] }, b: { h: [52, 80], s: [78, 76], ha: [98, 82] }, p: [FLOOR, ['wheel']], dur: 3.2 },
  cablecrunch: { a: { h: [40, 70], s: [42, 46], ha: [47, 40, 0.1], f: [22, 88] }, b: { s: [56, 58], ha: [60, 60, 0.1], c: 45 }, p: [FLOOR, ['cable', 50, -6]] },
  pallof: { a: { ...STAND, ha: [58, 40, 0.03] }, b: { ha: [76, 40, 0.03] }, p: [FLOOR] },
  sprint: { a: { h: [50, 54], s: [55, 30], ha: [64, 40], ha2: [42, 46], f: [64, 78], f2: [36, 82] }, b: { ha: [42, 46], ha2: [64, 40], f: [36, 82], f2: [64, 78] }, p: [FLOOR], dur: 0.55, lin: 1 },
  cycle: { a: { h: [42, 58], s: [56, 36], ha: [72, 46], f: [56, 86], f2: [48, 72] }, b: { f: [48, 72], f2: [56, 86] }, p: [FLOOR, ['box', 37, 64, 10, 0.16], ['pad', 72, 49, 3, 3, 0.5]], lin: 1, dur: 1, an: 'h' },
  rowergo: { a: { h: [48, 80], s: [54, 56], ha: [74, 64, 0.1], f: [70, 84] }, b: { h: [36, 80], s: [30, 57], ha: [42, 66, 0.1] }, p: [FLOOR, ['cable', 88, 66], ['box', 30, 84, 22, 0.3]], an: 'h', dur: 2.2 },
  stride: { a: { h: [50, 56], s: [52, 30], ha: [66, 40], ha2: [44, 50], f: [60, 86], f2: [40, 88] }, b: { ha: [44, 50], ha2: [66, 40], f: [40, 88], f2: [60, 86] }, p: [FLOOR], dur: 1.1, lin: 1, an: 'h' },
  step: { a: { h: [50, 54], s: [52, 28], ha: [58, 44], ha2: [48, 54], f: [56, 76], f2: [50, 90] }, b: { ha: [48, 54], ha2: [58, 44], f: [50, 90], f2: [56, 76] }, p: [FLOOR], dur: 1, lin: 1, an: 'h' },
  rope: { a: { ...STAND, ha: [56, 52, 0.36] }, b: { h: [50, 52], s: [50, 26], ha: [56, 48, 0.36], f: [50, 86] }, p: [FLOOR, ['rope']], dur: 0.5 },
  burpee: { a: { h: [50, 40], s: [50, 14], ha: [52, -10], f: [50, 78] }, k: [{ h: [50, 50], s: [50, 24], ha: [74, 22], f: [50, 86] }, { ...STAND }, { h: [42, 76], s: [60, 62], ha: [66, 90], f: [50, 90] }, { ...PUSH }], b: { h: [47.5, 84.3], s: [73, 80], ha: [72, 90], f: [14, 90] }, p: [FLOOR], dur: 3.6, an: 'h' },
  jackx: { a: { ...STAND, ha: [52, 55, 0.24] }, k: [{ h: [50, 55], s: [50, 29], ha: [51, 30, 0.78], f: [50, 89.5, 0.33] }], b: { h: [50, 54], s: [50, 28], ha: [50, 4, 0.3], f: [50, 89, 0.42] }, p: [FLOOR], dur: 0.8, view: 'front', an: 'h' },
  boxing: { a: { h: [50, 57], s: [52, 32], ha: [78, 34], ha2: [58, 38], f: [60, 90], f2: [40, 90] }, b: { ha: [58, 38], ha2: [78, 34] }, p: [FLOOR], dur: 0.6, lin: 1 },
  boxjump: { a: { h: [36, 72], s: [47, 50], ha: [32, 66], f: [40, 90] }, b: { h: [66, 40], s: [66, 14], ha: [69, 39], f: [66, 74] }, p: [FLOOR, ['box', 56, 72, 24]], an: 'h', dur: 1.8 },
  skater: { a: { h: [50, 62], s: [55, 38], ha: [62, 50], f: [50, 90, 0.4], f2: [40, 76, -0.1] }, b: { f: [40, 76, -0.1], f2: [50, 90, 0.4] }, p: [FLOOR], view: 'front', dur: 1.2, lin: 1, an: 'h' },
  thruster: { a: { h: [38, 76], s: [50, 53], ha: [56, 50, 0.22], f: [50, 90] }, k: [{ h: [50, 56], s: [50, 30], ha: [55, 31, 0.22] }], b: { h: [50, 56], s: [50, 30], ha: [50, 5, 0.22] }, p: [FLOOR, ['kb', 2]] },
  catcow: { a: { h: [40, 70], s: [66, 68], ha: [68, 90], f: [20, 88], c: -28, hd: -20 }, b: { c: 50, hd: 30 }, p: [FLOOR], hold: 1, dur: 4, an: 'ha' },
  child: { ed: 1, a: { h: [36, 81], s: [54, 82], ha: [72, 89], ha2: [72, 89], f: [33, 89], f2: [33, 89], k: [50, 88], k2: [50, 88], c: 18, hd: 15 }, b: { s: [54, 82.5] }, p: [FLOOR], hold: 1 },
  wgs: { a: { h: [48, 74], s: [64, 58], ha: [66, 88], ha2: [66, 88], f: [66, 90], f2: [20, 90] }, b: { ha2: [58, 26], tw: -50 }, p: [FLOOR], hold: 1, dur: 4, an: 'f', c2: null },
  hipflex: { a: { h: [48, 72], s: [48, 46], ha: [52, 70], f: [66, 90], f2: [24, 88] }, b: { h: [53, 74], s: [52, 48] }, p: [FLOOR], hold: 1, dur: 4 },
  seatfold: { a: { h: [40, 86], s: [42, 60], ha: [58, 76], f: [74, 86] }, b: { s: [58, 70], ha: [76, 84], c: 30 }, p: [FLOOR], hold: 1, dur: 4, an: 'h' },
  quadst: { a: { ...STAND, f2: [40, 66], ha2: [42, 62] }, b: { f2: [38, 62], ha2: [40, 58] }, p: [FLOOR], hold: 1 },
  calfst: { a: { h: [46, 58], s: [58, 34], ha: [74, 34], f: [52, 90], f2: [30, 90] }, b: { h: [48, 58] }, p: [FLOOR, ['wall', 86]], hold: 1 },
  fig4: { a: { ...SUP, ha: [60, 68, 0.1], f: [66, 64], f2: [58, 72, -0.12] }, b: { f: [64, 62] }, p: [FLOOR], hold: 1, an: 'h' },
  chestst: { a: { ...STAND, ha: [50, 32, 0.72] }, b: { ha: [42, 32, 0.66] }, p: [FLOOR], hold: 1, view: 'front' },
  shst: { a: { ...STAND, ha: [60, 34, -0.12], ha2: [60, 40, 0.02] }, b: { ha: [60, 34, -0.2] }, p: [FLOOR], hold: 1, view: 'front' },
  trist: { a: { ...STAND, ha: [44, 20, 0.04], ha2: [48, 8, 0.0] }, b: { ha: [43, 22, 0.0] }, p: [FLOOR], hold: 1, view: 'back' },
  // Kreise (loop: 1): Hand läuft auf der Kugel um die Schulter mit voller Armlänge (armCircle aus rom.js), Handgelenk kreist über wf/wd
  armcirc: { ...ring(ARMC, (ha) => ({ ha })), p: [FLOOR], loop: 1, dur: 3.4, cam: 40 },
  wrist: { ...ring(Array.from({ length: 8 }, (_, i) => i / 8 * Math.PI * 2), (w) => ({ wf: Math.round(32 * Math.cos(w)), wd: Math.round(24 * Math.sin(w)) }), { ha: [72, 37, 0.16] }), p: [FLOOR], loop: 1, dur: 2.6, cam: 30 },
  pancake2: { a: { h: [40, 86], s: [42, 60], ha: [58, 76], f: [70, 86, 0.62] }, b: { s: [58, 70], ha: [76, 84], c: 25 }, p: [FLOOR], hold: 1, dur: 4, an: 'h', view: 'front' },
  inch: { a: { ...STAND }, k: [{ h: [46, 56], s: [58, 78], ha: [58, 90], f: [50, 90] }, { h: [62, 62], s: [84, 70], ha: [86, 90] }], b: { h: [80, 74], s: [106, 62], ha: [108, 90] }, p: [FLOOR], dur: 3.4 },
});
Object.assign(BY_ID, {
  liegestuetz: 'pushup', erhoehte_liegestuetz: 'inclpush', weite_liegestuetz: 'pushwide', decline_liegestuetz: 'declpush', explosiv_liegestuetz: 'pushfast', einarm_liegestuetz: 'pushone', ring_liegestuetz: 'pushring', enge_liegestuetz: 'pushclose',
  bank_dips: 'benchdip', dips: 'dips', ring_dips: 'ringdip', bankdruecken: 'bench', schraegbank_lh: 'incline', kh_bankdruecken: 'benchdb', kh_schraegbank: 'inclinedb', kh_bodenpresse: 'floorpress', brustpresse: 'chestpress', kh_fliegende: 'fly', kabel_cross: 'crossover', butterfly: 'pecdeck', enges_bankdruecken: 'benchclose',
  hspu_wand: 'hspuwall', schulterdruecken_lh: 'ohp', kh_schulterdruecken: 'ohpdb', arnold_press: 'ohpdb', schulterpresse: 'ohpseat', kb_press: 'ohpkb', seitheben: 'latraise', frontheben: 'frontraise', kabel_seitheben: 'latraise', band_seitheben: 'latraiseband', reverse_fly: 'revfly', face_pull: 'facepull', band_pull_apart: 'pullapart', reverse_butterfly: 'revpec', schulterheben: 'shrug',
  band_klimmzug: 'pullup', chinup: 'pullclose', klimmzug: 'pullup', weite_klimmzug: 'pullwide', archer_klimmzug: 'pullarcher', gewichts_klimmzug: 'pullup', einarm_klimmzug: 'pullone', latzug: 'pulldown', latzug_eng: 'pulldownclose', ueberzug_kabel: 'sapd',
  tisch_rudern: 'row', australian: 'row', ring_rudern: 'rowring', lh_rudern: 'bentrow', kh_rudern: 'bentrowdb', kabelrudern: 'cablerow', tbar: 'bentrow', ruder_masch: 'machrow', kb_rudern: 'bentrowkb', rueckenstrecker: 'backext',
  kh_curl: 'curldb', hammer_curl: 'curlham', konz_curl: 'curldb', lh_curl: 'curlbb', sz_curl: 'curlbb', kabel_curl: 'curlcable', trizeps_kabel: 'pushdown', trizeps_seil: 'pushdown', kh_trizeps_kopf: 'tricepoh', skullcrusher: 'skull', kickback: 'kickback', handgelenk_curl: 'wristcurl', farmers: 'farmer',
  nordic_squat: 'revnordic', kniebeuge_kg: 'squat', sprungkniebeuge: 'jump', pistol_box: 'pistol', goblet: 'goblet', kniebeuge: 'squatbb', frontkniebeuge: 'squatfront', beinpresse: 'legpress', hackenschmidt: 'legpress', beinstrecker: 'legext', sissy: 'sissy',
  ausfallschritt: 'lunge', step_up: 'stepup', kh_ausfallschritt: 'lungedb', bulgarian: 'bulgariandb', lh_ausfall: 'lungebb', glute_bridge: 'bridge_g', einbein_bridge: 'bridge1', kickback_po: 'donkey', hip_thrust: 'hipthrust', slider_curl: 'slider', nordic: 'nordic',
  kh_rdl: 'hingedb', einbein_rdl: 'hinge1kb', kb_swing: 'swing', kreuzheben: 'deadlift', rdl: 'hingebb', sumo: 'sumo', good_morning: 'goodmorning', beinbeuger: 'legcurl', beinbeuger_sitz: 'legcurlseat', abduktor: 'abduct', adduktor: 'adduct',
  kh_wadenheben: 'calfdb', wadenheben_masch: 'calf', wadenheben_sitz: 'calfsit', plank: 'plank', seitstuetz: 'sideplank', dead_bug: 'deadbug', crunch: 'crunch2', situp: 'situp', reverse_crunch: 'revcrunch', bicycle: 'bicycle', russian_twist: 'twist', flutter: 'flutter', v_ups: 'vup',
  ab_wheel: 'wheel', kabel_crunch: 'cablecrunch', pallof: 'pallof', laufen: 'run', gehen: 'walk', radfahren: 'cycle', ergometer: 'cycle', ruder_ergo: 'rowergo', crosstrainer: 'stride', stepper: 'step', sprints: 'sprint', seilspringen: 'rope',
  burpees: 'burpee', hampelmann: 'jackx', mountain: 'climber', schattenboxen: 'boxing', box_jump: 'boxjump', skater: 'skater', kb_thruster: 'thruster',
  katze_kuh: 'catcow', kindhaltung: 'child', weltbeste: 'wgs', hueftbeuger: 'hipflex', beinb_dehnen: 'seatfold', quad_dehnen: 'quadst', waden_dehnen: 'calfst', po_dehnen: 'fig4', pancake: 'pancake2', brust_dehnen: 'chestst', schulter_dehnen: 'shst', trizeps_dehnen: 'trist', armkreisen: 'armcirc', handgelenke: 'wrist', inchworm: 'inch',
});
// ---------- Physio / Reha (Recovery) ----------
// Neue Schlüssel nur hier: hs/hr = Kopf seitlich neigen/drehen, rt = Oberkörper gegen das Becken drehen (Grad), el = Ellbogen-Richtung (m),
// ar = Arm um die eigene Achse drehen (Grad, + = außen), cam = Blickwinkel der Kamera (Grad), Geräte 'bandx' (Band zur Tür) und 'loop' (Miniband um die Knöchel).
const STOOL = ['box', 32, 68, 20], SITP = { h: [44, 66], s: [44, 40], ha: [56, 64, 0.16], f: [61, 90] }, QUAD = { h: [40, 70], s: [66, 68], ha: [68, 90], f: [20, 88] };
Object.assign(MOVES, {
  physER: { a: { ...STAND, ha: [63, 43, 0.2] }, b: { ha: [50, 48.4, 0.46] }, p: [FLOOR, ['bandh']], el: -0.25, cam: 55, an: 'f', dur: 3 },
  physIR: { a: { ...STAND, ha: [50, 48.4, 0.46], ha2: [53, 55] }, b: { ha: [60, 45, 0.04] }, p: [FLOOR, ['bandx', 58, 43, 0.85]], el: -0.25, cam: 55, an: 'f', dur: 3 },
  // Band-Zug mit gestreckten Armen (Band vorn über Kopfhöhe), Arme drehen dabei nach außen (ar > 0) bzw. innen (ar < 0) – ar in Grad
  sapdER: { a: { ...STAND, s: [52, 30], ha: [72, 13.3, 0.22], ar: 0 }, k: [{ ha: [78, 30, 0.22] }, { ha: [70.4, 48.4, 0.22] }], b: { ha: [56, 55.7, 0.22], ar: 70 }, p: [FLOOR, ['bandv', 100, 8]], an: 'f', cam: 40, dur: 3.2 },
  sapdIR: { a: { ...STAND, s: [52, 30], ha: [72, 13.3, 0.22], ar: 0 }, k: [{ ha: [78, 30, 0.22] }, { ha: [70.4, 48.4, 0.22] }], b: { ha: [56, 55.7, 0.22], ar: -70 }, p: [FLOOR, ['bandv', 100, 8]], an: 'f', cam: 40, dur: 3.2 },
  // Rudern mit Band vor der Brust (Band vorn auf Brusthöhe), Ball an der Wand, einarmiges Band-Rudern im Ausfallschritt (Band am Boden, Sägebewegung)
  rowbandst: { a: { ...STAND, ha: [75.5, 36, 0.22] }, b: { ha: [56, 41, 0.22], e: [41, 41, 0.22] }, p: [FLOOR, ['bandv', 100, 36]], an: 'f', cam: 25, dur: 3 },
  wallball: { ...ring(Array.from({ length: 8 }, (_, i) => i / 8 * Math.PI * 2), (w) => ({ ha: [73, +(31 - 4 * Math.cos(w)).toFixed(1), +(0.24 + 0.08 * Math.sin(w)).toFixed(3)] }), { ha2: [53, 55] }), p: [FLOOR, ['wall', 83], ['ball', 0.12]], an: 'f', loop: 1, cam: 0, dur: 3.2 },
  // v2.30: vier Übungen aus dem Baukasten-Auftrag
  halo: { ...ring(Array.from({ length: 10 }, (_, i) => i / 10 * Math.PI * 2), (w) => { const x = +(50 + 10.5 * Math.cos(w)).toFixed(1), y = +(19.5 + 2.5 * Math.cos(w)).toFixed(1); return { ha: [x, y, +(0.13 + 0.1 * Math.sin(w)).toFixed(3)], ha2: [x, y, +(0.13 - 0.1 * Math.sin(w)).toFixed(3)] }; }), p: [FLOOR, ['kb']], an: 'f', loop: 1, cam: 30, dur: 4 },
  wallpush: { a: { h: [48, 56], s: [48.5, 30], ha: [72, 31, 0.2], f: [46, 90] }, b: { h: [49, 56], s: [52, 30.5] }, p: [FLOOR, ['wall', 97], ['ball', 0.3, 'wall']], an: 'f', cam: 20, dur: 2.6 },
  ballopen: { a: { h: [49, 74.5], s: [51, 48.6], k: [50, 89], f: [32, 88], ha: [50, 74.6, 0.66], ha2: [52, 70, 0.2] }, b: { h: [46, 75], s: [54, 52], ha: [50, 76.5, 0.66], ha2: [57, 80, 0.2] }, p: [FLOOR, ['ball', 0.3, 'floor']], an: 'f', hold: 1, stay: 1, th: 1, view: 'front', dur: 5 },
  highrow: { a: { ...STAND, ha: [75.5, 33, 0.2] }, b: { ha: [56, 31, 0.44], e: [46, 30, 0.6] }, p: [FLOOR, ['bandv', 100, 33]], an: 'f', cam: 25, dur: 3 },
  wallballup: { a: { ...STAND, ha: [72, 38, 0.24], ha2: [53, 55] }, k: [{ ha: [73, 25, 0.24] }], b: { ha: [69, 13, 0.24] }, p: [FLOOR, ['wall', 83], ['ball', 0.12]], an: 'f', cam: 0, dur: 3.4 },
  sawrowband: { a: { h: [46, 63], s: [60, 39], ha: [74, 61, 0.2], ha2: [62, 71], f: [63, 90], f2: [27, 90] }, b: { ha: [52, 57, 0.22], e: [42, 50, 0.22] }, p: [FLOOR, ['bandx', 90, 89, 0.2, 'f']], an: 'f', c2: null, cam: 40, dur: 2.8 },
  physER90: { a: { ...STAND, ha: [68.4, 30, 0.46], ha2: [53, 55] }, b: { ha: [50, 11.6, 0.46] }, p: [FLOOR, ['bandx', 96, 30, 0.46]], cam: 50, an: 'f', dur: 3 },
  wallangel: { a: { ...STAND, ha: [48, 11.6, 0.46], ha2: [48, 11.6, 0.46] }, b: { ha: [48, 4, 0.3], ha2: [48, 4, 0.3] }, p: [FLOOR, ['wall', 51]], view: 'front', an: 'f', dur: 3.4 },
  yraise: { a: { h: [50, 86], s: [76, 85], ha: [100, 88, 0.45], f: [16, 88] }, b: { s: [76, 82], ha: [99, 75, 0.45] }, p: [FLOOR], cam: 45, dur: 3 },
  pendel: { a: { h: [44, 58], s: [67, 47], ha: [64, 72, 0.12], ha2: [78, 60], f: [50, 90], f2: [36, 90] }, b: { ha: [72, 71, 0.34] }, p: [FLOOR, ['box', 72, 60, 24]], lin: 1, dur: 2.6, an: 'f', cam: 45 },
  pushplus: { a: { ...PUSH, h: [44, 74], s: [70, 62] }, b: { h: [44, 72], s: [70, 59], shr: -10 }, p: [FLOOR] },
  chintuck: { a: { ...SITP }, b: { s: [42, 40], hd: -22 }, p: [FLOOR, STOOL], an: 'h', hold: 1, dur: 3, cam: 15 },
  necktilt: { a: { ...SITP }, b: { hs: 32 }, p: [FLOOR, STOOL], an: 'h', hold: 1, dur: 4, view: 'front' },
  neckturn: { a: { ...SITP, hr: -55 }, b: { hr: 55 }, p: [FLOOR, STOOL], an: 'h', lin: 1, dur: 4, view: 'front' },
  bwsrot: { a: { ...SITP, ha: [50, 45, -0.1], ha2: [50, 45, -0.1] }, b: { rt: 45, ha: [51, 45, 0.035], ha2: [45.5, 45, -0.177] }, p: [FLOOR, STOOL], an: 'h', dur: 3.4, view: 'front' },
  birddog: { a: { ...QUAD, ha2: [68, 90], f2: [20, 88] }, b: { ha: [96, 64, 0.2], f2: [0, 66, 0.1] }, p: [FLOOR], an: 'f', c2: null, dur: 3.4 },
  pelvtilt: { a: { s: [24, 86], ha: [44, 88, 0.26], h: [50, 86], f: [68, 90] }, b: { h: [50, 85], c: 12 }, p: [FLOOR], an: 'h', hold: 1, dur: 3 },
  mckenzie: { a: { h: [40, 87], s: [64, 85], ha: [66, 89], f: [6, 88] }, b: { s: [61, 63], ha: [67, 89] }, p: [FLOOR], an: 'h', dur: 3.4 },
  kneechest: { a: { ...SUP, ha: [44, 70, 0.16], f: [56, 72] }, b: { ha: [40, 68, 0.16], f: [50, 70], c: 15 }, p: [FLOOR], an: 'h', kb: 1, hold: 1, dur: 4 },
  monster: { a: { h: [50, 60], s: [54, 34], ha: [58, 52, 0.22], f: [50, 90, 0.18], f2: [50, 90, 0.18] }, b: { f: [50, 90, 0.38], f2: [50, 90, 0.08] }, p: [FLOOR, ['loop']], view: 'front', an: 'h', lin: 1, dur: 1.8 },
  hipabd: { a: { ...STAND, f: [50, 90, 0.09], ha2: [56, 52, 0.22] }, b: { f: [50, 84, 0.46] }, p: [FLOOR], view: 'front', an: 'f', dur: 2.6 },
  hydrant: { a: { ...QUAD, f: [20, 88, 0.09], f2: [20, 88] }, b: { f: [24, 76, 0.42] }, p: [FLOOR], an: 'ha', c2: null, cam: 75, dur: 2.6 },
  slr: { a: { ...SUP, ha: [44, 88, 0.26], f: [84, 89], f2: [66, 90] }, b: { f: [80, 72] }, p: [FLOOR], an: 'h', dur: 2.8 },
  heelslide: { a: { ...SUP, ha: [44, 88, 0.26], f: [84, 89], f2: [66, 90] }, b: { f: [64, 89] }, p: [FLOOR], an: 'h', dur: 3 },
  kneeext: { a: { ...SITP, s: [43, 40], ha: [46, 68, 0.22], f2: [61, 90] }, b: { f: [78, 67] }, p: [FLOOR, STOOL], an: 'h', dur: 2.8 },
  stepdown: { a: { h: [46, 48], s: [47, 22], ha: [54, 46], f: [46, 82], f2: [54, 76] }, b: { h: [42, 57], s: [50, 32], ha: [58, 54], f2: [56, 90] }, p: [FLOOR, ['box', 34, 82, 20]], an: 'f', c2: null, cam: 12, dur: 3 },
  balance: { a: { ...STAND, ha: [54, 55, 0.3], f2: [56, 74] }, b: { h: [50, 57], s: [51, 31], ha: [55, 55, 0.32], f2: [57, 73] }, p: [FLOOR], hold: 1, an: 'f', dur: 3 },
  calfecc: { a: { h: [50, 35], s: [50, 9], ha: [53, 34], f: [50, 69], f2: [42, 62] }, b: { h: [50, 41], s: [50, 15], ha: [53, 40], f: [50, 75] }, p: [FLOOR, ['box', 48, 72, 22]], an: 'f', c2: null, dur: 4 },
  kneewall: { a: { h: [44, 60], s: [50, 34], ha: [72, 40], ha2: [72, 40], f: [60, 90], f2: [34, 90] }, b: { h: [49, 62], s: [56, 36], ha: [76, 40], ha2: [76, 40] }, p: [FLOOR, ['wall', 84]], an: 'f', cam: -25, dur: 3 },
});
Object.assign(BY_ID, { kb_halo: 'halo', ball_wand_druecken: 'wallpush', ball_schulter_oeffner: 'ballopen', rudern_band_hoch: 'highrow', rudern_band_brust: 'rowbandst', ball_wand_kreisen: 'wallball', ball_wand_hoch: 'wallballup', saege_rudern_band: 'sawrowband', zug_band_aussen: 'sapdER', zug_band_innen: 'sapdIR', aussenrot_band: 'physER', innenrot_band: 'physIR', aussenrot_90: 'physER90', wandengel: 'wallangel', y_heben: 'yraise', pendel: 'pendel', liegestuetz_plus: 'pushplus',
  kinn_einziehen: 'chintuck', nacken_seit: 'necktilt', nacken_drehen: 'neckturn', bws_rotation: 'bwsrot', bird_dog: 'birddog', becken_kippen: 'pelvtilt', mckenzie: 'mckenzie', knie_brust: 'kneechest',
  monster_walk: 'monster', hueft_abd: 'hipabd', fire_hydrant: 'hydrant', bein_gestreckt: 'slr', fersengleiten: 'heelslide', knie_strecken: 'kneeext', step_down: 'stepdown', einbeinstand: 'balance', waden_exz: 'calfecc', knie_wand: 'kneewall' });
BY_PAT.physio = 'stand';
// ---------- Varianten (einbeinig, ohne Gewicht, mit Band/Hantel, erleichtert/erschwert) ----------
// ['db', Achse, 1] = nur eine Kurzhantel in der vorderen Hand.
const THRUST = { s: [30, 70], h: [52, 84], ha: [52, 80, 0.2], f: [70, 90] }, BOX_T = ['box', 12, 72, 20], BRIDGE = { s: [24, 86], ha: [50, 89], h: [50, 86], f: [68, 90] };
Object.assign(MOVES, {
  hipthrustkg: { a: THRUST, b: { h: [54, 70], ha: [54, 66, 0.2] }, p: [FLOOR, BOX_T] },
  hipthrust1: { a: { ...THRUST, f2: [88, 80] }, b: { h: [54, 70], ha: [54, 66, 0.2], f2: [92, 68] }, p: [FLOOR, BOX_T] },
  hipthrustdb: { a: { ...THRUST, ha: [52, 80, 0.07] }, b: { h: [54, 70], ha: [54, 66, 0.07] }, p: [FLOOR, BOX_T, ['db', 'x', 1]] },
  bridgedb: { a: { ...BRIDGE, ha: [50, 82, 0.07] }, b: { h: [50, 70], ha: [50, 67, 0.07], hd: 34 }, p: [FLOOR, ['db', 'x', 1]] },
  bridgehi: { a: { s: [24, 86], ha: [50, 89], h: [50, 84], f: [74, 70], hd: 8 }, b: { h: [52, 65], ha: [54, 89], hd: 50 }, p: [FLOOR, ['box', 66, 70, 22]] },
  squatdb: { a: { ...STAND, ha: [52, 55, 0.24] }, b: { h: [38, 76], s: [50, 53], ha: [52, 78, 0.24] }, p: [FLOOR, ['db', 'z']] },
  squatband: { a: { ...STAND, ha: [57, 31, 0.28] }, b: { h: [38, 76], s: [50, 53], ha: [56, 54, 0.28] }, p: [FLOOR, ['band']] },
  sumosq: { a: { ...STAND, ha: [60, 40, 0.06], f: [50, 90, 0.3] }, b: { h: [43, 75], s: [50, 50], ha: [62, 54, 0.06] }, p: [FLOOR], view: 'front' },
  sumokb: { a: { ...STAND, ha: [52, 55, 0.04], f: [50, 90, 0.3] }, b: { h: [43, 75], s: [50, 50], ha: [51, 74, 0.04] }, p: [FLOOR, ['kb', 1]], view: 'front' },
  revlunge: { a: { ...STAND, f: [52, 90], f2: [49, 90] }, b: { h: [37, 70], s: [39, 44], ha: [42, 69], f: [52, 90], f2: [15, 90] }, p: [FLOOR] },
  stepupdb: { a: { h: [52, 56], s: [54, 30], ha: [55, 55, 0.24], f: [62, 72], f2: [46, 90] }, b: { h: [62, 38], s: [62, 12], ha: [63, 37, 0.24], f: [62, 72], f2: [60, 72] }, p: [FLOOR, ['box', 54, 72, 22], ['db', 'z']], an: 'h' },
  calf1: { a: { ...STAND, ha2: [53, 55], f2: [38, 78] }, b: { h: [50, 52], s: [50, 26], ha: [53, 51], ha2: [53, 51], f: [50, 87], f2: [38, 74] }, p: [FLOOR] },
  hinge1db: { a: { ...STAND, f2: [48, 90], ha: [53, 55, 0.12] }, b: { s: [75, 52], ha: [72, 78, 0.12], f2: [17, 52] }, p: [FLOOR, ['db', 'z', 1]] },
  hingeband: { a: { ...STAND, ha: [54, 56, 0.2] }, b: { h: [44, 58], s: [67, 46], ha: [64, 72, 0.2] }, p: [FLOOR, ['band']] },
  ohpband: { a: { ...STAND, ha: [53, 29, 0.32] }, b: { ha: [50, 5, 0.26] }, p: [FLOOR, ['band']], view: 'front' },
  ohpdb1: { a: { ...STAND, ha: [53, 29, 0.32], ha2: [52, 55, 0.22] }, b: { ha: [50, 5, 0.24] }, p: [FLOOR, ['db', 'z', 1]], view: 'front' },
  curlalt: { a: { ...STAND, ha: [54, 56, 0.22], ha2: [59, 37, 0.22] }, b: { ha: [59, 37, 0.22], ha2: [54, 56, 0.22] }, p: [FLOOR, ['db']] },
  pushdownband: { a: { ...STAND, s: [52, 30], ha: [61, 38, 0.1] }, b: { ha: [57, 55, 0.1] }, p: [FLOOR, ['bandx', 66, 2, 0.1]] },
  facepullband: { a: { ...STAND, ha: [75, 33, 0.1] }, b: { ha: [57, 27, 0.36] }, p: [FLOOR, ['bandx', 100, 28, 0.1]] },
  benchdiphi: { a: { ha: [40, 64], s: [40, 38], h: [46, 66], f: [82, 70] }, b: { s: [42, 52], h: [47, 80] }, p: [FLOOR, ['box', 18, 64, 26], ['box', 74, 70, 18]] },
  benchdipknee: { a: { ha: [40, 64], s: [40, 38], h: [46, 66], f: [64, 90] }, b: { s: [42, 52], h: [47, 80] }, p: [FLOOR, ['box', 18, 64, 26]] },
  tricepoh1: { a: { ...STAND, ha: [40, 20, 0.08], ha2: [52, 55, 0.22] }, b: { ha: [50, 5, 0.08] }, p: [FLOOR, ['db', 'z', 1]] },
  plankhigh: { a: PUSH, b: { h: [44, 73] }, p: [FLOOR], hold: 1 },
  plankleg: { a: { h: [44, 78], s: [70, 74], ha: [82, 88], f: [14, 90], f2: [14, 90] }, b: { f2: [8, 71] }, p: [FLOOR], an: 'ha', dur: 2.6 },
  twistdb: { a: { h: [48, 86], s: [36, 62], ha: [56, 66, 0.03], f: [72, 78], tw: 38 }, b: { tw: -38 }, p: [FLOOR, ['db', 'z', 1]], lin: 1, dur: 1.8, an: 'h' },
});
Object.assign(BY_ID, {
  hip_thrust_kg: 'hipthrustkg', hip_thrust_1: 'hipthrust1', hip_thrust_kh: 'hipthrustdb', glute_bridge_kh: 'bridgedb', glute_bridge_hoch: 'bridgehi',
  kniebeuge_kh: 'squatdb', band_kniebeuge: 'squatband', sumo_kniebeuge: 'sumosq', kb_sumo: 'sumokb', rueck_ausfall: 'revlunge', step_up_kh: 'stepupdb',
  wadenheben_1: 'calf1', einbein_rdl_kh: 'hinge1db', band_rdl: 'hingeband', band_schulterdruecken: 'ohpband', kh_schulter_1: 'ohpdb1', kh_curl_wechsel: 'curlalt',
  band_trizeps: 'pushdownband', band_face_pull: 'facepullband', erhoehte_bank_dips: 'benchdiphi', knie_bank_dips: 'benchdipknee', kh_trizeps_1: 'tricepoh1',
  kh_rudern_beid: 'bentrowdb', plank_hoch: 'plankhigh', plank_bein: 'plankleg', russian_twist_kh: 'twistdb',
});
// ---------- Mobility Beine & Hüfte ----------
// ed: 1 = Punkte sind echte Positionen (wie im Baukasten), Knie-Richtpunkte k/k2 [x, y, seitlich m] – für Haltungen mit nach außen gedrehter Hüfte.
const FLAT = { h: [50, 86], s: [24, 86] };
Object.assign(MOVES, {
  m9090: { ed: 1, a: { h: [46, 86], s: [50, 60], ha: [58, 84, 0.24], ha2: [62, 84, 0.02], f: [64, 88, -0.02], k: [56, 88, 0.36], f2: [30, 88, 0.45], k2: [44, 88, 0.42] }, b: { s: [58, 64], ha: [64, 85, 0.22], ha2: [67, 86, 0.0] }, p: [FLOOR], hold: 1, dur: 4, cam: 95 },
  m9090sw: { ed: 1, a: { h: [46, 86], s: [38, 62], ha: [30, 88, 0.22], ha2: [30, 88, 0.22], f: [64, 88, 0.3], f2: [64, 88, 0.3], k: [56, 87, 0.44], k2: [56, 80, -0.06] }, b: { k: [56, 80, -0.06], k2: [56, 87, 0.44] }, p: [FLOOR], dur: 3.4 },
  frog: { ed: 1, a: { h: [42, 79], s: [64, 79], ha: [74, 88, 0.14], ha2: [74, 88, 0.14], f: [30, 88, 0.52], f2: [30, 88, 0.52], k: [43, 88, 0.55], k2: [43, 88, 0.55] }, b: { h: [35, 81], s: [57, 80] }, p: [FLOOR], hold: 1, dur: 4, cam: 100 },
  sideadd: { ed: 1, a: { h: [50, 68], s: [54, 43], ha: [62, 60, 0.05], ha2: [62, 60, 0.05], f: [52, 88, 0.22], k: [62, 70, 0.3], f2: [50, 88, 0.8] }, b: { h: [48, 73], s: [55, 48], ha: [62, 64, 0.05], ha2: [62, 64, 0.05] }, p: [FLOOR], hold: 1, dur: 4, view: 'front' },
  hamstand: { ed: 1, a: { h: [50, 52], s: [51, 31], ha: [62, 55, 0.12], ha2: [62, 55, 0.12], f: [50, 88, 0.1], f2: [81, 65, 0.1], k2: [66, 56, 0.1] }, b: { h: [48, 52], s: [64, 37], ha: [72, 60, 0.12], ha2: [72, 60, 0.12] }, p: [FLOOR, ['box', 76, 68, 14]], hold: 1, dur: 4 },
  supham: { a: { ...FLAT, ha: [58, 66], ha2: [58, 66], f: [62, 56], f2: [84, 89] }, b: { ha: [55, 64], ha2: [55, 64], f: [56, 55] }, p: [FLOOR], an: 'h', hold: 1, dur: 4 },
  anklekn: { a: { h: [46, 74], s: [47, 48], ha: [62, 72], ha2: [62, 72], f: [62, 90], f2: [24, 88], k2: [34, 90] }, b: { h: [52, 75], s: [54, 49], ha: [70, 72], ha2: [70, 72] }, p: [FLOOR], an: 'f', c2: null, dur: 2.6 },
  couch: { a: { h: [46, 70], s: [50, 45], ha: [64, 72], ha2: [64, 72], f: [64, 90], f2: [30, 58], k2: [32, 90] }, b: { h: [47, 71], s: [46, 44] }, p: [FLOOR, ['wall', 28]], an: 'f', c2: null, hold: 1, dur: 4 },
  hipcirc: { a: { ...STAND, h: [55, 57], s: [48, 31], ha: [48, 52, 0.22] }, b: { h: [45, 57], s: [52, 31] }, p: [FLOOR], an: 'f', cam: 45, dur: 2.4 },
  legswing: { a: { ...STAND, ha: [70, 40], ha2: [53, 55], f2: [72, 70] }, b: { f2: [30, 74] }, p: [FLOOR, ['wall', 80]], an: 'f', c2: null, cam: -40, dur: 1.6 },
  legswing2: { a: { ...STAND, ha: [70, 36, 0.24], ha2: [70, 36, 0.24], f2: [56, 82, 0.5] }, b: { f2: [58, 82, -0.25] }, p: [FLOOR, ['wall', 76]], an: 'f', c2: null, cam: -70, dur: 1.6 },
  lizard: { ed: 1, a: { h: [44, 78], s: [64, 80], ha: [70, 88, 0.1], ha2: [70, 88, 0.1], f: [68, 88, 0.3], k: [60, 70, 0.32], f2: [14, 88, 0.12], k2: [30, 90, 0.1] }, b: { h: [44, 80], s: [64, 83] }, p: [FLOOR], hold: 1, dur: 4 },
  kneepend: { ed: 1, a: { ...FLAT, ha: [26, 88, 0.7], ha2: [26, 88, 0.7], f: [66, 88, 0.3], f2: [66, 88, 0.3], k: [58, 76, 0.5], k2: [58, 66, 0.0] }, b: { k: [58, 66, 0.0], k2: [58, 76, 0.5] }, p: [FLOOR], dur: 3.4 },
  happybaby: { ed: 1, a: { ...FLAT, ha: [37, 67, 0.3], ha2: [37, 67, 0.3], f: [37, 66, 0.3], f2: [37, 66, 0.3], k: [40, 78, 0.32], k2: [40, 78, 0.32] }, b: { ha: [36, 65, 0.34], ha2: [36, 65, 0.34], f: [36, 64, 0.34], f2: [36, 64, 0.34] }, p: [FLOOR], hold: 1, dur: 4, cam: 90 },
  gate: { ed: 1, a: { h: [50, 52], s: [50, 31], ha: [51, 50, 0.22], ha2: [51, 50, 0.22], f: [50, 88, 0.1], f2: [66, 70, 0.1], k2: [66, 52, 0.12] }, b: { f2: [52, 70, 0.5], k2: [52, 52, 0.5] }, p: [FLOOR], cam: 55, dur: 3 },
  calfstep: { a: { h: [50, 38], s: [50, 12], ha: [53, 37], f: [50, 72] }, b: { h: [50, 40], s: [50, 14], ha: [53, 39], f: [50, 74] }, p: [FLOOR, ['box', 52, 72, 22]], an: 'f', c2: null, hold: 1, dur: 4 },
  shinst: { ed: 1, a: { h: [20, 82], s: [17, 61], ha: [12, 85, 0.2], ha2: [12, 85, 0.2], f: [18, 88, 0.1], k: [38, 89, 0.12] }, b: { h: [20, 80], s: [15, 60] }, p: [FLOOR], hold: 1, dur: 4 },
  sqstand: { ed: 1, a: { h: [45, 53], s: [58, 76], ha: [56, 86, 0.12], ha2: [56, 86, 0.12], f: [50, 88, 0.13], f2: [50, 88, 0.13], k: [56, 70, 0.14], k2: [56, 70, 0.14] }, b: { h: [40, 80], s: [50, 56], k: [62, 64, 0.2], k2: [62, 64, 0.2] }, p: [FLOOR], dur: 3.4 },
});
Object.assign(BY_ID, {
  hueft_9090: 'm9090', hueft_9090_wechsel: 'm9090sw', frosch: 'frog', seit_adduktor: 'sideadd', beinb_stehend: 'hamstand', beinb_liegend: 'supham', sprunggelenk_kniend: 'anklekn',
  couch_stretch: 'couch', hueft_kreisen: 'hipcirc', bein_schwingen: 'legswing', bein_schwingen_seit: 'legswing2', eidechse: 'lizard', knie_pendeln: 'kneepend', happy_baby: 'happybaby',
  hueft_tor: 'gate', wade_stufe: 'calfstep', schienbein: 'shinst', hocke_strecken: 'sqstand',
});
// ---------- Animal Walks & Sprünge ----------
// lin: 1 = Hände/Füße wechseln gegengleich (Laufen auf allen vieren); Sprünge mit Anker an der Hüfte (an: 'h').
Object.assign(MOVES, {
  beast: { a: { h: [40, 69], s: [66, 68], ha: [68, 90, 0.2], f: [26, 90, 0.14] }, b: { h: [40, 68] }, p: [FLOOR], hold: 1, an: 'f', c2: 'ha' },
  crab: { a: { h: [48, 67], s: [30, 64], ha: [24, 90, 0.2], ha2: [32, 90, 0.2], f: [70, 90, 0.16], f2: [62, 90, 0.16] }, b: { ha: [32, 90, 0.2], ha2: [24, 90, 0.2], f: [62, 90, 0.16], f2: [70, 90, 0.16] }, p: [FLOOR], lin: 1, dur: 1.4, an: 'h' },
  duck: { ed: 1, a: { h: [44, 78], s: [50, 57], ha: [62, 64, 0.06], ha2: [62, 64, 0.06], f: [56, 88, 0.16], k: [62, 70, 0.22], f2: [40, 88, 0.16], k2: [48, 80, 0.22] }, b: { f: [40, 88, 0.16], k: [48, 80, 0.22], f2: [56, 88, 0.16], k2: [62, 70, 0.22] }, p: [FLOOR], lin: 1, dur: 1.3 },
  gorilla: { a: { h: [42, 72], s: [60, 60], ha: [74, 90, 0.12], f: [44, 90, 0.32] }, b: { h: [54, 72], s: [70, 58], ha: [76, 90, 0.12], f: [60, 90, 0.32] }, p: [FLOOR], dur: 1.6, an: 'ha', c2: null },
  lizcrawl: { ed: 1, a: { h: [44, 77], s: [66, 75], ha: [78, 88, 0.32], e: [70, 74, 0.44], ha2: [58, 88, 0.32], e2: [58, 72, 0.44], f: [12, 88, 0.14], k: [28, 86, 0.16], f2: [44, 86, 0.42], k2: [58, 80, 0.5] }, b: { ha: [58, 88, 0.32], e: [58, 72, 0.44], ha2: [78, 88, 0.32], e2: [70, 74, 0.44], f: [44, 86, 0.42], k: [58, 80, 0.5], f2: [12, 88, 0.14], k2: [28, 86, 0.16] }, p: [FLOOR], lin: 1, dur: 1.8, cam: 35 },
  seal: { a: { h: [44, 84], s: [68, 65], ha: [76, 90, 0.2], ha2: [66, 90, 0.2], f: [10, 89, 0.1] }, b: { ha: [66, 90, 0.2], ha2: [76, 90, 0.2] }, p: [FLOOR], lin: 1, dur: 1.2, an: 'h' },
  frogjump: { a: { h: [42, 79], s: [56, 62], ha: [58, 90, 0.1], f: [50, 90, 0.3] }, b: { h: [58, 48], s: [72, 27], ha: [84, 12, 0.2], f: [48, 78, 0.16] }, p: [FLOOR], dur: 1.5, an: 'h' },
  tuckjump: { a: { h: [46, 70], s: [55, 46], ha: [46, 66, 0.2], f: [50, 90, 0.12] }, b: { h: [50, 44], s: [52, 18], ha: [64, 38, 0.2], f: [56, 60, 0.12] }, p: [FLOOR], dur: 1.2, an: 'h' },
  broadjump: { a: { h: [40, 72], s: [55, 50], ha: [32, 62, 0.2], f: [50, 90, 0.12] }, b: { h: [66, 54], s: [80, 34], ha: [104, 40, 0.2], f: [66, 76, 0.12] }, p: [FLOOR], dur: 1.6, an: 'h' },
  sidehop: { a: { h: [50, 58], s: [50, 32], ha: [54, 52, 0.24], f: [50, 90, 0.32], f2: [50, 90, -0.12] }, b: { f: [50, 90, -0.12], f2: [50, 90, 0.32] }, p: [FLOOR], view: 'front', dur: 0.9, an: 'h' },
  hop1: { a: { h: [48, 62], s: [54, 38], ha: [60, 52], ha2: [44, 56], f: [50, 90], f2: [40, 74] }, b: { h: [56, 52], s: [60, 27], ha: [44, 46], ha2: [64, 42], f: [56, 80], f2: [46, 70] }, p: [FLOOR], dur: 1, an: 'h' },
});
Object.assign(BY_ID, {
  baer_halten: 'beast', krebsgang: 'crab', entengang: 'duck', gorilla: 'gorilla', echsengang: 'lizcrawl', robbengang: 'seal',
  froschsprung: 'frogjump', hocksprung: 'tuckjump', weitsprung: 'broadjump', seitsprung: 'sidehop', einbeinsprung: 'hop1',
});
BY_PAT.animal = 'crawl';
// ---------- Zusatzgeräte: Plyo-Box und Faszienrolle ----------
// ['roll', x, Körperteil] = Faszienrolle quer auf dem Boden; die 3D-Figur legt sie unter thigh/calf/back/pelvis, x gilt für die 2D-Figur.
const ROLL = (x, k) => ['roll', x, k];
Object.assign(MOVES, {
  rollquad: { a: { h: [46, 79], s: [72, 74], ha: [84, 88], f: [16, 86] }, b: { h: [38, 79], s: [64, 74], ha: [76, 88], f: [8, 86] }, p: [FLOOR, ROLL(36, 'thigh')], an: 'h', lin: 1, dur: 3 },
  rollham: { a: { h: [36, 80], s: [32, 55], ha: [24, 88], f: [80, 84] }, b: { h: [46, 80], s: [42, 55], ha: [34, 88], f: [90, 84] }, p: [FLOOR, ROLL(57, 'thigh')], an: 'h', lin: 1, dur: 3 },
  rollcalf: { a: { h: [24, 79], s: [20, 54], ha: [12, 88], f: [68, 83] }, b: { h: [34, 79], s: [30, 54], ha: [22, 88], f: [78, 83] }, p: [FLOOR, ROLL(58, 'calf')], an: 'h', lin: 1, dur: 3 },
  rollback: { a: { h: [56, 79], s: [32, 81.5], ha: [26, 70], f: [72, 90] }, b: { h: [62, 80], s: [38, 81.5], ha: [32, 70] }, p: [FLOOR, ROLL(36, 'back')], an: 'f', lin: 1, dur: 3 },
  rollglute: { a: { h: [44, 80], s: [38, 55], ha: [28, 88], f: [70, 90] }, b: { h: [50, 80], s: [44, 55], ha: [32, 88] }, p: [FLOOR, ROLL(45, 'pelvis')], an: 'f', lin: 1, dur: 3 },
  boxsquat: { a: { ...STAND, ha: [62, 44] }, b: { h: [40, 67], s: [53, 46], ha: [72, 48] }, p: [FLOOR, ['box', 27, 71, 18]] },
  depthjump: { a: { h: [36, 40], s: [37, 14], ha: [38, 39], f: [36, 72] }, b: { h: [62, 74], s: [70, 52], ha: [80, 62], f: [70, 90] }, p: [FLOOR, ['box', 24, 72, 24]], dur: 1.6 },
});
Object.assign(BY_ID, {
  rolle_quad: 'rollquad', rolle_beinb: 'rollham', rolle_wade: 'rollcalf', rolle_ruecken: 'rollback', rolle_po: 'rollglute', box_squat: 'boxsquat', depth_jump: 'depthjump',
});
// Baukasten erwartet bei ed-Bewegungen vollständige Haltungen in a und b.
for (const m of Object.values(MOVES)) if (m.ed) m.b = { ...m.a, ...m.b };
// Eigene Animation aus dem Baukasten (e.anim): eine Arbeitskopie, damit Zwischenwerte der 3D-Figur nicht mitgespeichert werden.
let OWN = new WeakMap();
export const ownReset = () => { OWN = new WeakMap(); };
const okPt = (p) => Array.isArray(p) && p.length >= 2 && p.every((x) => Number.isFinite(x));
export const validAnim = (m) => !!(m && m.a && m.b && Array.isArray(m.p) && ['h', 's', 'ha', 'f'].every((k) => okPt(m.a[k])) && Object.values(m.b).every((v) => typeof v === 'number' || okPt(v)));
const own = (m) => { let c = OWN.get(m); if (!c) { c = JSON.parse(JSON.stringify(m)); OWN.set(m, c); } return c; };
export const moveKeyOf = (e) => (e.mv && MOVES[e.mv] ? e.mv : [BY_ID[e.id], BY_PAT[e.p], BY_MUS[e.m]].find((k) => k && MOVES[k]) || 'stand');
export const moveOf = (e) => (e.anim && validAnim(e.anim) ? own(e.anim) : null) || MOVES[e.mv] || MOVES[BY_ID[e.id] || BY_PAT[e.p] || BY_MUS[e.m] || 'stand'];
/** Bewegung aus der Bibliothek (Vorlage für den Baukasten) und alle Namen dafür. */
export const moveByKey = (k) => MOVES[k];
export const moveKeys = () => Object.keys(MOVES);

// ---------- Beschreibung → Bewegung (für eigene Übungen) ----------
// Kein Sprachmodell: Die Beschreibung wird nach Schlüsselwörtern durchsucht und der passendsten Bewegung zugeordnet.
const WORDS = {
  pushup: 'liegestütz pushup drücken boden brust', pushwide: 'Liegestütz_weit weit breit', pushclose: 'Liegestütz_eng eng diamant trizeps', inclpush: 'Liegestütz_erhöht erhöht hände bank schräg', declpush: 'Liegestütz_Füße_hoch füße erhöht decline',
  pike: 'pike pikepushup schulter liegestütz hüfte hoch', hspuwall: 'Handstand-Liegestütz_Wand liegestütz wand drücken kopfüber', hs: 'Handstand halten kopfüber halten', dips: 'dips barren stütz beugen', benchdip: 'Dips_Bank bank stuhl trizeps', ringdip: 'Dips_Ringe ringe',
  bench: 'bankdrücken langhantel bank liegen drücken brust', benchdb: 'Bankdrücken_Kurzhantel kurzhantel bank liegen drücken', incline: 'schrägbank langhantel drücken', inclinedb: 'Schrägbank_Kurzhantel kurzhantel drücken', floorpress: 'Bodendrücken boden liegen drücken kurzhantel', fly: 'fliegende flys bank kurzhantel arme öffnen', crossover: 'Cable_Crossover kabel cross brust zusammenführen stehen', chestpress: 'brustpresse maschine sitzen drücken',
  ohp: 'schulterdrücken überkopf langhantel stehen drücken', ohpdb: 'Schulterdrücken_Kurzhantel überkopf kurzhantel drücken', ohpkb: 'Kettlebell-Drücken drücken überkopf', latraise: 'seitheben seitlich arme heben kurzhantel schulter', frontraise: 'frontheben vorne arme heben', revfly: 'Reverse_Fly vorgebeugt hintere schulter arme öffnen', facepull: 'Face_Pull kabel gesicht ziehen', pullapart: 'Pull_Apart band auseinander ziehen', shrug: 'shrugs schultern heben nacken',
  hang: 'hängen deadhang stange aushängen halten', pullup: 'klimmzug pullup chinup stange hochziehen', pullwide: 'Klimmzug_weit weit breit', pullclose: 'Klimmzug_eng eng untergriff chin', pulldown: 'latzug latziehen kabel sitzen ziehen', row: 'Australian_Pull-up rudern tisch stange körper hochziehen australian invertedrow', rowring: 'Rudern_Ringe ringe', bentrow: 'Rudern_vorgebeugt vorgebeugt langhantel ziehen', bentrowdb: 'Rudern_Kurzhantel vorgebeugt kurzhantel ziehen', cablerow: 'Rudern_Kabel kabel sitzen ziehen', backext: 'rückenstrecker hyperextension oberkörper heben', mu: 'Muscle-up stange über',
  curldb: 'Bizeps-Curl_Kurzhantel bizeps kurzhantel arme beugen', curlbb: 'Curl_Langhantel bizeps langhantel sz', curlcable: 'Curl_Kabel kabel band bizeps', pushdown: 'Trizepsdrücken trizeps drücken kabel seil runter', tricepoh: 'Trizeps_über_Kopf über kopf strecken', skull: 'stirndrücken skullcrusher liegen trizeps', kickback: 'kickback trizeps vorgebeugt strecken', farmer: 'Farmer_Walk tragen gehen gewichte farmer walk',
  squat: 'kniebeuge squat hocke beugen beine airsquat', squatbb: 'langhantelkniebeuge kniebeuge langhantel nacken squat', squatfront: 'frontkniebeuge langhantel vorne', goblet: 'goblet kniebeuge kettlebell sandsack vor brust halten', jump: 'Jump_Squat hocke sprung kniebeuge springen hoch hocksprung strecksprung', pistol: 'Pistol_Squat pistol einbeinig kniebeuge', legpress: 'beinpresse maschine drücken beine', legext: 'beinstrecker sitzen strecken', legcurl: 'beinbeuger liegen beugen', wallsit: 'wandsitzen wand halten sitzen',
  lunge: 'ausfallschritt lunge schritt nach vorne', lungedb: 'Ausfallschritt_Kurzhantel kurzhantel gewichte', bulgariandb: 'Bulgarian_Split_Squat_Kurzhantel split fuß erhöht hinten', stepup: 'Step-up aufsteigen kiste bank steigen', bridge_g: 'beckenheben glutebridge po hüfte heben liegen', hipthrust: 'Hip_Thrust langhantel hüfte bank', donkey: 'Donkey_Kick vierfüßler bein nach hinten kick po', nordic: 'nordic knien nach vorne ablassen',
  hinge: 'vorbeugen hüfte kreuzheben ohne gewicht', hingedb: 'Rumänisches_Kreuzheben rumänisch kreuzheben kurzhantel vorbeugen', hingebb: 'Rumänisches_Kreuzheben_Langhantel rumänisch kreuzheben langhantel', deadlift: 'kreuzheben langhantel boden heben deadlift', sumo: 'sumo kreuzheben breit', goodmorning: 'Good_Morning morning langhantel nacken vorbeugen', swing: 'Kettlebell_Swing swing schwingen', calf: 'wadenheben zehenspitzen fersen heben', calfdb: 'Wadenheben_Kurzhantel kurzhantel',
  plank: 'plank unterarmstütz stütz halten brett', sideplank: 'Seitstütz seitlich plank', hollow: 'Hollow_Body hollow schiffchen halten rücken liegen', crunch2: 'crunch bauch aufrollen', situp: 'Sit-up aufsetzen', revcrunch: 'Reverse_Crunch crunch knie zur brust becken heben', legraise: 'Beinheben liegen beine heben', bicycle: 'Fahrrad-Crunch crunch ellbogen knie', twist: 'Russian_Twist twist drehen sitzen rotation', flutter: 'Flutter_Kicks kicks beine wechselnd', vup: 'klappmesser vup', deadbug: 'Dead_Bug käfer arm bein strecken rücken', climber: 'Mountain_Climber bergsteiger mountain climber knie ziehen stütz', wheel: 'bauchroller ab wheel ausrollen', kneeraise: 'Knieheben_hängend hängen knie heben stange', hlegraise: 'Beinheben_hängend hängen beine heben stange', lsit: 'L-Sit stütz beine gestreckt halten', pallof: 'pallof anti rotation kabel band vor brust',
  run: 'laufen joggen rennen', walk: 'gehen spazieren wandern marschieren', sprint: 'sprint schnell rennen intervall', cycle: 'Radfahren rad fahrrad ergometer treten spinning', rowergo: 'rudergerät ruderergometer', stride: 'crosstrainer ellipse', step: 'stepper treppe steigen', rope: 'seilspringen seil springen', burpee: 'burpee', jackx: 'hampelmann jumpingjack', boxing: 'boxen schlagen schattenboxen sandsack', boxjump: 'Box_Jump kiste springen aufspringen', skater: 'skater seitlich springen', thruster: 'thruster kniebeuge drücken überkopf', swim: 'schwimmen kraulen wasser',
  catcow: 'Katze-Kuh kuh vierfüßler rücken rund', child: 'kindhaltung knien ablegen dehnen', hipflex: 'hüftbeuger dehnen kniend', seatfold: 'vorbeuge sitzen beinbeuger dehnen', quadst: 'Oberschenkeldehnung oberschenkel dehnen ferse po stehen', calfst: 'Wadendehnung wade dehnen wand', chestst: 'Brustdehnung brust dehnen arme öffnen', armcirc: 'armkreisen arme kreisen', inch: 'inchworm raupe hände vorlaufen', deepsquat: 'Tiefe_Hocke hocke halten', stand: 'stehen stand',
  kneepush: 'Knie-Liegestütz knie liegestütz kniend', archer: 'Archer-Liegestütz archer bogenschütze liegestütz seitlich', ppush: 'Pseudo-Planche planche liegestütz vorlehnen', pikehi: 'Pike_erhöht erhöht füße liegestütz', pushfast: 'Klatsch-Liegestütz explosiv liegestütz klatschen plyo', pushone: 'Einarm-Liegestütz einarmig liegestütz', pushring: 'Ring-Liegestütz ringe liegestütz',
  hswall: 'Handstand_an_der_Wand wandhandstand handstand wand halten', hspu: 'Handstand-Liegestütz handstanddrücken hspu frei', wallwalk: 'Wall_Walk wand hochlaufen handstand', crow: 'krähe crow kranich balance hände',
  lean: 'Planche_Lean planche lean vorlehnen', pltuck: 'Tuck_Planche planche tuck gehockt', pladv: 'Advanced_Planche planche advanced tuck', planche: 'planche straddle gegrätscht waagerecht stütz',
  lsittuck: 'L-Sit_gehockt lsit tuck gehockt', lsitone: 'L-Sit_einbeinig lsit einbeinig', vsit: 'V-Sit beine hoch stütz', support: 'stütz barren support halten', bardip: 'Stangen-Dips stange dips', dipneg: 'Negativ-Dips dips negativ langsam ablassen', muneg: 'Muscle-up_negativ muscleup negativ langsam',
  scap: 'Scap_Pull schulterblatt scapula hängen', pullneg: 'Negativ-Klimmzug klimmzug negativ langsam ablassen', pullhi: 'Explosiv-Klimmzug explosiv klimmzug brust', pullarcher: 'Archer-Klimmzug archer klimmzug', pullone: 'Einarm-Klimmzug einarmig klimmzug',
  t2b: 'Toes_to_Bar zehen stange füße hängen', wiper: 'scheibenwischer windshieldwiper beine seitlich hängen', dragon: 'Dragon_Flag drachenfahne körper gestreckt liegen', skincat: 'Skin_the_Cat skin cat stange drehen',
  fl: 'Front_Lever front lever waagerecht hängen', fltuck: 'Front_Lever_gehockt frontlever tuck gehockt', fladv: 'Front_Lever_advanced frontlever advanced tuck', flone: 'Front_Lever_einbeinig frontlever einbeinig', bl: 'Back_Lever back lever waagerecht', bltuck: 'Back_Lever_gehockt backlever tuck gehockt',
  superman: 'superman bauchlage arme beine heben', bandrow: 'Band-Rudern band rudern ziehen', curl: 'Bizeps-Curl curl band', curlham: 'Hammer-Curl hammer curl', wristcurl: 'Handgelenk-Curl handgelenk curl', raise: 'Armheben arme heben vorne',
  bulgarian: 'Bulgarian_Split_Squat split kettlebell fuß erhöht', cossack: 'kosakenkniebeuge cossack kosak seitlich', shrimp: 'Shrimp_Squat shrimp garnele einbeinig knie hinten', revnordic: 'Nordic_Squat reverse_nordic nordic kniend zurücklehnen rückwärts', sissy: 'Sissy_Squat sissy kniebeuge zurücklehnen', lungebb: 'Ausfallschritt_Langhantel langhantel',
  hinge1: 'Einbeiniges_Kreuzheben einbeinig kreuzheben kettlebell', bridge1: 'Einbeiniges_Beckenheben einbeinig beckenheben', slider: 'Slider_Curl slider beinbeuger', knees: 'High_Knees kniehebelauf knie hoch laufen', jack: 'Hampelmann_Variante', crawl: 'bärengang bearcrawl krabbeln vierfüßler',
  fold: 'Vorbeuge_stehend stehen dehnen', cobra: 'kobra cobra bauchlage strecken', bridge: 'brücke rückenbrücke hohlkreuz', pigeon: 'taube pigeon hüfte dehnen', butterfly: 'schmetterling sitzen dehnen', hund: 'Herabschauender_Hund downwarddog herabschauender yoga', pancake2: 'Pancake grätsche vorbeuge', wgs: 'Weltbeste_Dehnung dehnung', fig4: 'Po-Dehnung dehnen figur', shst: 'Schulterdehnung schulter dehnen', trist: 'Trizepsdehnung trizeps dehnen', wrist: 'handgelenke kreisen',
  benchclose: 'Bankdrücken_eng eng', pecdeck: 'Butterfly-Maschine maschine brust', ohpseat: 'schulterpresse maschine sitzen', latraiseband: 'Seitheben_Band band', revpec: 'Reverse_Butterfly maschine', pulldownclose: 'Latzug_eng eng', sapd: 'Überzug_Kabel kabel', bentrowkb: 'Kettlebell-Rudern rudern', machrow: 'Rudermaschine rudern maschine', legcurlseat: 'Beinbeuger_sitzend sitzen', abduct: 'abduktor beine auseinander', adduct: 'adduktor beine zusammen', calfsit: 'Wadenheben_sitzend sitzen',
};
// Physio-Bewegungen (Recovery)
Object.assign(WORDS, {
  rowbandst: 'Band-Rudern_stehend rudern band brust stehend ziehen', halo: 'Kettlebell_Halo halo kettlebell kopf kreisen', wallpush: 'Ball_gegen_die_Wand_drücken wallpush gymnastikball wand drücken schulterblatt scapula', ballopen: 'Schulter-Öffner_am_Ball öffner opener gymnastikball schulter seitlich dehnen', highrow: 'Rudern_hoher_Ellbogen highrow band rudern ellbogen hoch', wallball: 'Ball_an_der_Wand ball gymnastikball wand kreisen schulterblatt', wallballup: 'Ball_hochrollen ball gymnastikball wand hochrollen schulterblatt', sawrowband: 'Säge-Rudern säge sägen rudern einarmig band boden ausfallschritt',
  sapdER: 'Band-Zug_außen bandzug gestreckt arme runter ziehen außen daumen', sapdIR: 'Band-Zug_innen bandzug gestreckt arme runter ziehen innen daumen',
  physER: 'Außenrotation außenrotation schulter rotation band ellbogen außen', physIR: 'Innenrotation innenrotation schulter rotation band innen', physER90: 'Außenrotation_90° außenrotation 90 schulterhöhe band', wallangel: 'Wand-Engel wandengel wallslide wand arme gleiten', yraise: 'Y-Heben bauchlage arme heben schulterblatt', pendel: 'Pendelübung pendel codman arm hängen kreisen', pushplus: 'Liegestütz-Plus serratus schulterblatt plus',
  chintuck: 'Kinn_einziehen kinn chintuck doppelkinn nacken', necktilt: 'Nackendehnung nacken seitlich neigen ohr', neckturn: 'Kopf_drehen kopf nacken drehen rotation', bwsrot: 'BWS-Rotation brustwirbelsäule rotation drehen sitzen oberkörper', birddog: 'Bird_Dog birddog vierfüßler arm bein strecken', pelvtilt: 'Beckenkippen becken kippen rückenlage', mckenzie: 'McKenzie bauchlage rücken strecken hochdrücken', kneechest: 'Knie_zur_Brust knie brust rückenlage ziehen',
  monster: 'Miniband monsterwalk seitgehen band seitlich gehen', hipabd: 'Hüftabduktion abduktion bein seitlich heben stehen', hydrant: 'Fire_Hydrant hydrant vierfüßler knie seitlich', slr: 'Beinheben_gestreckt gestreckt bein heben knie liegen', heelslide: 'Fersengleiten ferse gleiten knie beugen', kneeext: 'Kniestrecken knie strecken sitzen stuhl', stepdown: 'Step-down stufe abstieg absenken', balance: 'Einbeinstand einbeinig balance gleichgewicht stehen', calfecc: 'Wadenabsenken exzentrisch achilles ferse stufe', kneewall: 'Knie-zur-Wand sprunggelenk knie wand dorsalflexion',
});
// Animal Walks & Sprünge
Object.assign(WORDS, {
  beast: 'Beast_Hold beast bär halten vierfüßler schweben', crab: 'Krebsgang krebs krabbe crab rückwärts hände hinten', duck: 'Entengang ente duck hocke gehen watscheln',
  gorilla: 'Gorilla gorilla affe ape hocke hüpfen', lizcrawl: 'Echsengang echse lizard_crawl spiderman krabbeln', seal: 'Robbengang robbe seal schleifen',
  frogjump: 'Froschsprung froschsprung frog_jump frog hops springen', tuckjump: 'Hocksprung hocksprung tuck knie brust springen', broadjump: 'Weitsprung weitsprung broad standweitsprung',
  sidehop: 'Seitsprung seitsprung linie seitlich hüpfen', hop1: 'Einbeinsprung einbeinig hüpfen hop einbein',
});
// Mobility Beine & Hüfte
Object.assign(WORDS, {
  m9090: '90/90 9090 hüfte rotation sitzen dehnen', m9090sw: '90/90-Wechsel 9090 wechsel knie kippen sitzen hüfte', frog: 'Froschhaltung frosch frog adduktoren knie weit', sideadd: 'Adduktoren-Dehnung adduktoren seitlich breit dehnen innenseite',
  hamstand: 'Beinbeuger_stehend beinbeuger ferse stufe stehen dehnen', supham: 'Beinbeuger_liegend beinbeuger rückenlage bein hoch dehnen', anklekn: 'Sprunggelenk_kniend sprunggelenk knöchel halbkniestand knie vor',
  couch: 'Couch-Stretch couch sofa hüftbeuger oberschenkel kniend wand', hipcirc: 'Hüftkreisen hüfte becken kreisen', legswing: 'Beinschwingen bein schwingen pendeln vor zurück', legswing2: 'Beinschwingen_seitlich bein schwingen seitlich quer',
  lizard: 'Eidechse lizard ausfallschritt tief hände boden', kneepend: 'Knie-Pendel knie pendeln rückenlage seite kippen', happybaby: 'Happy_Baby happybaby baby füße halten rückenlage', gate: 'Hüftöffner hüftöffner knie öffnen tor gate',
  calfstep: 'Wadendehnung_Stufe wade stufe ferse senken', shinst: 'Schienbein-Dehnung schienbein fersensitz fußrücken', sqstand: 'Squat-to-Stand hocke stand zehen greifen',
});
const norm = (t) => (t || '').toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim();
// Wortstamm: Umlaute auflösen, Endungen wie -e/-en/-s abschneiden („Klimmzüge“ = „Klimmzug“, „Squats“ = „Squat“).
const stem = (w) => { w = w.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss'); while (w.length > 3 && /[ens]$/.test(w)) w = w.slice(0, -1); return w; };
const KEYS = {};
/** Liefert die passendsten Bewegungen zu einem Text: [{ k, score }], beste zuerst. score 0 = nur geraten (über den Muskel). */
export { norm, stem };
export function guess(text, e = {}) {
  const raw = norm(text).split(' ').filter(Boolean);
  // auch zusammengezogene Wörter prüfen: „pull ups“ → „pullups“, „toes to bar“ → „toestobar“
  const ws = [...new Set([...raw, ...raw.slice(1).map((w, i) => raw[i] + w), ...raw.slice(2).map((w, i) => raw[i] + raw[i + 1] + w)].filter((w) => w.length > 2).map(stem))], out = [];
  for (const [k, kw] of Object.entries(WORDS)) {
    if (!MOVES[k]) continue; const ks = KEYS[k] || (KEYS[k] = kw.split(' ').map((t) => norm(t).split(' ')).map((ps) => [stem(ps.join('')), ps.filter((w) => w.length > 2).map(stem)]).filter(([w]) => w.length > 2)); let sc = 0;
    ks.forEach(([key, parts], i) => {
      const hi = i === 0 ? 4 : 2;
      if (ws.includes(key) || (parts.length > 1 && parts.every((x) => ws.includes(x)))) sc += hi;
      else if (ws.some((w) => (key.length > 3 && w.startsWith(key)) || (key.length > 4 && w.includes(key)) || (w.length > 4 && key.startsWith(w)))) sc += hi / 2;
    });
    if (sc) out.push({ k, score: sc });
  }
  out.sort((a, b) => b.score - a.score);
  const fb = BY_PAT[e.p] || BY_MUS[e.m] || 'stand'; if (!out.find((o) => o.k === fb)) out.push({ k: fb, score: 0 });
  return out.slice(0, 5);
}
const cap = (w) => w[0].toUpperCase() + w.slice(1);
let LABEL = null;
/** Kurzer Name einer Bewegung für die Auswahl-Knöpfe; gleiche Namen bekommen das zweite Wort dazu. */
export const moveName = (k) => {
  if (!LABEL) {
    LABEL = {}; const W = Object.entries(WORDS).map(([m, kw]) => [m, kw.split(' ')]);
    for (const [m, w] of W) {
      const same = W.filter(([o, v]) => o !== m && v[0] === w[0]), first = !same.length || W.find(([, v]) => v[0] === w[0])[0] === m;
      const x = first ? null : w.slice(1).find((t) => !same.some(([, v]) => v.includes(t))) || w[1];
      LABEL[m] = cap(w[0].replace(/_/g, ' ')) + (x ? ' ' + x : '');
    }
  }
  return LABEL[k] || cap(k);
};

function ik(a, b, len, dir) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(0.01, Math.min(Math.hypot(dx, dy), len * 2 - 0.01));
  const a0 = Math.atan2(dy, dx), A = Math.acos(d / (2 * len)) * dir;
  const j = [a[0] + len * Math.cos(a0 + A), a[1] + len * Math.sin(a0 + A)];
  return [j, [a[0] + d * Math.cos(a0), a[1] + d * Math.sin(a0)]];
}
const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** Stelle im Ablauf a → k… → b zur Phase t (0…1): ganze Zahl = Haltung, Nachkomma = Weg zur nächsten.
 *  kd (optional) = Dauer je Abschnitt im Verhältnis zueinander, sonst sind alle Abschnitte gleich lang. */
function keyPos(m, t) {
  const n = m.k.length + 1, c = Math.min(0.9999, Math.max(0, t)); if (!m.kd || m.kd.length !== n) return c * n;
  let u = c * m.kd.reduce((x, y) => x + y, 0), i = 0; while (i < n - 1 && u >= m.kd[i]) { u -= m.kd[i]; i++; } return i + Math.min(0.9999, u / (m.kd[i] || 1));
}
/** Phasen, an denen genau eine Haltung des Ablaufs erreicht ist (für Bildausschnitt und Prüfungen). */
export function keyTimes(m) {
  if (!m.k || !m.k.length) return [0, 0.5, 1]; const n = m.k.length + 1, kd = m.kd && m.kd.length === n ? m.kd : Array(n).fill(1), tot = kd.reduce((x, y) => x + y, 0);
  let c = 0; return [0, ...kd.slice(0, -1).map((d) => (c += d) / tot), 1];
}
/** Bewegungsarten mit eigener Bahn (m.art, v2.32): 'sprung' (m.fly = Sprunghöhe in Bild-Einheiten), 'schwung' (Pendel), 'wurf' (Gerät verlässt die Hand),
 *  'hang' (hängt am Griff), 'lauf' (Schritte im Kreis). Eine Phase über 1 heißt: Endhaltung b plus Sonderabschnitt (Flug) mit Anteil s = t − 1. */
export const GRAV = 9.81;
/** Flugzeit eines Sprungs mit der Höhe h (m): hoch und wieder herunter, T = 2·√(2h/g). */
export const flyTime = (h) => 2 * Math.sqrt(2 * Math.max(0.02, h) / GRAV);
/** Schwingungsdauer eines Pendels der Länge l (m): T = 2π·√(l/g). */
export const swingTime = (l) => 2 * Math.PI * Math.sqrt(Math.max(0.2, l) / GRAV);
const UNIT = 0.0244; // m je Bild-Einheit (Mann, wie DEFD im Baukasten)
function shiftUp(J, dy) { const mv = (p) => p && [p[0], p[1] - dy, ...p.slice(2)]; for (const k of ['h', 's', 'head']) J[k] = mv(J[k]); for (const k of ['arm', 'arm2', 'leg', 'leg2']) J[k] = J[k].map(mv); for (const g of ['raw', 'hint']) for (const k in J[g]) J[g][k] = mv(J[g][k]); return J; }
export function joints(m, t) {
  if (t > 1) { const s = Math.min(1, t - 1), J = joints(m, 1); return m.art === 'sprung' ? shiftUp(J, (m.fly || 10) * 4 * s * (1 - s)) : J; }
  let a = m.a, b = { ...a, ...m.b };
  if (m.k) { const seq = [m.a, ...m.k.map((p) => ({ ...m.a, ...p })), b], x = keyPos(m, t), i = Math.floor(x); a = seq[i]; b = { ...a, ...seq[i + 1] }; t = x - i; if (!m.loop) t += (t * t * (3 - 2 * t) - t) * 0.4; }
  const g = (k, k0) => mix(a[k] || a[k0], b[k] || b[k0] || a[k] || a[k0], t);
  const h = g('h'), s0 = g('s'), d = Math.hypot(s0[0] - h[0], s0[1] - h[1]) || 1, u = [(s0[0] - h[0]) / d, (s0[1] - h[1]) / d];
  const s = [h[0] + u[0] * L.torso, h[1] + u[1] * L.torso], head = [s[0] + u[0] * 9.5, s[1] + u[1] * 9.5];
  const kb = m.kb || -1;
  const eb = m.eb || 1, lat = (k, k0) => { const p = a[k] || a[k0], q = b[k] || b[k0] || p, x = p && p[2], y = q && q[2]; return x == null && y == null ? null : (x ?? y) + ((y ?? x) - (x ?? y)) * t; };
  // Ellbogen e/e2, Knie k/k2 (nur Baukasten): Richtpunkt, auf welcher Seite das Gelenk knickt; dritte Zahl = seitlicher Abstand
  const pick = (k, k0) => { const q = b[k] || b[k0], p = a[k] || a[k0] || q; return p ? mix(p, q || p, t) : null; };
  const lim = (r, tg, len, dir, k, k0) => { const hn = pick(k, k0); if (!hn) return ik(r, tg, len, dir); const A = ik(r, tg, len, 1), B = ik(r, tg, len, -1); return Math.hypot(A[0][0] - hn[0], A[0][1] - hn[1]) <= Math.hypot(B[0][0] - hn[0], B[0][1] - hn[1]) ? A : B; };
  return { h, s, head, arm: lim(s, g('ha'), L.arm, eb, 'e'), arm2: lim(s, g('ha2', 'ha'), L.arm, eb, 'e2', 'e'), leg: lim(h, g('f'), L.leg, kb, 'k'), leg2: lim(h, g('f2', 'f'), L.leg, kb, 'k2', 'k'),
    raw: { ha: g('ha'), ha2: g('ha2', 'ha'), f: g('f'), f2: g('f2', 'f') }, lat: { ha: lat('ha'), ha2: lat('ha2', 'ha'), f: lat('f'), f2: lat('f2', 'f') },
    jlat: { ha: lat('e'), ha2: lat('e2', 'e'), f: lat('k'), f2: lat('k2', 'k') }, hint: { ha: pick('e'), ha2: pick('e2', 'e'), f: pick('k'), f2: pick('k2', 'k') } };
}
const P = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
const limb = (r, j, c) => `<path class="${c}" d="M${P(r)}L${P(j[0])}L${P(j[1])}"/>`;
function body(m, t) {
  const J = joints(m, t);
  let band = '';
  if (m.p.some((x) => x[0] === 'band')) band = `<path class="pr thin" d="M${P(J.arm[1])}L${P(J.leg[1])}"/>`;
  return band + limb(J.s, J.arm2, 'far') + limb(J.h, J.leg2, 'far') + `<path class="near" d="M${P(J.h)}L${P(J.s)}"/>` + limb(J.h, J.leg, 'near') + `<circle class="hd" cx="${J.head[0].toFixed(1)}" cy="${J.head[1].toFixed(1)}" r="6.5"/>` + limb(J.s, J.arm, 'near');
}
function props(m, vb) {
  return m.p.map((p) => {
    if (p[0] === 'floor') return `<path class="fl" d="M${vb[0]} 93.5H${vb[0] + vb[2]}"/>`;
    if (p[0] === 'bar') return `<circle class="pr" cx="${p[1]}" cy="${p[2] - 0.5}" r="2.6"/>`;
    if (p[0] === 'bars') return `<path class="pr" d="M${p[1] - 12} ${p[2] + 3}H${p[1] + 12}M${p[1]} ${p[2] + 3}V93"/>`;
    if (p[0] === 'grip') return `<path class="pr" d="M${p[1] - 5} ${p[2] + 3.5}H${p[1] + 5}"/>`;
    if (p[0] === 'box') return `<rect class="bx" x="${p[1]}" y="${p[2] + 3.5}" width="${p[3]}" height="${Math.max(3, 90 - p[2])}" rx="2"/>`;
    if (p[0] === 'roll') return `<circle class="pr" cx="${p[1]}" cy="87" r="3"/>`;
    if (p[0] === 'wall') return `<path class="fl" d="M${p[1] - 4} ${vb[1]}V93.5"/>`;
    if (p[0] === 'water') return `<path class="pr thin" d="M${vb[0]} ${p[1]}H${vb[0] + vb[2]}"/>`;
    return '';
  }).join('');
}
function box(m) {
  if (m.vb) return m.vb;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (p, r = 5) => { x0 = Math.min(x0, p[0] - r); y0 = Math.min(y0, p[1] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); };
  for (const t of keyTimes(m)) { const J = joints(m, t); add(J.h); add(J.s); add(J.head, 8); [J.arm, J.arm2, J.leg, J.leg2].forEach((l) => { add(l[0]); add(l[1]); }); }
  m.p.forEach((p) => { if (p[0] === 'floor') add([50, 94], 0); if (p[0] === 'bar' || p[0] === 'bars') add([p[1], p[2]], 6); if (p[0] === 'box') { add([p[1], p[2]], 2); add([p[1] + p[3], 92], 2); } if (p[0] === 'wall') add([p[1] - 4, 60], 2); });
  const w = Math.max(x1 - x0, y1 - y0, 70) + 6, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return m.vb = [Math.round(cx - w / 2), Math.round(m.p.some((p) => p[0] === 'floor') ? 98 - w : cy - w / 2), Math.round(w), Math.round(w)];
}
// weiches Anfahren und Abbremsen (Beschleunigung beginnt und endet bei null – kein Ruck an den Umkehrpunkten)
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10);
/** true, wenn die Bewegung von Haltung a nach b ein Ablassen ist (größeres y = tiefer). */
export const lowers = (m) => { const b = { ...m.a, ...m.b }; let d = b.s[1] - m.a.s[1]; if (Math.abs(d) < 2 && b.ha && m.a.ha) d = b.ha[1] - m.a.ha[1]; return d >= 0; };
export function phase(m, time) {
  const d = m.dur || (m.hold ? 3 : 2.4), x = (time / d) % 1;
  if (m.art === 'sprung') { // Abdruck (beschleunigt) → Flug (Wurfparabel, Dauer aus der Höhe) → Landen und zurück in die Hocke
    const T = flyTime((m.fly || 10) * UNIT), tot = T + 0.95, u = ((time / tot) % 1) * tot; if (u < 0.35) return (u / 0.35) ** 2; if (u < 0.35 + T) return 1 + Math.max(1e-4, (u - 0.35) / T); return (1 - (u - 0.35 - T) / 0.6) ** 2 * (u - 0.35 - T < 0.6 ? 1 : 0); }
  if (m.art === 'schwung') return (1 - Math.cos(x * Math.PI * 2)) / 2; // Pendel: an den Umkehrpunkten am langsamsten, unten am schnellsten
  if (m.art === 'wurf') return x < 0.22 ? (x / 0.22) ** 2 : x < 0.62 ? 1 + Math.max(1e-4, (x - 0.22) / 0.4) : x < 0.7 ? 1 : ease(1 - (x - 0.7) / 0.3); // ausholen → loslassen → Flug des Geräts → zurück
  if (m.loop) return x; // Kreis: gleichmäßig von a über alle Zwischenhaltungen zurück nach a, ohne Umkehr
  if (m.lin) return x < 0.5 ? ease(x * 2) : ease(2 - x * 2);
  // stay: in die Endhaltung gehen, dort halten, zurück (Halten im Baukasten)
  if (m.stay) return x < 0.2 ? ease(x / 0.2) : x < 0.85 ? 1 : ease(1 - (x - 0.85) / 0.15);
  if (m.hold) return (1 - Math.cos(x * Math.PI * 2)) / 2;
  return x < 0.4 ? ease(x / 0.4) : x < 0.5 ? 1 : x < 0.9 ? ease(1 - (x - 0.5) / 0.4) : 0;
}
/** SVG-Text einer Übungsfigur. live = animiert (wird von figTick bewegt), sonst ein Standbild. */
export function figure(e, live) {
  const m = moveOf(e), vb = box(m);
  return `<svg class="figure" viewBox="${vb.join(' ')}" ${live ? `data-live="${e.id}"` : ''}>${props(m, vb)}<g class="bd">${body(m, live ? 0 : m.hold ? 0.5 : 0.75)}</g></svg>`;
}
let reg = null;
export function figInit(find) {
  reg = find;
  const loop = (ts) => {
    if (!document.hidden) document.querySelectorAll('svg.figure[data-live]').forEach((el) => { const e = reg(el.dataset.live); if (e) { const m = moveOf(e); if (el._m && el._m !== m) { const vb = box(m); el.setAttribute('viewBox', vb.join(' ')); el.innerHTML = props(m, vb) + '<g class="bd"></g>'; } el._m = m; el.querySelector('.bd').innerHTML = body(m, phase(m, ts / 1000)); } });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
export const _test = { MOVES, BY_ID, BY_PAT, joints, WORDS };
export const _draw = { body, props };
