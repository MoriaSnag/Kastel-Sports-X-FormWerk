// Auswertung: Kalorien (Schätzung über MET und Grundumsatz), Belastung, Bestwerte, Trends. Kein DOM.
const MET = { laufen: 9, gehen: 4.3, radfahren: 7, schwimmen: 7, ergometer: 7, ruder_ergo: 7, crosstrainer: 5.5, stepper: 8.5, seilspringen: 11 };
const MET_P = { cardio: 7, hiit: 9, plyo: 8, animal: 6, mob: 2.5 };
export const metOf = (e) => !e ? 4.5 : MET[e.id] || MET_P[e.p] || (e.c === 'c' ? 5 : 4.5);

/** Aktivitätslevel 1–5: Faktor für den Tagesbedarf (PAL) und kurze Beschreibung. */
export const PAL = [1.2, 1.375, 1.55, 1.725, 1.9];
export const ACT = ['Kaum aktiv – meist Sitzen, kaum Sport', 'Leicht aktiv – 1–2× Sport pro Woche', 'Mittel aktiv – 3–4× Sport pro Woche', 'Sehr aktiv – 5–6× Sport oder Job auf den Beinen', 'Extrem aktiv – täglich hartes Training oder schwere Arbeit'];
const prof = (p) => typeof p === 'number' ? { kg: p } : (p || {});
/** Grundumsatz in kcal pro Tag nach Mifflin-St Jeor. Ohne Größe/Alter/Geschlecht: Näherung 24 kcal × kg. */
export function bmr(p) {
  p = prof(p); const kg = p.kg || 75;
  if (!p.cm || !p.age || !p.sex) return Math.round(24 * kg);
  return Math.round(10 * kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'f' ? -161 : 5));
}
/** Tagesbedarf in kcal: Grundumsatz × Aktivitätsfaktor. */
export const tdee = (p) => Math.round(bmr(p) * PAL[Math.max(0, Math.min(4, (prof(p).act || 2) - 1))]);
/** Zusätzlich verbrannte kcal einer Einheit (ohne Grundumsatz): (MET − 1) × Grundumsatz pro Stunde × Stunden,
 *  mit der Anstrengung (RPE) gewichtet. p = Profil {kg, cm, age, sex} oder nur kg. */
export function kcal(s, p, by) {
  const ph = bmr(p) / 24, net = (x) => Math.max(0, x - 1);
  let w = 0, m = 0, fix = 0, fixT = 0;
  for (const it of s.items) {
    const e = by[it.ex], n = it.sets.filter((x) => x.done);
    if (e && e.t && (e.p === 'cardio')) { const sec = n.reduce((a, x) => a + x.v, 0); fix += net(metOf(e)) * ph * sec / 3600; fixT += sec; }
    else { w += n.length; m += net(metOf(e)) * n.length; }
  }
  const rest = Math.max(0, s.dur - fixT), f = 0.8 + ((s.rpe || 6) - 1) / 9 * 0.45;
  return Math.round(fix * f + (w ? m / w : 0) * ph * rest / 3600 * f * (w ? 1 : 0));
}
/** Belastung nach der Session-RPE-Methode: Anstrengung × Minuten. */
export const load = (s) => Math.round((s.rpe || 6) * s.dur / 60);
/** Bewegtes Gewicht in kg (Gewicht × Wiederholungen). */
export const volume = (s) => Math.round(s.items.reduce((a, it) => a + (it.t ? 0 : it.sets.reduce((b, x) => b + (x.done ? x.v * (x.w || 0) : 0), 0)), 0));
/** Bestwert einer Übung in einer Einheit. unit: 'kg' (geschätzte Maximalkraft), 'wdh' oder 's'. */
export function metric(it, e) {
  const n = it.sets.filter((x) => x.done && x.v > 0);
  if (!n.length) return null;
  // Zählweise der Einheit (seit v2.36 je Übung umstellbar); alte Einträge ohne t: Vorgabe der Übung
  if (it.t != null ? it.t : e && e.t) return { v: Math.max(...n.map((x) => x.v)), unit: 's' };
  if (n.some((x) => x.w > 0)) return { v: Math.max(...n.map((x) => (x.w || 0) * (1 + x.v / 30))), unit: 'kg' };
  return { v: Math.max(...n.map((x) => x.v)), unit: 'wdh' };
}
/** Verlauf einer Übung über alle Einheiten: [{d, v, unit}] */
export function series(log, id, by) {
  const r = [];
  for (const s of log) for (const it of s.items) if (it.ex === id) { const m = metric(it, by[id]); if (m) r.push({ d: s.date, ...m }); }
  const u = r.length && r[r.length - 1].unit;
  return r.filter((x) => x.unit === u);
}
/** 1 besser, -1 schlechter, 0 gleich: die letzten bis zu 3 Werte gegen die davor. */
export function trend(v) {
  if (v.length < 2) return 0;
  const k = Math.min(3, Math.floor(v.length / 2)), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const a = avg(v.slice(-k)), b = avg(v.slice(-2 * k, -k));
  return a > b * 1.02 ? 1 : a < b * 0.98 ? -1 : 0;
}
export function weekStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }

