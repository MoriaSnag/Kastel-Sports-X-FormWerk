// Muskelmodell ohne DOM: Wie stark arbeitet welcher Muskel in einer Haltung?
// Eingabe ist das Skelett aus js/koerper.js ([quer, hoch, längs] in Metern, Glied 0 = links), Ausgabe die Aktivierung
// je Muskel-Schlüssel aus MUSF (js/plans.js). Läuft im Web Worker (js/muskel-worker.js) und in den Tests unter Node.
//
// Rechenweg (statisch, eine Haltung = ein Standbild):
//   1. Kräfte von außen: Gewichtskraft jedes Körperteils (Massen nach Winter 2009, siehe koerper.js), Zusatzgewicht in den
//      Händen bzw. auf den Schultern, Auflagekräfte an den Kontaktstellen (nur senkrecht, so verteilt, dass Kräfte und
//      Kippmomente aufgehen – kleinste Quadratsumme).
//   2. Gelenkmomente: für jedes Gelenk das Moment aller Kräfte am körperfernen Teil.
//   3. Statische Optimierung: die Muskeln eines Arms/Beins/des Rumpfs teilen sich die Momente so, dass die Summe der
//      quadrierten Aktivierungen am kleinsten ist (Crowninshield & Brand 1981), Aktivierung ≥ 0. Über 1 heißt: mehr,
//      als der Muskel in dieser Länge kann.
//   4. Muskelkraft = Aktivierung · Fmax · Kraft-Längen-Kurve + passive Spannung (Thelen 2003: Gauß-Kurve mit γ = 0,45,
//      passive Kurve mit kPE = 5 und ε0 = 0,6). Die Faserlänge folgt aus Hebelarm · Gelenkwinkel (Sehnen-Auszugs-Prinzip,
//      An et al. 1984) – die Sehne gilt als starr.
//
// Abweichung vom Auftrag, bewusst: Die Muskeln haben KEINE Ursprungs-/Ansatz-/Via-Punkte, sondern Hebelarme je Gelenk.
// Grund: Das Skelett kennt nur Gelenkpunkte; gerade Linien ohne Umlenkflächen liefern an Hüfte und Schulter falsche
// Vorzeichen (der große Gesäßmuskel würde in tiefer Beuge beugen statt strecken). Hebelarme sind die Größe, die man
// aus den Punkten ohnehin ableiten würde.
//
// Zahlen (gerundet, aus dem Gedächtnis nach diesen Quellen – nicht am Menschen nachgemessen):
//   Bein  – Fmax und optimale Faserlänge: Arnold et al. 2010, Ann Biomed Eng 38 (nach Ward et al. 2009); Hüftbeuger angehoben
//           auf die Größenordnung von Rajagopal et al. 2016 (die Leichenwerte sind dort bekannt zu schwach).
//           Hebelarme: Németh & Ohlsén 1985 (Hüfte), Spoor & van Leeuwen 1992 (Knie), Rugg et al. 1990 (Sprunggelenk).
//   Arm   – Fmax, Faserlänge, Hebelarme: Holzbaur, Murray & Delp 2005, Ann Biomed Eng 33; Kuechle et al. 1997 (Schulter).
//   Rumpf – Christophy et al. 2012, Biomech Model Mechanobiol 11; McGill 1991 (Hebelarme der Bauch- und Rückenmuskeln).
// Bewusst weggelassen: Nervensignal und Anspannzeit, dehnbare Sehnen, Ermüdung, Vorwärts-Dynamik, Trägheitskräfte
// (schnelle Bewegungen zählen wie langsame), waagerechte Kräfte von Wand, Band und Kabelzug (Reibung nur zwischen den Füßen in Schrittstellung), Gelenk-Drehung
// der Hüfte um die Längsachse.
import { MASS, contacts } from './koerper.js';

