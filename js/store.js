// Spielstand der App: alles in localStorage unter einem Schlüssel.
const KEY = 'formwerk.save';
const BAK = 'formwerk.save.vor3';
const fresh = () => ({ v: 1, profile: { kg: 75, sound: 1, freq: null, exp: null, set: '', extra: [] }, plans: [], active: null, custom: [], mods: {}, log: [], weights: [], skills: {}, checks: [], cur: null, wiz: null, onb: null });

export let S = fresh();
/** Ältere Stände beider Apps (Formwerk ≤ 2.8, Kastel Sports ≤ 0.22) auf den vereinten Stand bringen.
 *  Beide liefen auf moriasnag.github.io mit demselben Schlüssel – ein Stand kann also aus jeder der beiden stammen. */
export function migrate(d) {
  const P = d.profile;
  // Kastel v0.21: Ort + Zusatzgeräte. „Ohne Geräte“ wird Zuhause; das alte „Zuhause“ hatte Stange, Kurzhanteln und Bänder.
  if (!Array.isArray(P.extra)) { P.extra = P.set === 'heim' ? ['bar', 'kh', 'band'] : []; if (P.set === 'nix') P.set = 'heim'; }
  if (P.set === 'nix') P.set = 'heim';
  if (d.wiz && d.wiz.set === 'nix') d.wiz.set = 'heim';
  // Kastel: Körperdaten lagen im Profil (age/cm/act als Stufe 0–4); hier rechnet alles mit S.nut (act = Faktor). Einmalig übernehmen.
  if ((P.cm > 0 || P.age > 0) && !(d.nut && d.nut.from)) {
    const n = d.nut || (d.nut = { goal: '', sex: P.sex === 'f' ? 'f' : 'm', age: 28, cm: 178, act: 1.45, seed: 0 });
    if (P.sex === 'm' || P.sex === 'f') n.sex = P.sex;
    if (P.age > 0) n.age = +P.age;
    if (P.cm > 0) n.cm = +P.cm;
    if (P.act != null && P.act !== '' && +P.act >= 0 && +P.act <= 4) n.act = [1.3, 1.45, 1.6, 1.75, 1.9][+P.act];
    n.from = 'kastel';
  }
  // Kastel 0.19: Hautton als Index in SKINS (sehr hell … sehr dunkel), Stil look = studio/sport → Figur-Einstellungen
  if (P.skin != null && !P.ftone) P.ftone = ['sehrhell', 'hell', 'mittel', 'gebraeunt', 'dunkel', 'tief'][+P.skin] || 'mittel';
  if (P.look === 'sport' && !P.fstyle) P.fstyle = 'sport';
  if ((P.sex === 'm' || P.sex === 'f') && !P.fig) P.fig = P.sex;
}
export function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v) { if (!localStorage.getItem(BAK)) localStorage.setItem(BAK, JSON.stringify(d)); S = Object.assign(fresh(), d); S.profile = Object.assign(fresh().profile, d.profile); migrate(S); } } catch (e) { /* leer starten */ }
  return S;
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
export function exportCode() { return JSON.stringify(S); }
export function importCode(txt) {
  const d = JSON.parse(txt);
  if (!d || !d.v || !Array.isArray(d.plans) || !Array.isArray(d.log)) throw new Error('kein gültiger Code');
  S = Object.assign(fresh(), d); S.profile = Object.assign(fresh().profile, d.profile); migrate(S); save();
}
export function reset() { S = fresh(); save(); }