// Mitarbeitende Muskeln je Bewegungsmuster (Anteil an einem Satz)
const SIDE = { push_h: { trizeps: 0.5, schulter: 0.4 }, push_v: { trizeps: 0.5, brust: 0.2 }, dip: { brust: 0.5, schulter: 0.4 }, pull_v: { bizeps: 0.5, ruecken: 0.4, unterarm: 0.3 }, pull_h: { bizeps: 0.5, lat: 0.5 }, knee: { po: 0.6 }, lunge: { po: 0.6 }, hinge: { po: 0.6, ruecken_u: 0.5 }, hang: { lat: 0.3 }, core_s: { schulter: 0.2 }, cardio: { quad: 0.5, waden: 0.4 }, hiit: { quad: 0.5, bauch: 0.4, schulter: 0.3 }, plyo: { waden: 0.5, po: 0.4 } };
/** Sätze je Muskel seit einem Zeitpunkt: { muskel: sätze } – Hauptmuskel zählt voll, Helfer anteilig. */
export function muscles(log, since, by) {
  const r = {}, add = (k, v) => { if (k === 'ganz') ['quad', 'po', 'bauch', 'schulter', 'brust', 'lat'].forEach((x) => r[x] = (r[x] || 0) + v * 0.5); else r[k] = (r[k] || 0) + v; };
  for (const s of log) if (s.date >= since) for (const it of s.items) { const e = by[it.ex], n = it.sets.filter((x) => x.done).length; if (!e || !n) continue; add(e.m, n); for (const [k, f] of Object.entries(SIDE[e.p] || (String(e.p).startsWith('skill') ? { bauch: 0.4, schulter: 0.4 } : {}))) if (k !== e.m) add(k, n * f); }
  for (const k in r) r[k] = Math.round(r[k] * 10) / 10;
  return r;
}
/** Wochen in Folge mit mindestens einer Einheit (die laufende zählt, wenn schon trainiert). */
/** Stand einer Herausforderung { k: w|m|k|s|x, a: Beginn, e: Ende, x: Übung } – Einheiten, Minuten, kcal, Sätze oder Wdh/Sekunden einer Übung im Zeitraum. */
export function chalVal(log, ch, by) {
  const L = log.filter((s) => s.date >= ch.a && s.date < ch.e);
  if (ch.k === 'x') return Math.round(L.reduce((a, s) => a + s.items.reduce((b, it) => b + (it.ex === ch.x && (!by || !by[ch.x] || it.t == null || !it.t === !by[ch.x].t) ? it.sets.reduce((c, x) => c + (x.done ? x.v : 0), 0) : 0), 0), 0));
  return ch.k === 'w' ? L.length : ch.k === 'm' ? Math.round(L.reduce((a, s) => a + s.dur, 0) / 60) : ch.k === 'k' ? L.reduce((a, s) => a + (s.kcal || 0), 0) : L.reduce((a, s) => a + s.items.reduce((b, it) => b + (it.warm ? 0 : it.sets.filter((x) => x.done).length), 0), 0);
}
/** Vergleichs-Karte für Trainingspartner: letzte 4 Wochen + Bestwerte je Übung ({ id: [Wert, Einheit] }). */
export function card(log, now, by) {
  const L = log.filter((s) => s.date > now - 28 * 864e5), b = {};
  for (const id of new Set(log.flatMap((s) => s.items.filter((i) => !i.warm).map((i) => i.ex)))) { if (!by[id] || by[id].own) continue; const se = series(log, id, by); if (se.length) b[id] = [Math.round(Math.max(...se.map((x) => x.v)) * 10) / 10, se[0].unit]; }
  return { w: L.length, m: Math.round(L.reduce((a, s) => a + s.dur, 0) / 60), k: L.reduce((a, s) => a + (s.kcal || 0), 0), s: streak(log, now), t: log.length, b };
}
export function streak(log, now) {
  const W = 7 * 864e5, has = (w) => log.some((s) => s.date >= w - 36e5 && s.date < w + W - 36e5); let w = weekStart(now), n = 0;
  if (!has(w)) w -= W;
  while (has(w)) { n++; w -= W; }
  return n;
}

