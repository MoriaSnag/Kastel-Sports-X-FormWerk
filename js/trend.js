// Fortschritt (v2.21): Auswertungen für die neue Fortschrittsseite – ohne DOM, damit sie sich testen lassen.
// Vier Fragen: Bleibe ich dran? Werde ich stärker? Wie verändert sich mein Körper? Ernähre ich mich wie geplant?
import { series, weekStart } from './stats.js';
import { sum, dayKey } from './food.js';
import { dayMicro, FIBER } from './micro.js';

const DAY = 864e5, W = 7 * DAY;
const inWeek = (s, w) => s.date >= w - 36e5 && s.date < w + W - 36e5; // ±1 h wegen Sommerzeit

/** Dranbleiben: Tage dieser Woche (Mo–So, true = trainiert), Anzahl, Ziel, Serie in Wochen, Einheiten der letzten 8 Wochen. */
export function habit(log, now, goal) {
  const w0 = weekStart(now), days = [...Array(7)].map((_, i) => { const a = new Date(w0); a.setDate(a.getDate() + i); return a.getTime(); });
  const on = days.map((t) => log.some((s) => dayKey(s.date) === dayKey(t)));
  const today = (new Date(now).getDay() + 6) % 7, done = log.filter((s) => inWeek(s, w0)).length;
  const weeks = [...Array(8)].map((_, i) => w0 - (7 - i) * W), per = weeks.map((w) => log.filter((s) => inWeek(s, w)).length);
  let streak = 0, w = w0; const has = (x) => log.some((s) => inWeek(s, x)); if (!has(w)) w -= W; while (has(w)) { streak++; w -= W; }
  // Wochen mit erreichtem Ziel unter den letzten 8 abgeschlossenen
  const hit = goal ? per.slice(0, 7).filter((n) => n >= goal).length : 0;
  return { days, on, today, done, goal, streak, weeks, per, hit };
}

/** Werde ich stärker? Die Übungen, die man am häufigsten macht (Aufwärmen nicht), mit Verlauf und Veränderung.
 *  Vergleich: letzter Wert gegen den letzten Wert vor mindestens 4 Wochen; gibt es den nicht, gegen den ersten Wert. */
export function lifts(log, by, now, n = 4) {
  const cnt = {}, recent = now - 56 * DAY;
  for (const s of log) for (const it of s.items) if (!it.warm && it.sets.some((x) => x.done)) cnt[it.ex] = (cnt[it.ex] || 0) + (s.date >= recent ? 3 : 1);
  return Object.keys(cnt).map((id) => ({ id, se: series(log, id, by), c: cnt[id] })).filter((r) => r.se.length >= 1).sort((a, b) => b.c - a.c).slice(0, n).map((r) => {
    const se = r.se, last = se[se.length - 1], old = se.filter((x) => x.d <= now - 28 * DAY).pop(), base = old || (se.length > 1 ? se[0] : null);
    const pct = base && base.v > 0 ? Math.round((last.v / base.v - 1) * 100) : null;
    return { id: r.id, se: se.slice(-12), last, best: Math.max(...se.map((x) => x.v)), pct, since: old ? 4 : base ? Math.max(1, Math.round((last.d - base.d) / W)) : 0, four: !!old };
  });
}

/** Bestleistungen: jedes Mal, wenn eine Übung einen neuen Höchstwert bekommt (nicht der allererste Wert). Neueste zuerst. */
export function records(log, by, n = 5) {
  const out = [];
  for (const id of new Set(log.flatMap((s) => s.items.filter((i) => !i.warm).map((i) => i.ex)))) {
    let mx = null; for (const x of series(log, id, by)) { if (mx !== null && x.v > mx) out.push({ id, ...x, prev: mx }); if (mx === null || x.v > mx) mx = x.v; }
  }
  return out.sort((a, b) => b.d - a.d).slice(0, n);
}

/** Skill-Pfade: wie weit man ist. skills = S.skills ({ id: 1 }), paths = SKILLS aus plans.js. Nur Pfade mit mindestens einer Stufe. */
export const skillPaths = (skills, paths) => Object.entries(paths).map(([k, p]) => {
  const n = p.chain.filter((id) => skills[id]).length, top = [...p.chain].reverse().find((id) => skills[id]), next = p.chain.find((id) => !skills[id]);
  return { k, n: p.n, done: n, all: p.chain.length, top, next };
}).filter((x) => x.done).sort((a, b) => b.done / b.all - a.done / a.all);

