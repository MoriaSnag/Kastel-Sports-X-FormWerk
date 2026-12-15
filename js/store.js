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
/** Fortschritt aus einem anderen Stand dazunehmen, ohne etwas zu überschreiben (z. B. Sicherungs-Code der alten Kastel-Sports-App,
 *  die als eigene Home-Bildschirm-App ihren eigenen Speicher hat). Vorher wird der aktuelle Stand unter KEY + '.vor-uebernahme' gesichert.
 *  Übernimmt: Trainingsverlauf (doppelte Einheiten bleiben weg), Pläne, Fitness-Checks, Skills, eigene/angepasste Übungen, Gewichtsverlauf,
 *  fehlende Profil- und Körperdaten. → Zahlen { log, plans, checks, skills, custom } */
export function mergeCode(txt) {
  const d = JSON.parse(txt);
  if (!d || !d.v || !Array.isArray(d.plans) || !Array.isArray(d.log)) throw new Error('kein gültiger Code');
  try { localStorage.setItem(KEY + '.vor-uebernahme', JSON.stringify(S)); } catch (e) { /* voll – trotzdem weiter */ }
  const o = Object.assign(fresh(), d); o.profile = Object.assign(fresh().profile, d.profile); migrate(o);
  const n = mergeInto(S, o); save(); return n;
}
/** Kern von mergeCode, ohne Speicher – für Tests. a = eigener Stand (wird verändert), b = dazukommender Stand. */
export function mergeInto(a, b) {
  const n = { log: 0, plans: 0, checks: 0, skills: 0, custom: 0 };
  const sig = (s) => s.id || s.date + '|' + s.name;
  const have = new Set(a.log.map(sig)), near = (s) => a.log.some((x) => Math.abs(x.date - s.date) < 60e3 && x.name === s.name);
  for (const s of b.log || []) if (s && s.date && !have.has(sig(s)) && !near(s)) { a.log.push(s); have.add(sig(s)); n.log++; }
  a.log.sort((x, y) => x.date - y.date);
  const pid = new Set(a.plans.map((p) => p.id));
  for (const p of b.plans || []) { if (!p || !p.days) continue; const q = { ...p }; if (pid.has(q.id)) { if (JSON.stringify(a.plans.find((x) => x.id === q.id).days) === JSON.stringify(q.days)) continue; q.id = q.id + 'k'; q.name = q.name + ' (Kastel)'; } a.plans.push(q); pid.add(q.id); n.plans++; if (p.id === b.active && !a.active) a.active = q.id; }
  if (!a.active && a.plans.length) a.active = a.plans[0].id;
  a.checks = a.checks || []; const cd = new Set(a.checks.map((c) => c.date));
  for (const c of b.checks || []) if (c && !cd.has(c.date)) { a.checks.push(c); n.checks++; }
  a.checks.sort((x, y) => x.date - y.date);
  for (const [k, v] of Object.entries(b.skills || {})) if (v && !a.skills[k]) { a.skills[k] = v; n.skills++; }
  const cid = new Set((a.custom || []).map((e) => e.id)); a.custom = a.custom || [];
  for (const e of b.custom || []) if (e && !cid.has(e.id)) { a.custom.push(e); n.custom++; }
  a.mods = a.mods || {}; for (const [k, v] of Object.entries(b.mods || {})) if (!a.mods[k]) a.mods[k] = v;
  a.weights = a.weights || []; const wd = new Set(a.weights.map((w) => w.d || w.date)); for (const w of b.weights || []) if (w && !wd.has(w.d || w.date)) a.weights.push(w);
  // Profil: nur Lücken füllen. Körpergewicht übernehmen, wenn hier noch der Standardwert steht.
  const P = a.profile, Q = b.profile || {};
  for (const k of ['name', 'freq', 'exp', 'set', 'days', 'goal', 'lvl', 'rz', 'fig', 'ftone', 'fstyle']) if ((P[k] == null || P[k] === '') && Q[k] != null && Q[k] !== '') P[k] = Q[k];
  if ((!P.extra || !P.extra.length) && Q.extra && Q.extra.length) P.extra = Q.extra;
  if ((P.kg === 75 || !P.kg) && Q.kg > 0) P.kg = Q.kg;
  if (!a.nut && b.nut) a.nut = b.nut;
  if (a.log.length || a.plans.length) a.onb = 1;
  return n;
}
export function reset() { S = fresh(); save(); }
