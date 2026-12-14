// Spielstand der App: alles in localStorage unter einem Schlüssel.
const KEY = 'formwerk.save';
const fresh = () => ({ v: 1, profile: { kg: 75, cm: 0, age: 0, sex: '', act: 2, sound: 1, name: '', freq: null, exp: null, set: '', days: 3, goal: '' }, plans: [], active: null, custom: [], mods: {}, log: [], skills: {}, checks: [], cur: null, wiz: null, onb: null });

export let S = fresh();
/** Ältere Stände: wer schon Pläne, Verlauf oder Körperdaten hat, bekommt kein Onboarding mehr (onb = 1), nur den Hinweis auf den Fitness-Check. */
function migrate(d) {
  if (d.onb == null && (d.plans.length || d.log.length || d.profile.cm)) d.onb = 1;
  // v0.21: Ort + Zusatzgeräte. „Ohne Geräte“ wird Zuhause; das alte „Zuhause“ hatte Stange, Kurzhanteln und Bänder.
  const P = d.profile; if (!Array.isArray(P.extra)) { P.extra = P.set === 'heim' ? ['bar', 'kh', 'band'] : []; if (P.set === 'nix') P.set = 'heim'; }
}
export function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v) { S = Object.assign(fresh(), d); S.profile = Object.assign(fresh().profile, d.profile); migrate(S); } } catch (e) { /* leer starten */ }
  return S;
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
export function exportCode() { return JSON.stringify(S); }
export function importCode(txt) {
  const d = JSON.parse(txt);
  if (!d || !d.v || !Array.isArray(d.plans) || !Array.isArray(d.log)) throw new Error('kein Formwerk-Code');
  S = Object.assign(fresh(), d); S.profile = Object.assign(fresh().profile, d.profile); migrate(S); save();
}
export function reset() { S = fresh(); save(); }
