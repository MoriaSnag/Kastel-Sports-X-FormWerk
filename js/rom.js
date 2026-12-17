// Gelenk-Tabelle (ohne DOM): eine Quelle für die 3D-Figur (body.js), den Baukasten (editor.js) und das Prüfwerkzeug (tools/gelenke.html).
// Werte in Grad nach der Neutral-Null-Methode – Richtwerte für gesunde Erwachsene, keine Diagnose.
export const JOINT_ROM = {
  schulter: { flex: 180, ext: 50, abd: 180, add: 40, innen: 70, aussen: 90, habd: 40, hadd: 45 },
  ellbogen: { flex: 150, ext: 0, pro: 80, sup: 80 },
  hand: { ext: 70, flex: 80, radial: 20, ulnar: 30 },
  huefte: { flex: 120, ext: 20, abd: 45, add: 30, innen: 45, aussen: 45 },
  knie: { flex: 150, ext: 0 },
  fuss: { dorsal: 20, plantar: 50, inv: 30, ev: 20 },
  // Wirbelsäule: gesamt, verteilt auf drei Abschnitte (Lende, untere und obere Brustwirbelsäule)
  ws: { flex: 85, ext: 30, seit: 35, rot: 45, teile: 3 },
};
const R = JOINT_ROM;
/** Grenzen des Lösers: Drehung in Schulter/Hüfte als Abweichung der Beugerichtung, Beugung mit Weichteil-Spielraum.
 *  Das Prüfwerkzeug meldet erst mit TOL Grad Abstand darüber. */
export const ROM = { armRot: 106, kneeRot: 72, overhead: 110, flex: R.ellbogen.flex + 5, wrist: 35 };
export const TOL = 10;
/** Schulter-Reichweite: das Schulterblatt gibt zusätzlich etwa 20° (gemessen wird gegen den oberen Rücken). */
export const GIRDLE = 20;
const DEG = 180 / Math.PI, cl = (x) => Math.max(0, Math.min(1, x)), asin = (x) => Math.asin(Math.max(-1, Math.min(1, x))) * DEG;
/** Wie weit der Oberarm außerhalb dessen liegt, was die Schulter erreicht (Grad, ≤ 0 = in Ordnung).
 *  f/u/o = Anteil der Oberarm-Richtung nach vorn / oben / außen im Rumpf-Rahmen (Einheitsvektor).
 *  hinten: Streckung bis 50°, seitlich gehoben 40°, über Kopf kaum; innen: am Körper vorbei 40–45°, hinter dem Rücken weniger. */
export function reachOver(f, u, o) {
  const S = R.schulter; let over = -90;
  if (f < 0) { const base = S.ext + (S.habd - S.ext) * cl(o), lim = base + (25 - base) * cl(u); over = Math.max(over, asin(-f) - lim); }
  if (o < 0) { const lim = f > 0 ? 35 + (S.hadd - 35) * cl(f) : 25; over = Math.max(over, asin(-o) - lim); }
  return over;
}
/** Wert auf den Bereich eines Gelenks begrenzen: clampRom('ws', 'flex', 'ext', v) – v > 0 = erste Richtung. */
export const clampRom = (joint, pos, neg, v, extra = 0) => Math.max(-(R[joint][neg] + extra), Math.min(R[joint][pos] + extra, v));
/** Kreisbahn der Hand auf der Kugel um die Schulter mit voller Armlänge: n Richtungen (vorn, oben, außen), beginnend unten,
 *  vorn hoch, hinten herunter. Hinten weicht der Arm nach außen aus, weil die Schulter nur etwa 30° hinter den Körper kommt. */
export function armCircle(n = 12, back = 0.5) {
  const out = [];
  for (let i = 0; i < n; i++) { const p = i / n * Math.PI * 2, f = Math.sin(p) >= 0 ? Math.sin(p) : back * Math.sin(p), u = -Math.cos(p); out.push([f, u, Math.sqrt(Math.max(0, 1 - f * f - u * u))]); }
  return out;
}