const G = 9.81;
/** Leichen-Messwerte liegen unter dem, was trainierte Menschen schaffen – besonders am Oberkörper. Annahme, kein Messwert. */
export const KRAFT = { bein: 1.25, arm: 1.6, rumpf: 1.3 };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a, fb) => { const l = len(a); return l > 1e-6 ? mul(a, 1 / l) : fb; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cl = (v, a, b) => Math.max(a, Math.min(b, v));
/** Anteil der Längenänderung, der in den Fasern ankommt – der Rest steckt in Sehne, Sehnenplatte und Fiederung.
 *  Ohne diesen Abschlag wären die Fasern in tiefer Beuge 50 % zu lang und würden allein durch ihre Dehnung das Gelenk strecken. Annahme. */
export const FASER = 0.6;
const orth = (a, n) => sub(a, mul(n, dot(a, n)));

/** Aktive Kraft-Längen-Kurve und passive Spannung (Anteil von Fmax) bei normierter Faserlänge l (1 = optimal). */
export const fl = (l) => Math.max(0.15, Math.exp(-((l - 1) ** 2) / 0.45));
export const fp = (l) => (l <= 1 ? 0 : Math.min(0.5, (Math.exp(5 * (l - 1) / 0.6) - 1) / (Math.exp(5) - 1)));

/** Bein: [Name, Schlüssel, Fmax N, optimale Faserlänge m, Länge im Stand (normiert),
 *  { h: [Hüft-Beugearm bei 0°, Änderung je rad], ab: Abspreiz-Arm, k: Knie-Streckarm, a: Fuß-Streckarm } in m]. Minus = Gegenrichtung. */
export const BEIN = [
  ['Darmbeinmuskel', 'hueftb', 1000, 0.107, 1.0, { h: [0.035, 0.005] }], ['Lendenmuskel', 'hueftb', 1100, 0.117, 1.0, { h: [0.03, 0.005] }],
  ['Schneidermuskel', 'hueftb', 114, 0.403, 1.0, { h: [0.04, 0], ab: 0.02, k: -0.02 }],
  ['Gerader Oberschenkelmuskel', 'quad', 849, 0.076, 0.9, { h: [0.04, 0], ab: 0.01, k: 0.042 }],
  ['Äußerer Schenkelmuskel', 'quad', 2255, 0.099, 0.7, { k: 0.042 }], ['Innerer Schenkelmuskel', 'quad', 1444, 0.097, 0.7, { k: 0.042 }], ['Mittlerer Schenkelmuskel', 'quad', 1024, 0.099, 0.7, { k: 0.042 }],
  ['Großer Gesäßmuskel oben', 'po', 573, 0.147, 0.85, { h: [-0.05, 0.01], ab: 0.025 }], ['Großer Gesäßmuskel Mitte', 'po', 819, 0.157, 0.85, { h: [-0.06, 0.012] }], ['Großer Gesäßmuskel unten', 'po', 552, 0.167, 0.85, { h: [-0.065, 0.012], ab: -0.03 }],
  ['Mittlerer Gesäßmuskel vorn', 'po_s', 881, 0.073, 0.95, { h: [0.015, 0], ab: 0.05 }], ['Mittlerer Gesäßmuskel Mitte', 'po_s', 617, 0.073, 0.95, { ab: 0.055 }], ['Mittlerer Gesäßmuskel hinten', 'po_s', 653, 0.073, 0.95, { h: [-0.02, 0], ab: 0.045 }],
  ['Kleiner Gesäßmuskel', 'po_s', 585, 0.06, 0.95, { h: [0.01, 0], ab: 0.045 }], ['Schenkelbindenspanner', 'po_s', 155, 0.095, 1.0, { h: [0.03, 0], ab: 0.04 }],
  ['Langer Adduktor', 'adduktoren', 400, 0.108, 1.0, { h: [0.03, -0.035], ab: -0.06 }], ['Kurzer Adduktor', 'adduktoren', 304, 0.103, 1.0, { h: [0.02, -0.025], ab: -0.055 }],
  ['Großer Adduktor vorn', 'adduktoren', 648, 0.131, 1.0, { h: [0, -0.02], ab: -0.06 }], ['Großer Adduktor hinten', 'adduktoren', 381, 0.156, 0.95, { h: [-0.03, -0.015], ab: -0.03 }],
  ['Schlanker Muskel', 'adduktoren', 137, 0.228, 1.0, { h: [0.01, -0.01], ab: -0.06, k: -0.02 }], ['Kammmuskel', 'adduktoren', 177, 0.133, 1.0, { h: [0.03, -0.01], ab: -0.04 }],
  ['Halbmembranöser Muskel', 'beinb', 1162, 0.069, 0.85, { h: [-0.055, 0], ab: -0.01, k: -0.035 }], ['Halbsehnenmuskel', 'beinb', 302, 0.193, 0.9, { h: [-0.06, 0], ab: -0.01, k: -0.04 }],
  ['Bizeps des Beins, langer Kopf', 'beinb', 705, 0.098, 0.85, { h: [-0.06, 0], k: -0.035 }], ['Bizeps des Beins, kurzer Kopf', 'beinb', 316, 0.11, 1.0, { k: -0.03 }],
  ['Zwillingswadenmuskel innen', 'waden', 1308, 0.051, 0.85, { k: -0.02, a: 0.05 }], ['Zwillingswadenmuskel außen', 'waden', 606, 0.059, 0.85, { k: -0.02, a: 0.05 }], ['Schollenmuskel', 'waden', 3586, 0.044, 0.8, { a: 0.047 }],
  ['Vorderer Schienbeinmuskel', 'schienbein', 674, 0.068, 1.0, { a: -0.04 }], ['Langer Zehenstrecker', 'schienbein', 345, 0.069, 1.0, { a: -0.035 }], ['Langer Großzehenstrecker', 'schienbein', 165, 0.075, 1.0, { a: -0.035 }],
];
/** Arm: [Name, Schlüssel, Fmax, Faserlänge, Länge bei hängendem Arm, { g: Zugrichtung am Oberarm [zur Mitte, hoch, vor],
 *  r: Hebelarm an der Schulter, rot: Innendreh-Arm, e: Ellbogen-Beugearm }]. */
export const ARM = [
  ['Großer Brustmuskel, Brustbein', 'brust', 905, 0.138, 1.05, { g: [0.85, -0.25, 0.45], r: 0.05, rot: 0.01 }], ['Großer Brustmuskel, Schlüsselbein', 'brust_o', 364, 0.144, 1.05, { g: [0.7, 0.35, 0.6], r: 0.045, rot: 0.008 }],
  ['Deltamuskel vorn', 'schulter_v', 1142, 0.098, 1.0, { g: [0.2, 0.75, 0.6], r: 0.04, rot: 0.005 }], ['Deltamuskel seitlich', 'schulter_s', 1142, 0.108, 1.0, { g: [-0.45, 0.9, 0], r: 0.035 }],
  ['Deltamuskel hinten', 'schulter_h', 260, 0.137, 0.95, { g: [-0.3, 0.3, -0.9], r: 0.035, rot: -0.005 }],
  ['Obergrätenmuskel', 'rotatoren', 487, 0.068, 1.0, { g: [-0.6, 0.8, 0], r: 0.02 }], ['Untergrätenmuskel', 'rotatoren', 1210, 0.076, 1.0, { g: [-0.2, 0, -0.98], r: 0.01, rot: -0.022 }],
  ['Kleiner Rundmuskel', 'rotatoren', 354, 0.074, 1.0, { g: [0.1, -0.3, -0.9], r: 0.01, rot: -0.02 }], ['Unterschulterblattmuskel', 'rotatoren', 1377, 0.087, 1.0, { g: [0.6, 0, 0.3], r: 0.008, rot: 0.022 }],
  ['Breiter Rückenmuskel oben', 'lat', 389, 0.254, 0.9, { g: [0.4, -0.7, -0.6], r: 0.05, rot: 0.01 }], ['Breiter Rückenmuskel unten', 'lat', 671, 0.279, 0.9, { g: [0.25, -0.9, -0.35], r: 0.055, rot: 0.01 }],
  ['Großer Rundmuskel', 'lat', 425, 0.162, 0.9, { g: [0.3, -0.75, -0.6], r: 0.04, rot: 0.01 }],
  ['Trizeps, langer Kopf', 'trizeps', 799, 0.134, 0.9, { g: [0.2, -0.6, -0.75], r: 0.025, e: -0.022 }], ['Trizeps, äußerer Kopf', 'trizeps', 624, 0.114, 0.8, { e: -0.022 }], ['Trizeps, innerer Kopf', 'trizeps', 624, 0.114, 0.8, { e: -0.022 }],
  ['Bizeps, langer Kopf', 'bizeps', 624, 0.116, 1.1, { g: [0, 0.7, 0.7], r: 0.02, e: 0.04 }], ['Bizeps, kurzer Kopf', 'bizeps', 436, 0.132, 1.1, { g: [0.2, 0.7, 0.7], r: 0.02, e: 0.04 }],
  ['Armbeuger', 'bizeps', 987, 0.086, 1.1, { e: 0.025 }], ['Oberarmspeichenmuskel', 'unterarm', 262, 0.173, 1.1, { e: 0.05 }],
];
/** Rumpf, je Seite: [Name, Schlüssel, Fmax, { x: Beugearm (minus = streckt), s: Arm für Seitneigung, d: Arm für Drehung zur eigenen Seite }]. */
export const RUMPF = [
  ['Rückenstrecker', 'ruecken_u', 2500, { x: -0.055, s: 0.035 }], ['Vielgespaltener Muskel', 'ruecken_u', 700, { x: -0.045, s: 0.015 }], ['Viereckiger Lendenmuskel', 'ruecken_u', 400, { x: -0.03, s: 0.05 }],
  ['Gerader Bauchmuskel', 'bauch', 450, { x: 0.08, s: 0.03 }], ['Äußerer schräger Bauchmuskel', 'bauch_s', 900, { x: 0.035, s: 0.07, d: -0.04 }], ['Innerer schräger Bauchmuskel', 'bauch_s', 800, { x: 0.03, s: 0.07, d: 0.04 }],
];
/** Faustformeln statt Optimierung (je Seite): [Name, Schlüssel, Kraft in N, bei der 100 % erreicht sind]. */
export const GURT = [
  ['Oberer Trapezmuskel', 'trapez', 1100], ['Schulterblattheber', 'trapez', 300], ['Vorderer Sägemuskel', 'serratus', 1100], ['Rautenmuskeln', 'ruecken_m', 600],
  ['Mittlerer Trapezmuskel', 'ruecken_m', 500], ['Unterer Trapezmuskel', 'ruecken_m', 500], ['Nackenstrecker', 'nacken', 900], ['Fingerbeuger', 'unterarm', 500], ['Handgelenkstrecker', 'unterarm', 400],
];
/** Ab wann ein Körperteil als aufliegend zählt (m über der Fläche). Enger als für das Gleichgewicht in koerper.js:
 *  Dort schadet eine Auflage zu viel nicht, hier nähme sie den Muskeln die Last ab (Brust knapp über dem Boden im Liegestütz). */
const AUF = { ruecken: 0.14, po: 0.15, kopf: 0.14, knie: 0.1 };
/** Die Zugrichtungen an der Schulter sind grob. Müssten die Muskeln das Schultermoment aufs Newtonmeter genau treffen,
 *  würden Gegenspieler gegeneinander arbeiten, nur um Richtungsfehler auszugleichen. Darum zählt eine Abweichung an der
 *  Schulter weniger (Gewicht 0,2 = Wurzel davon als Faktor) – das Modell unterschätzt dort eher, als dass es Unsinn zeigt. */
const WEICH = Math.sqrt(0.2);
/** Zahl der Muskeln (bzw. Muskelteile) je Körperseite. */
export const ANZAHL = BEIN.length + ARM.length + RUMPF.length + GURT.length;

/** Kleinste Quadratsumme der Aktivierungen a ≥ 0, die die Momente M trifft. C[i] = Momente des Muskels i bei voller Kraft.
 *  Lösung von min Σa² + lam·|Ca − M|²: a_i = max(0, c_i·y) mit (Σ c_i c_iᵀ über die aktiven Muskeln + 1/lam) y = M –
 *  die Menge der aktiven Muskeln wird wiederholt, bis sie sich nicht mehr ändert (wenige Durchgänge). */
function teile(C, M, lam = 0.05) {
  const n = C.length, k = M.length, a = new Float64Array(n); let on = new Uint8Array(n).fill(1), y = M;
  for (let it = 0; it < 25; it++) {
    const N = Array.from({ length: k }, (_, i) => { const r = new Array(k + 1).fill(0); r[i] = 1 / lam; r[k] = M[i]; return r; });
    for (let i = 0; i < n; i++) if (on[i]) { const c = C[i]; for (let p = 0; p < k; p++) if (c[p]) for (let q = 0; q < k; q++) N[p][q] += c[p] * c[q]; }
    y = gauss(N, k); let same = true;
    for (let i = 0; i < n; i++) { const v = dot3(C[i], y, k) > 0 ? 1 : 0; if (v !== on[i]) { on[i] = v; same = false; } }
    if (same) break;
  }
  const r = M.map((v) => -v);
  for (let i = 0; i < n; i++) { a[i] = Math.max(0, dot3(C[i], y, k)); for (let j = 0; j < k; j++) r[j] += C[i][j] * a[i]; }
  return { a, rest: Math.sqrt(dot3(r, r, k)) };
}
function gauss(N, k) {
  for (let i = 0; i < k; i++) { let p = i; for (let j = i + 1; j < k; j++) if (Math.abs(N[j][i]) > Math.abs(N[p][i])) p = j; [N[i], N[p]] = [N[p], N[i]]; const d = N[i][i] || 1e-12; for (let j = 0; j < k; j++) if (j !== i) { const q = N[j][i] / d; if (q) for (let c = i; c <= k; c++) N[j][c] -= q * N[i][c]; } }
  return N.map((r, i) => r[k] / (r[i] || 1e-12));
}
const dot3 = (a, b, k) => { let s = 0; for (let j = 0; j < k; j++) s += a[j] * b[j]; return s; };

/** Auflagekräfte (N, senkrecht nach oben) an den Punkten Q, die das Gewicht W am Schwerpunkt c tragen: kleinste Quadratsumme,
 *  die Kraft und beide Kippmomente trifft (f = Aᵀ(AAᵀ)⁻¹b); Punkte, die ziehen müssten, fallen heraus. */
function auflage(Q, W, c) {
  const n = Q.length, a = new Float64Array(n); let on = Q.map((_, i) => i);
  for (let it = 0; it < 6 && on.length; it++) {
    const A = on.map((i) => [1, (Q[i][0] - c[0]) / 0.25, (Q[i][2] - c[2]) / 0.25]), N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const r of A) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) N[i][j] += r[i] * r[j];
    for (let i = 0; i < 3; i++) N[i][i] += 1e-4;
    const y = solve3(N, [W, 0, 0]), f = A.map((r) => r[0] * y[0] + r[1] * y[1] + r[2] * y[2]);
    a.fill(0); on.forEach((i, k) => { a[i] = f[k]; });
    if (f.every((v) => v >= -1e-6)) break;
    on = on.filter((_, k) => f[k] > 0);
  }
  for (let i = 0; i < n; i++) if (a[i] < 0) a[i] = 0;
  return { a };
}
function solve3(N, b) {
  const M = N.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < 3; i++) { let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; const d = M[i][i] || 1e-9; for (let k = 0; k < 3; k++) if (k !== i) { const q = M[k][i] / d; for (let j = i; j < 4; j++) M[k][j] -= q * M[i][j]; } }
  return [0, 1, 2].map((i) => M[i][3] / (M[i][i] || 1e-9));
}

