// Spielstand der App: alles in localStorage unter einem Schlüssel.
const KEY = 'formwerk.save';
const fresh = () => ({ v: 1, profile: { kg: 75, sound: 1, freq: null, exp: null, set: '', extra: [] }, plans: [], active: null, custom: [], mods: {}, log: [], weights: [], skills: {}, checks: [], cur: null, wiz: null, onb: null });

export let S = fresh();
export function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v) { S = Object.assign(fresh(), d); S.profile = Object.assign(fresh().profile, d.profile); } } catch (e) { /* leer starten */ }
  return S;
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
export function exportCode() { return JSON.stringify(S); }
export function importCode(txt) {
  const d = JSON.parse(txt);
  if (!d || !d.v || !Array.isArray(d.plans) || !Array.isArray(d.log)) throw new Error('kein gültiger Code');
  S = Object.assign(fresh(), d); S.profile = Object.assign(fresh().profile, d.profile); save();
}
export function reset() { S = fresh(); save(); }