/** Körpergewicht: aktueller Wert und Veränderung seit 4 Wochen (bzw. seit Beginn). ws = S.weights [{ d, kg }] */
export function weightTrend(ws, now) {
  ws = (ws || []).slice().sort((a, b) => a.d - b.d); if (!ws.length) return null;
  const last = ws[ws.length - 1], old = ws.filter((w) => w.d <= now - 28 * DAY).pop(), base = old || ws[0];
  return { kg: last.kg, d: last.d, delta: ws.length > 1 ? Math.round((last.kg - base.kg) * 10) / 10 : null, four: !!old, n: ws.length };
}

/** Körpermaße: S.body = [{ d, v: { taille, huefte, brust, arm, bein } }] → je Maß letzter Wert und Veränderung zum ersten. */
export const MEASURES = [['taille', 'Taille'], ['huefte', 'Hüfte'], ['brust', 'Brust'], ['arm', 'Oberarm'], ['bein', 'Oberschenkel']];
export function measureTrend(list) {
  const L = (list || []).slice().sort((a, b) => a.d - b.d), out = [];
  for (const [k, n] of MEASURES) { const v = L.filter((x) => x.v && x.v[k] > 0); if (!v.length) continue; const a = v[0], b = v[v.length - 1]; out.push({ k, n, v: b.v[k], d: b.d, delta: v.length > 1 ? Math.round((b.v[k] - a.v[k]) * 10) / 10 : null, since: a.d }); }
  return out;
}

/** Ernährung als Trend über die letzten 7 Tage (heute zählt mit).
 *  d = { food, health, need ({ kcal, p } oder null), wgoal (ml), sex }.
 *  Treffer: kcal ±10 % vom Ziel, Eiweiß ab 90 %, Ballaststoffe ab 90 % von 30 g, Wasser ab dem Tagesziel.
 *  Tage ohne Essens-Eintrag zählen bei Essen nicht (null), beim Wasser nur Tage mit Eintrag. */
export function nutWeek(d, now, keys) {
  keys = keys || [...Array(7)].map((_, i) => dayKey(now - (6 - i) * DAY)); const need = d.need;
  const days = keys.map((k) => { const e = (d.food || {})[k] || [], s = sum(e), h = (d.health || {})[k] || {}; return { k, n: e.length, s, mi: e.length ? dayMicro(e, d.sex) : null, w: h.w || 0 }; });
  const ate = days.filter((x) => x.n), avg = (f) => ate.length ? Math.round(ate.reduce((a, x) => a + f(x), 0) / ate.length) : 0;
  const goal = (key, name, test, unit) => { const dots = days.map((x) => key === 'w' ? (x.w ? test(x) : null) : x.n ? test(x) : null); return { key, name, unit, dots, hit: dots.filter((x) => x === true).length, n: dots.filter((x) => x !== null).length }; };
  const goals = [];
  if (need) goals.push(goal('k', 'Kalorien im Ziel', (x) => Math.abs(x.s.k / need.kcal - 1) <= 0.1), goal('p', 'Eiweißziel', (x) => x.s.p >= need.p * 0.9));
  goals.push(goal('fb', 'Ballaststoffe', (x) => x.mi.fb >= FIBER * 0.9));
  if (d.wgoal) goals.push(goal('w', 'Wasser', (x) => x.w >= d.wgoal));
  return { keys, days, logged: ate.length, kAvg: avg((x) => x.s.k), pAvg: avg((x) => x.s.p), fbAvg: avg((x) => x.mi.fb), goals, need };
}

/** Mikronährstoffe, die über die letzten 14 Tage meist knapp waren: an mindestens 60 % der eingetragenen Tage unter 70 % des Bedarfs.
 *  Braucht mindestens 3 Tage mit Einträgen. → [{ k, n, pc (Schnitt 0–1), low (Tage), of (Tage) }] */
export function lowMicros(food, sex, now) {
  const keys = [...Array(14)].map((_, i) => dayKey(now - (13 - i) * DAY)), ds = keys.map((k) => (food || {})[k] || []).filter((e) => e.length).map((e) => dayMicro(e, sex)).filter((m) => m.known >= 0.5);
  if (ds.length < 3) return { ok: false, n: ds.length, list: [] };
  const list = ds[0].micros.map((m, i) => { const pcs = ds.map((x) => x.micros[i].pc), low = pcs.filter((p) => p < 0.7).length; return { k: m.k, n: m.n, pc: pcs.reduce((a, b) => a + b, 0) / pcs.length, low, of: ds.length }; });
  return { ok: true, n: ds.length, list: list.filter((m) => m.low / m.of >= 0.6).sort((a, b) => a.pc - b.pc) };
}