/**
 * Eine Haltung auswerten. sk = Skelett aus koerper.js; opt = { env (wie für balance), mass (kg, Standard 75), kg (Zusatzgewicht),
 * rack (Gewicht liegt auf den Schultern, wenn die Hände dort sind), flip (Glied 0 ist rechts) }.
 * Ergebnis: { state: 'ok' | 'luft', keys: { <MUSF-Schlüssel>: { a: Aktivierung 0…, l: größte normierte Länge, top: stärkster Muskel } },
 *             rest: nicht gedecktes Moment in Nm, mom: Gelenkmomente in Nm }.
 */
export function analyse(sk, opt = {}) {
  const mass = opt.mass > 30 ? opt.mass : 75, env = opt.env || {}, keys = {}, mom = {};
  const put = (key, a, l, F, name) => { const o = keys[key] || (keys[key] = { a: 0, l: 0, top: '', _s: {}, _m: 0 }); const sd = o._s[put.s] || (o._s[put.s] = [0, 0]); sd[0] += a * F; sd[1] += F; if (a > o._m) { o._m = a; o.top = name; } if (l > o.l) o.l = l; };
  const Y = nrm(sub(sk.s, sk.h), [0, 1, 0]), si = opt.flip ? -1 : 1;
  const Xp = nrm(orth(mul(sub(sk.legs[0].root, sk.legs[1].root), si), Y), [1, 0, 0]), Zp = crs(Xp, Y);
  const Xt = nrm(orth(mul(sub(sk.arms[0].root, sk.arms[1].root), si), Y), Xp), Zt = crs(Xt, Y);
  // 1. Kräfte: [Punkt, Kraft nach oben in N, Körperteil]
  const F = [], w = (p, m, seg) => F.push([p, -m * mass * G, seg]);
  w(sk.h, 0.142, 'root'); w(mix(sk.h, sk.s, 0.63), MASS.rumpf[0] - 0.142, 'trunk'); w(sk.head, MASS.kopf[0], 'head');
  sk.arms.forEach((a, i) => { w(mix(a.root, a.j, MASS.oberarm[1]), MASS.oberarm[0], 'ua' + i); w(mix(a.j, a.e, MASS.unterarm[1]), MASS.unterarm[0], 'fa' + i); w(a.e, MASS.hand[0], 'fa' + i); });
  sk.legs.forEach((l, i) => { w(mix(l.root, l.j, MASS.oberschenkel[1]), MASS.oberschenkel[0], 'th' + i); w(mix(l.j, l.e, MASS.unterschenkel[1]), MASS.unterschenkel[0], 'sh' + i); w(l.e, MASS.fuss[0], 'ft' + i); });
  const kg = Math.max(0, +opt.kg || 0), last = [0, 0];
  if (kg) sk.arms.forEach((a, i) => { const auf = opt.rack && len(sub(a.e, a.root)) < 0.27; F.push([auf ? sk.s : a.e, -kg * G / 2, auf ? 'trunk' : 'fa' + i]); if (!auf) last[i] = kg * G / 2; });
  let W = 0; const c = [0, 0, 0]; for (const [p, f] of F) { W -= f; c[0] -= p[0] * f; c[2] -= p[2] * f; } c[0] /= W; c[2] /= W;
  // Auflagen: Füße als Ferse + Ballen, damit die Wade ihr Moment bekommt
  const Q = [], fwd = nrm([Zp[0], 0, Zp[2]], null), flat = fwd && Math.abs(Zp[1]) < 0.7, fuss = [false, false], zug = [0, 0];
  for (const k of contacts(sk, { ...env, tol: { ...AUF, ...(env.tol || {}) } })) {
    const li = sk.legs.findIndex((l) => l.e === k.p), lk = sk.legs.findIndex((l) => l.j === k.p), ai = sk.arms.findIndex((a) => a.e === k.p), ae = sk.arms.findIndex((a) => a.j === k.p), ar = sk.arms.findIndex((a) => a.root === k.p);
    if (li >= 0 && flat) { fuss[li] = true; Q.push([add(k.p, mul(fwd, -0.05)), 'ft' + li], [add(k.p, mul(fwd, 0.15)), 'ft' + li]); }
    else Q.push([k.p, li >= 0 ? 'ft' + li : lk >= 0 ? 'th' + lk : ai >= 0 ? 'fa' + ai : ae >= 0 ? 'ua' + ae : ar >= 0 || k.part === 'ruecken' ? 'trunk' : k.part === 'kopf' ? 'head' : 'root']);
  }
  const grip = (env.grip || []).map((g) => sk.arms.findIndex((a) => a.e === g.p)).filter((i) => i >= 0);
  grip.forEach((i) => Q.push([sk.arms[i].e, 'fa' + i, 1]));
  if (!Q.length) return { state: 'luft', keys: {}, rest: 0, mom };
  const R = auflage(Q.map((q) => q[0]), W, c);
  const ffoot = [0, 0], fhand = [0, 0];
  Q.forEach((q, i) => { if (R.a[i] > 0.5) { F.push([q[0], R.a[i], q[1]]); if (q[2]) zug[+q[1][2]] += R.a[i]; if (q[1][0] === 'f' && q[1][1] === 't') ffoot[+q[1][2]] += R.a[i]; if (q[1][0] === 'f' && q[1][1] === 'a') fhand[+q[1][2]] += R.a[i]; } });
  // 2. Moment aller Kräfte an den Teilen T um den Punkt J – die Muskeln müssen das Gegenteil aufbringen
  const need = (J, T) => { let x = 0, y = 0, z = 0, f = 0; for (const [p, fy, seg, hv] of F) if (T.includes(seg)) { const rx = p[0] - J[0], ry = p[1] - J[1], rz = p[2] - J[2]; x -= rz * fy; z += rx * fy; f += fy; if (hv) { x += ry * hv[1]; y += rz * hv[0] - rx * hv[1]; z -= ry * hv[0]; } } return { M: [x, y, z], f }; };
  // Zwei Füße oder zwei Hände drücken waagerecht gegeneinander (Reibung am Boden, Zug an der Stange) – das entlastet die Gelenke:
  // Schrittstellung, breiter Griff. Gewählt wird der Schub, der die Momente der beiden Glieder am kleinsten macht,
  // höchstens die halbe Auflagekraft der schwächer belasteten Seite (Reibwert 0,5).
  const schub = (L, seg, fl2, JS, name) => {
    if (!(fl2[0] > 1 && fl2[1] > 1)) return; const A = L[0].e, B = L[1].e, d = [A[0] - B[0], A[2] - B[2]], dl = Math.hypot(d[0], d[1]); if (dl < 0.25) return;
    const e = [d[0] / dl, d[1] / dl], M0 = JS.map(([J, T]) => need(J, T).M), ha = [e[0], e[1]], hb = [-e[0], -e[1]]; F.push([A, 0, seg + 0, ha], [B, 0, seg + 1, hb]);
    let n = 0, q = 0; JS.forEach(([J, T], j) => { const D = sub(need(J, T).M, M0[j]); n -= dot(M0[j], D); q += dot(D, D); });
    const lim = 0.5 * Math.min(fl2[0], fl2[1]), h = cl(q > 1e-9 ? n / q : 0, -lim, lim); ha[0] *= h; ha[1] *= h; hb[0] *= h; hb[1] *= h; mom[name] = Math.round(h);
  };
  schub(sk.legs, 'ft', ffoot, sk.legs.flatMap((L, i) => [[L.root, ['th' + i, 'sh' + i, 'ft' + i]], [L.j, ['sh' + i, 'ft' + i]]]), 'schub');
  schub(sk.arms, 'fa', fhand, sk.arms.flatMap((L, i) => [[L.root, ['ua' + i, 'fa' + i]], [L.j, ['fa' + i]]]), 'schubHand');
  let rest = 0;
  // 3a. Beine
  sk.legs.forEach((L, i) => {
    put.s = i; const sg = (i ? -1 : 1), u = nrm(sub(L.j, L.root), mul(Y, -1)), v = nrm(sub(L.e, L.j), u);
    const th = cl(Math.atan2(dot(u, Zp), -dot(u, Y)), -0.6, 2.4), ab = Math.asin(cl(sg * dot(u, Xp), -1, 1)), kn = Math.acos(cl(dot(u, v), -1, 1));
    const up = mul(v, -1), df = fuss[i] ? cl(Math.atan2(dot(up, fwd), up[1]), -0.35, 0.6) : 0;
    const aab = mul(nrm(crs(u, Xp), Zp), sg), nk = kn > 0.12 ? nrm(crs(u, v), Xp) : nrm(crs(u, mul(Zp, -1)), Xp);
    const hip = need(L.root, ['th' + i, 'sh' + i, 'ft' + i]).M, knee = need(L.j, ['sh' + i, 'ft' + i]).M, ank = need(L.e, ['ft' + i]).M;
    const M = [dot(hip, Xp), dot(hip, aab), dot(knee, nk), dot(ank, Xp)]; mom['huefte' + i] = Math.round(-M[0]); mom['knie' + i] = Math.round(M[2]); mom['fuss' + i] = Math.round(-M[3]);
    const rows = BEIN.map(([, , Fm, Lo, l0, o]) => {
      const h = o.h || [0, 0], rf = h[0] + h[1] * th, l = l0 + FASER * (-(h[0] * th + h[1] * th * th / 2) - (o.ab || 0) * ab + (o.k || 0) * kn + (o.a || 0) * df) / Lo, F0 = Fm * KRAFT.bein;
      const arm = [rf, -(o.ab || 0), o.k || 0, -(o.a || 0)], pas = fp(l) * F0; for (let j = 0; j < 4; j++) M[j] -= arm[j] * pas;
      return { l, c: arm.map((r) => -r * F0 * fl(l)) };
    });
    const S = teile(rows.map((r) => r.c), M.map((x) => -x)); rest = Math.max(rest, S.rest);
    BEIN.forEach(([name, key, Fm], j) => put(key, S.a[j], rows[j].l, Fm, name));
  });
  // 3b. Arme
  sk.arms.forEach((A, i) => {
    put.s = i; const sg = (i ? -1 : 1), u = nrm(sub(A.j, A.root), mul(Y, -1)), v = nrm(sub(A.e, A.j), u), el = Math.acos(cl(dot(u, v), -1, 1));
    const ne = el > 0.12 ? nrm(crs(u, v), Xt) : nrm(crs(u, Zt), nrm(crs(u, Y), Xt));
    const sh = need(A.root, ['ua' + i, 'fa' + i]), eb = need(A.j, ['fa' + i]).M, M = [-dot(sh.M, Xt), -dot(sh.M, Y), -dot(sh.M, Zt), -dot(eb, ne)];
    mom['schulter' + i] = Math.round(len(sh.M)); mom['ellbogen' + i] = Math.round(M[3]);
    const rows = ARM.map(([, , Fm, Lo, l0, o]) => {
      const F0 = Fm * KRAFT.arm, g = o.g && nrm(add(add(mul(Xt, -sg * o.g[0]), mul(Y, o.g[1])), mul(Zt, o.g[2]))), gl = o.g ? Math.hypot(...o.g) : 1;
      const l = l0 + FASER * ((g ? -(o.r || 0) * (dot(u, g) + o.g[1] / gl) : 0) - (o.e || 0) * el) / Lo;
      const mv = add(g ? mul(crs(u, g), o.r || 0) : [0, 0, 0], mul(u, sg * (o.rot || 0))), arm = [dot(mv, Xt), dot(mv, Y), dot(mv, Zt), o.e || 0], pas = fp(l) * F0;
      for (let j = 0; j < 4; j++) M[j] -= arm[j] * pas;
      return { l, c: arm.map((r, j) => r * F0 * fl(l) * (j < 3 ? WEICH : 1)) };
    });
    const S = teile(rows.map((r) => r.c), M.map((x, j) => x * (j < 3 ? WEICH : 1))); rest = Math.max(rest, S.rest);
    let sum = 0, n = 0; ARM.forEach(([name, key, Fm, , , o], j) => { let a = S.a[j]; if (key !== 'rotatoren' && o.g) { sum += a; n++; } rows[j].a = a; });
    // Die Rotatorenmanschette hält den Oberarmkopf in der Pfanne: arbeitet immer mit, wenn die großen Schultermuskeln arbeiten (Faustformel).
    ARM.forEach(([name, key, Fm], j) => put(key, key === 'rotatoren' ? Math.max(rows[j].a, 0.35 * sum / n) : rows[j].a, rows[j].l, Fm, name));
    // Schultergürtel: Kraft, die der Rumpf dem Arm entgegensetzen muss
    const up = -sh.f * dot([0, 1, 0], Y), vor = -sh.f * dot([0, 1, 0], Zt), GU = Object.fromEntries(GURT.map((g) => [g[0], g[2] * KRAFT.arm]));
    const gp = (name, key, f) => put(key, Math.max(0, f) / GU[name], 1, GU[name], name);
    gp('Oberer Trapezmuskel', 'trapez', up); gp('Schulterblattheber', 'trapez', up * 0.25); gp('Unterer Trapezmuskel', 'ruecken_m', -up * 0.35);
    gp('Vorderer Sägemuskel', 'serratus', vor); gp('Rautenmuskeln', 'ruecken_m', -vor * 0.5); gp('Mittlerer Trapezmuskel', 'ruecken_m', -vor * 0.5);
    const halt = zug[i] + last[i], stuetz = Math.max(0, sh.f - zug[i]);
    gp('Fingerbeuger', 'unterarm', halt); gp('Handgelenkstrecker', 'unterarm', halt * 0.35 + stuetz * 0.12);
  });
  // 3c. Rumpf
  {
    const lum = need(sk.h, ['trunk', 'head', 'ua0', 'fa0', 'ua1', 'fa1']).M, M = [-dot(lum, Xp), -dot(lum, Y), -dot(lum, Zp)], C = [], id = [];
    mom.rumpf = Math.round(-M[0]);
    for (const sg of [1, -1]) for (const [name, key, Fm, o] of RUMPF) { const F0 = Fm * KRAFT.rumpf; C.push([(o.x || 0) * F0, sg * (o.d || 0) * F0, -sg * (o.s || 0) * F0]); id.push([name, key, Fm, sg]); }
    const S = teile(C, M); rest = Math.max(rest, S.rest);
    id.forEach(([name, key, Fm, sg], j) => { put.s = sg > 0 ? 0 : 1; put(key, S.a[j], 1, Fm, name); });
    const nk = need(sk.s, ['head']).M, F0 = 900 * KRAFT.rumpf; put.s = 0; put('nacken', Math.abs(dot(nk, Xt)) / (0.04 * F0) + Math.abs(dot(nk, Zt)) / (0.035 * F0), 1, 900, 'Nackenstrecker');
  }
  for (const o of Object.values(keys)) { o.a = Math.max(...Object.values(o._s).map(([s, f]) => s / f)); o.max = o._m; delete o._s; delete o._m; }
  return { state: 'ok', keys, rest, mom };
}