/** Abzeichen: [{ id, i (Symbol), n (Name), d (Bedingung), got }] */
export function badges(log, ch = {}) {
  const n = log.length, W = 7 * 864e5, sum = (f) => log.reduce((a, s) => a + f(s), 0), weeks = [...new Set(log.map((s) => weekStart(s.date)))].sort((a, b) => a - b);
  let best = weeks.length ? 1 : 0, run = 1; for (let i = 1; i < weeks.length; i++) { run = Math.abs(weeks[i] - weeks[i - 1] - W) < 2 * 36e5 ? run + 1 : 1; best = Math.max(best, run); }
  const kc = sum((s) => s.kcal || 0), vol = sum(volume), B = (id, i, nm, d, got) => ({ id, i, n: nm, d, got: !!got });
  return [
    B('n1', '🌱', 'Erster Schritt', 'Erste Einheit gespeichert', n >= 1), B('n5', '🖐', 'Dranbleiber', '5 Einheiten', n >= 5), B('n10', '🔟', 'Zweistellig', '10 Einheiten', n >= 10), B('n25', '💪', 'Gewohnheit', '25 Einheiten', n >= 25), B('n50', '🏅', 'Fünfzig', '50 Einheiten', n >= 50), B('n100', '🏆', 'Hundert', '100 Einheiten', n >= 100),
    B('w3', '🔥', 'Serie', '3 Wochen in Folge', best >= 3), B('w8', '☄️', 'Zwei Monate', '8 Wochen in Folge', best >= 8), B('w26', '🌋', 'Halbes Jahr', '26 Wochen in Folge', best >= 26),
    B('k5', '⚡', 'Energie', '5.000 kcal verbrannt', kc >= 5000), B('k25', '🌞', 'Kraftwerk', '25.000 kcal verbrannt', kc >= 25000),
    B('v10', '🏗', 'Zehn Tonnen', '10 Tonnen bewegt', vol >= 10000), B('v100', '🚂', 'Lokomotive', '100 Tonnen bewegt', vol >= 100000),
    B('c1', '🎯', 'Herausgefordert', 'Erste Herausforderung geschafft', ch.d >= 1), B('c5', '🎖', 'Zielstrebig', '5 Herausforderungen geschafft', ch.d >= 5), B('cw', '👑', 'Sieger', 'Eine Herausforderung gegen Partner gewonnen', ch.w >= 1), B('cw5', '🦁', 'Seriensieger', '5 Herausforderungen gewonnen', ch.w >= 5),
    B('long', '⏱', 'Ausdauernd', 'Eine Einheit über 60 Minuten', log.some((s) => s.dur >= 3600)), B('early', '🌅', 'Frühaufsteher', 'Training vor 7 Uhr', log.some((s) => new Date(s.date).getHours() < 7)), B('hard', '🥵', 'Alles gegeben', 'Anstrengung 10 von 10', log.some((s) => s.rpe >= 10)),
  ];
}