/** Gewicht neben Kalorienbilanz, je Woche (Mo–So), die letzten 4 Wochen inklusive der laufenden.
 *  bal = Ø gegessen − Ziel an Tagen mit Einträgen (null ohne Ziel oder Einträge); dkg = Gewichtsänderung in der Woche (letzter Wert gegen den letzten davor). */
export function balance(d, now, n = 4) {
  const w0 = weekStart(now), ws = (d.weights || []).slice().sort((a, b) => a.d - b.d);
  return [...Array(n)].map((_, i) => {
    const a = w0 - (n - 1 - i) * W, keys = [...Array(7)].map((_, j) => { const x = new Date(a); x.setDate(x.getDate() + j); return dayKey(x.getTime() + 12 * 36e5); }), b = a + W;
    const eat = keys.map((k) => sum((d.food || {})[k])).filter((s) => s.k > 0), kAvg = eat.length ? eat.reduce((s, x) => s + x.k, 0) / eat.length : 0;
    const before = ws.filter((x) => x.d < a).pop(), inW = ws.filter((x) => x.d >= a && x.d < b), last = inW[inW.length - 1], first = before || (inW.length > 1 ? inW[0] : null);
    return { a, days: eat.length, kAvg: Math.round(kAvg), bal: d.need && eat.length ? Math.round(kAvg - d.need.kcal) : null, kg: last ? last.kg : null, dkg: last && first ? Math.round((last.kg - first.kg) * 10) / 10 : null };
  });
}

/** Ein Satz in Klartext für ganz oben. parts = schon berechnete Bausteine. */
export function summary(o) {
  const out = [], h = o.habit;
  out.push(h.goal ? `Diese Woche ${h.done} von ${h.goal} Trainings` : h.done ? `Diese Woche ${h.done} ${h.done === 1 ? 'Training' : 'Trainings'}` : 'Diese Woche noch kein Training');
  if (h.streak >= 2) out[0] += ` · ${h.streak} Wochen in Folge dabei`;
  const l = (o.lifts || []).filter((x) => x.pct !== null && x.pct !== 0).sort((a, b) => b.pct - a.pct)[0];
  if (l && l.pct > 0) out.push(`${o.name(l.id)} ${l.pct > 0 ? '+' : ''}${l.pct} % ${l.four ? 'seit 4 Wochen' : 'seit Beginn'}`);
  const p = o.nut && o.nut.goals.find((g) => g.key === 'p');
  if (p && p.n) out.push(`Eiweißziel an ${p.hit} von ${p.n} Tagen`);
  else if (o.nut && o.nut.logged) out.push(`Essen an ${o.nut.logged} von 7 Tagen eingetragen`);
  const w = o.weight; if (w && w.delta !== null && w.delta !== 0) out.push(`Gewicht ${w.delta > 0 ? '+' : '−'}${String(Math.abs(w.delta)).replace('.', ',')} kg ${w.four ? 'in 4 Wochen' : 'seit Beginn'}`);
  return out;
}

/** Wochen-Dashboard: diese Woche (Montag bis heute) in Prozent je Ziel.
 *  Training = Einheiten / Wochenziel; Ernährung = Tage im Ziel / vergangene Tage dieser Woche (heute zählt mit).
 *  → { days, rings: [{ k, n, pc, txt }], total (Schnitt aller Ringe) } */
export function weekDash(d, now) {
  const w0 = weekStart(now), days = (new Date(now).getDay() + 6) % 7 + 1, keys = [...Array(days)].map((_, i) => { const a = new Date(w0); a.setDate(a.getDate() + i); return dayKey(a.getTime() + 12 * 36e5); });
  const done = (d.log || []).filter((s) => s.date >= w0 - 36e5 && s.date <= now).length, rings = [];
  rings.push({ k: 'tr', n: 'Training', pc: d.goal ? Math.min(1, done / d.goal) : done ? 1 : 0, txt: d.goal ? `${done}/${d.goal}` : String(done) });
  const nw = nutWeek(d, now, keys), N = { k: 'Kalorien', p: 'Eiweiß', fb: 'Ballaststoffe', w: 'Wasser' };
  for (const g of nw.goals) rings.push({ k: g.key, n: N[g.key], pc: g.hit / days, txt: `${g.hit}/${days}` });
  return { days, rings, total: rings.reduce((a, r) => a + r.pc, 0) / rings.length, logged: nw.logged };
}