/** Mehrere Zeitpunkte einer Wiederholung: frames = [{ sk, opt }] → { frames: [analyse], peak: { key: höchste Aktivierung }, mean, gedehnt: { key: größte Länge } }. */
export function verlauf(frames) {
  const out = frames.map((f) => analyse(f.sk, f.opt)), peak = {}, mean = {}, gedehnt = {};
  for (const r of out) for (const [k, o] of Object.entries(r.keys)) { peak[k] = Math.max(peak[k] || 0, o.a); mean[k] = (mean[k] || 0) + o.a / out.length; gedehnt[k] = Math.max(gedehnt[k] || 0, o.l); }
  return { frames: out, peak, mean, gedehnt };
}
/** Vorschlag für die Muskel-Auswahl: ab 40 % der Spitze Hauptarbeit, ab 15 % Hilfsarbeit (höchstens 4 bzw. 5). */
export function vorschlag(peak, haupt = 0.4, hilf = 0.15) {
  const L = Object.entries(peak).sort((a, b) => b[1] - a[1]);
  const p = L.filter(([, v]) => v >= haupt).slice(0, 4).map(([k]) => k); let s = L.filter(([k, v]) => v >= hilf && !p.includes(k)).slice(0, 5).map(([k]) => k);
  if (!p.length && L.length && L[0][1] > 0.05) p.push(L[0][0]);
  // Schienbein und Nacken halten nur das Gleichgewicht bzw. den Kopf – nie Hauptarbeit, solange etwas anderes arbeitet
  for (const k of ['schienbein', 'nacken']) { const i = p.indexOf(k); if (i >= 0 && p.length > 1) { p.splice(i, 1); s.unshift(k); } }
  s = s.filter((k) => !p.includes(k)).slice(0, 5); return { p, s };
}
