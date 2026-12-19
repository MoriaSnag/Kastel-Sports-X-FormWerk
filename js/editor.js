// Baukasten für eigene Animationen: Start- und Endhaltung mit dem Finger einstellen.
// Eine Haltung wird als echtes 3D-Modell gerechnet (vorwärts x, Höhe y wie in anim.js, seitlich = dritte Zahl in Metern).
// Seite, Vorne, Hinten und Oben sind nur Blickrichtungen auf dasselbe Modell, und die 3D-Figur (body.js, m.ed = 1)
// rechnet mit denselben Maßen und derselben Gelenk-Lösung. So zeigen alle Ansichten und die Vorschau genau dasselbe.
import { moveByKey, moveKeys, moveName, joints, keyTimes, swingTime } from './anim.js';
import { ROM, GIRDLE, TOL, JOINT_ROM, reachOver } from './rom.js';
import { parseSpec, START_MOVE } from './spec.js';
import { gearGroups, gearOf, gearsOf, RES, GSET } from './gear.js';
import * as K from './koerper.js';
import * as MU from './muskel.js';
import { MUSF } from './plans.js';

// Muskelmodell im Web Worker; ohne Worker (alte Browser, Tests) rechnet es an Ort und Stelle.
let MW = null, mwId = 0; const mwWait = new Map();
function muskeln(frames) {
  const hier = () => { const t0 = performance.now(), r = MU.verlauf(frames); r.ms = performance.now() - t0; r.hier = 1; return r; };
  return new Promise((res) => {
    try {
      if (MW === null) {
        MW = new Worker(new URL('./muskel-worker.js', import.meta.url), { type: 'module' });
        MW.onmessage = (e) => { const f = mwWait.get(e.data.id); mwWait.delete(e.data.id); if (f) f(e.data.out); };
        MW.onerror = () => { MW = false; const L = [...mwWait.values()]; mwWait.clear(); L.forEach((f) => f(null)); };
      }
      if (MW) { const id = ++mwId; mwWait.set(id, (o) => res(o || hier())); MW.postMessage({ id, frames }); return; }
    } catch (e) { MW = false; }
    res(hier());
  });
}

const NAME = { h: 'Hüfte', s: 'Schulter', ha: 'Hand', ha2: 'zweite Hand', f: 'Fuß', f2: 'zweiter Fuß', e: 'Ellbogen', e2: 'zweiter Ellbogen', k: 'Knie', k2: 'zweites Knie', anc: 'Befestigung' };
// Gelenk → Endpunkt, Art
const LIMB = { e: ['ha', 'arm'], e2: ['ha2', 'arm'], k: ['f', 'leg'], k2: ['f2', 'leg'] };
const JOF = { ha: 'e', ha2: 'e2', f: 'k', f2: 'k2' };
const VB = [-15, -22, 130, 122];
const GEAR = gearGroups(); // aus dem Geräte-Verzeichnis js/gear.js
const FLEX = ROM.flex;
const STEPS = ['Vorlage', 'Gerät', 'Haltung', 'Ablauf'];
const QUICK = ['Kniebeuge', 'Liegestütz', 'Rudern', 'Brücke', 'Plank', 'Band', 'Dehn'];
// Höhe der Befestigung über dem Boden in Metern
const ANCH = [['Boden', 0.03], ['Knie', 0.5], ['Hüfte', 0.95], ['Brust', 1.35], ['Über Kopf', 2.05]];
const SPEED = { 0: ['Langsam', 4, 5], 1: ['Normal', 0, 0], 2: ['Schnell', 1.4, 2] };
const VIEWS = [['side', 'Seite'], ['front', 'Vorne'], ['back', 'Hinten'], ['top', 'Oben']];
const HINT = { side: 'Zieh die goldenen Punkte. Hand und Fuß bewegen nur Unterarm bzw. Unterschenkel, Ellbogen und Knie nur Oberarm bzw. Oberschenkel.', front: 'Von vorne: Punkte nach außen, innen, oben oder unten ziehen.', back: 'Von hinten: Punkte nach außen, innen, oben oder unten ziehen.', top: 'Von oben: Punkte nach außen, innen, vorne oder hinten ziehen.' };
// Werte, die der Baukasten nicht darstellen kann (Drehen, Rundrücken, Kopf …), fallen bei der Übernahme weg
// Drehen (v2.33): Becken gegen die Füße (tw), Oberkörper gegen das Becken (rt), Rundrücken (c), Kopf nicken/neigen/drehen (hd/hs/hr) – Grad je Haltung, fehlend = 0
const TURN = ['tw', 'rt', 'c', 'hd', 'hs', 'hr'];
const STRIP = ['tw', 'c', 'shr', 'hd', 'hs', 'hr', 'rt', 'el', 'an', 'c2', 'vb'];
// Maße der Figur in Bild-Einheiten (Mann); body.js liefert die echten, sobald die 3D-Figur geladen ist
const DEFD = { U: 0.024406, torso: 21.02, a1: 11.24, a2: 11.17, l1: 17, l2: 17, sho: 0.192, hip: 0.089, foot: 4.25 };
let BODY = { dims: () => null, realPose: () => null };
/** app.js reicht hier die 3D-Figur herein (Maße und Haltungen der Bibliothek). */
export function setBody(b) { BODY = b; }
const D = () => ({ ...DEFD, ...(BODY.dims() || {}) });

const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const clean = (m) => JSON.parse(JSON.stringify(m, (k, v) => (k[0] === '_' || k === 'vb' ? undefined : v)));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => mul(a, 1 / (len(a) || 1));
const SIDE = (k) => (k.endsWith('2') ? -1 : 1), BASE = (k) => k.replace('2', ''), ARM = (k) => k === 'ha' || k === 'ha2' || k === 'e' || k === 'e2';
const hasFloor = (m) => m.p.some((x) => x[0] === 'floor');
/** Vorlagen nach Namen sortiert; gleiche Namen bekommen eine Nummer, damit keine Zeile doppelt aussieht. */
const tplList = () => { const L = moveKeys().map((k) => [k, moveName(k)]).sort((x, y) => x[1].localeCompare(y[1], 'de')), n = {}; return L.map(([k, t]) => { n[t] = (n[t] || 0) + 1; return [k, n[t] > 1 ? `${t} (${n[t]})` : t]; }); };

// ---------- 3D-Modell einer Haltung ----------
const latOf = (P, k, d) => { const v = P[k] ? P[k][2] : P[BASE(k)] && P[BASE(k)][2]; return v ?? (ARM(k) ? d.sho : d.hip); };
/** Endpunkt (Hand/Fuß) als 3D-Punkt; zweite Seite ohne eigene Werte = gespiegelt. */
const pt3 = (P, k, d) => { const q = P[k] || P[BASE(k)]; return [q[0], q[1], SIDE(k) * latOf(P, k, d) / d.U]; };
/** Drehung der Schulter- (Arme: Becken + Oberkörper) bzw. Hüftachse (Beine: nur Becken) um die Rumpfachse, Bogenmaß; Vorzeichen wie die 3D-Figur (d.tws). */
const twOf = (P, j, d) => ((P.tw || 0) + (ARM(j) ? P.rt || 0 : 0)) * Math.PI / 180 * (d.tws || 1);
/** Rumpf-Rahmen eines Glieds: up (Hüfte → Schulter), fw (vor den Körper), sd (zur nahen Seite) – mit Drehung. Baukasten-Raum: x vorn, y unten, z seitlich. */
const frame3 = (P, j, d) => { const L = Math.hypot(P.s[0] - P.h[0], P.s[1] - P.h[1]) || 1, up = [(P.s[0] - P.h[0]) / L, (P.s[1] - P.h[1]) / L, 0], f0 = [-up[1], up[0], 0], a = twOf(P, j, d), c = Math.cos(a), s = Math.sin(a);
  return { up, dn: mul(up, -1), fw: [f0[0] * c, f0[1] * c, s], sd: [-f0[0] * s, -f0[1] * s, c] }; };
const root3 = (P, j, d) => { const c = ARM(j) ? P.s : P.h, w = SIDE(j) * (ARM(j) ? d.sho : d.hip) / d.U, F = (P.tw || P.rt) ? frame3(P, j, d) : null; return F ? [c[0] + F.sd[0] * w, c[1] + F.sd[1] * w, F.sd[2] * w] : [c[0], c[1], w]; };
/** Ziel fürs Gelenk: liegt Hand/Fuß am Boden, sitzt Handgelenk/Knöchel etwas darüber (wie in body.js). */
const target = (m, P, k, d) => { const p = pt3(P, k, d); if (hasFloor(m) && p[1] >= 88) p[1] = 90 - (ARM(k) ? 0.045 / d.U : d.foot); return p; };
const hint3 = (P, j, d) => { const q = P[j] || P[BASE(j)]; if (!q) return null; const end = LIMB[j][0], w = ARM(j) ? d.sho : d.hip; return [q[0], q[1], SIDE(j) * (q[2] ?? (w + latOf(P, end, d)) / 2) / d.U]; };
/** Zwei-Glieder-Lösung wie body.js limb(): Gelenk liegt auf der Seite des Richtpunkts. */
function ik3(root, tg, l1, l2, pole, defPole, U) {
  let to = sub(tg, root); const d = Math.max(0.02 / U, Math.min(len(to), l1 + l2 - 0.002 / U)); to = nrm(to);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pp = sub(pole, root); pp = sub(pp, mul(to, dot(pp, to)));
  if (dot(pp, pp) < 1e-5 / (U * U)) { pp = sub(defPole, mul(to, dot(defPole, to))); if (dot(pp, pp) < 1e-9) pp = [0, -1, 0]; }
  pp = nrm(pp);
  return { j: add(add(root, mul(to, a)), mul(pp, h)), e: add(root, mul(to, d)) };
}
/** Alle Gelenke einer Haltung: { e: { root, j, e, end }, … } (e = Handgelenk/Knöchel, end = gezogener Punkt). */
export function joints3(m, P, d = D()) {
  const out = {};
  for (const [j, [end, kind]] of Object.entries(LIMB)) {
    const root = root3(P, j, d), tg = target(m, P, end, d), arm = kind === 'arm', s = SIDE(j);
    const def = arm ? [-1, 0.2, s * 0.3] : [1, -0.2, 0], pole = hint3(P, j, d) || add(root, def);
    const r = ik3(root, tg, arm ? d.a1 : d.l1, arm ? d.a2 : d.l2, pole, def, d.U);
    out[j] = { root, j: r.j, e: r.e, end: pt3(P, end, d) };
  }
  return out;
}
const store = (p, k, d) => [r1(p[0]), r1(p[1]), r2(SIDE(k) * p[2] * d.U)];
/** Haltung stimmig machen: Rumpf fest, Hände/Füße in Reichweite (in 3D), Richtpunkte wandern mit dem Gelenk mit. */
function fix(m, P, d = D()) {
  const L0 = Math.hypot(P.s[0] - P.h[0], P.s[1] - P.h[1]) || 1;
  P.h = [r1(P.h[0]), r1(P.h[1])];
  P.s = [r1(P.h[0] + (P.s[0] - P.h[0]) / L0 * d.torso), r1(P.h[1] + (P.s[1] - P.h[1]) / L0 * d.torso)];
  for (const k of ['ha', 'ha2', 'f', 'f2']) {
    if (!P[k]) continue;
    const root = root3(P, JOF[k], d), mx = (ARM(k) ? d.a1 + d.a2 : d.l1 + d.l2) - 0.05;
    // Reichweite am echten Ziel prüfen (Knöchel/Handgelenk sitzt am Boden etwas höher); Punkte in Reichweite bleiben unverändert
    let p = pt3(P, k, d), ch = P[k][2] == null; const v = sub(target(m, P, k, d), root);
    if (len(v) > mx + 0.15) { p = add(root, mul(nrm(v), mx)); ch = true; }
    if (hasFloor(m) && p[1] > 90) { p[1] = 90; ch = true; }
    if (ch) P[k] = store(p, k, d);
  }
  const J = joints3(m, P, d);
  for (const j in LIMB) if (P[j] && P[LIMB[j][0]]) P[j] = store(J[j].j, j, d);
}
/** Alle Haltungen eines Ablaufs in Reihenfolge: Start, Schritte (k), Ende. */
export const poses = (m) => [m.a, ...(m.k || []), m.b];
function rehint(m, d = D()) {
  for (const P of poses(m)) {
    for (const [j, [end]] of Object.entries(LIMB)) if (!P[end]) delete P[j];
    const J2 = joints({ a: P, b: {}, p: [] }, 0), part = { e: 'arm', e2: 'arm2', k: 'leg', k2: 'leg2' };
    for (const [j, [end]] of Object.entries(LIMB)) if (P[end] && !P[j]) P[j] = [r1(J2[part[j]][0][0]), r1(J2[part[j]][0][1])];
    fix(m, P, d);
  }
}
/** Stange und Barren sitzen an den Händen der Starthaltung. */
function sync(m) { m.p = m.p.map((x) => (x[0] === 'bar' || x[0] === 'bars' ? [x[0], m.a.ha[0], m.a.ha[1]] : x)); }

/** Vorlage (Bewegung der Bibliothek oder ältere eigene) → bearbeitbare Animation mit echten Positionen. */
export function fromMove(m0) {
  const d = D(), src = clean(m0 || moveByKey('stand'));
  if (src.ed) { const m = src; m.p = m.p || [['floor']]; if (m.k) { let pv = m.a; m.k = m.k.map((q) => (pv = { ...JSON.parse(JSON.stringify(pv)), ...q })); } rehint(m, d); sync(m); return m; }
  const m = { ...src, ed: 1, p: src.p || [['floor']] };
  for (const k of STRIP) delete m[k];
  const SK = src.k || [], two = { ha2: [src.a, src.b || {}, ...SK].some((q) => q.ha2), f2: [src.a, src.b || {}, ...SK].some((q) => q.f2) }, K = [];
  // Zwischenhaltungen (k) bleiben erhalten: jede wird wie Start und Ende in die Maße der Figur übertragen
  for (const [key, t] of [['a', 0], ...SK.map((_, i) => ['k' + i, (i + 1) / (SK.length + 1)]), ['b', 1]]) {
    const R = BODY.realPose(src, t), J = joints(src, t), P = {};
    if (R) {
      // so, wie die 3D-Figur die Vorlage zeigt: echte Maße, am Kontaktpunkt verankert, seitlicher Abstand wie in body.js
      const Q = R.P, fl = hasFloor(m);
      P.h = Q.h.slice(); P.s = Q.s.slice();
      for (const [k, part, c] of [['ha', 'arm', 's'], ['ha2', 'arm2', 's'], ['f', 'leg', 'h'], ['f2', 'leg2', 'h']]) {
        if (k.endsWith('2') && !two[k]) continue;
        let p = Q[part].slice(); const lat = J.lat[k], w = ARM(k) ? d.sho : d.hip;
        if (lat != null && Math.abs(lat - w) > 0.01) { const v = [p[0] - Q[c][0], p[1] - Q[c][1]], rr = Math.hypot(v[0], v[1]) || 1, nr = Math.sqrt(Math.max(0, rr * rr - ((lat - w) / d.U) ** 2)); p = [Q[c][0] + v[0] / rr * nr, Q[c][1] + v[1] / rr * nr]; }
        if (fl && J.raw[k][1] >= 88) p[1] = 90;
        P[k] = [p[0], p[1], lat ?? w];
        const jl = J.jlat && J.jlat[k];
        P[JOF[k]] = [Q[part + 'j'][0], Q[part + 'j'][1], ...(jl != null ? [jl] : [])];
      }
    } else {
      Object.assign(P, JSON.parse(JSON.stringify(key === 'b' ? { ...src.a, ...src.b } : key === 'a' ? src.a : { ...src.a, ...SK[+key.slice(1)] })));
      for (const k of ['ha2', 'f2']) if (!two[k]) delete P[k]; else P[k] = P[k] || P[BASE(k)].slice();
      for (const k of ['tw', 'c', 'shr', 'hd', 'hs', 'hr', 'rt']) delete P[k];
    }
    for (const k of TURN) { const va = src.a[k] || 0, vb = (src.b || {})[k] ?? va, v = Math.round(va + (vb - va) * t); if (v) P[k] = v; else delete P[k]; }
    if (key[0] === 'k') K.push(P); else m[key] = P;
  }
  if (K.length) m.k = K; else delete m.k;
  delete m.kd;
  rehint(m, d); sync(m);
  return m;
}

/** Aufnahme (capture.js derive: Punkte in Rumpflängen, [vorwärts, Höhe, links]) → bearbeitbare Animation mit den Maßen der Figur. */
export function fromPoints(A, B, o = {}) {
  const d = D(), T = d.torso, m = { ed: 1, p: [['floor']], a: {}, b: {} };
  const xs = [...Object.values(A), ...Object.values(B)].map((p) => p[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const c = (p) => [50 + (p[0] - cx) * T, 90 - p[1] * T, p[2] * T];
  for (const [key, S] of [['a', A], ['b', B]]) {
    const P = { h: c(S.h).slice(0, 2), s: c(S.s).slice(0, 2) };
    // Hand oder Fuß knapp über dem Boden gilt als aufgesetzt
    for (const k of ['ha', 'ha2', 'f', 'f2']) { const p = c(S[k]); if (p[1] > 90 - (ARM(k) ? 0.045 / d.U : d.foot) - 3) p[1] = 90; P[k] = store(p, k, d); }
    for (const j of ['e', 'e2', 'k', 'k2']) P[j] = store(c(S[j]), j, d);
    m[key] = P; fix(m, P, d);
  }
  if (o.hold) { m.hold = 1; m.stay = 1; m.th = 1; }
  if (o.dur) m.dur = o.dur;
  return m;
}

/** Baut den Baukasten in host. onChange(anim) wird beim Ziehen und bei jeder Einstellung aufgerufen.
 *  preview = HTML der laufenden Figur; sie bleibt beim Scrollen oben stehen, damit man jede Einstellung sofort sieht. */
export function mountEditor(host, start, onChange, preview = '', opt = {}) {
  let seqUI = false, pick = null, spd = 1;
  const getP = (p = pose) => (p[0] === 'k' ? m.k[+p.slice(1)] : m[p]), setP = (o, p = pose) => { if (p[0] === 'k') m.k[+p.slice(1)] = o; else m[p] = o; };
  const order = () => ['a', ...(m.k || []).map((_, i) => 'k' + i), 'b'], prevKey = () => (pose === 'a' ? 'b' : order()[order().indexOf(pose) - 1]);
  let m = fromMove(start), pose = 'a', sel = 'ha', drag = null, last = 0, timer = null, vw = m.view || 'side';
  let note = '', stop = false, step = opt.step ?? 2, more = 0, q = '', tplKey = '', latSnap = 0;
  // Rückgängig / Wiederholen: Stand vor jeder Änderung merken
  const hist = [], redo = [];
  const snap = () => { hist.push(JSON.stringify(m)); if (hist.length > 40) hist.shift(); redo.length = 0; };
  // Befestigungspunkt von Band oder Kabelzug
  const anc = () => m.p.find((x) => x[0] === 'bandx' || x[0] === 'cable');
  const anc3 = (p) => [p[1], p[2], p[0] === 'bandx' ? (p[3] || 0) / D().U : 0];
  const ancSet = (p, x, y) => { p[1] = r1(Math.max(VB[0] + 3, Math.min(VB[0] + VB[2] - 3, x))); p[2] = r1(Math.max(VB[1] + 3, Math.min(89, y))); if (p[0] === 'bandx') { if (p[2] >= 87) p[4] = 'f'; else p.length = 4; } };
  const ancH = (p) => { const hm = (90 - p[2]) * D().U; let b = 0; ANCH.forEach((a, i) => { if (Math.abs(a[1] - hm) < Math.abs(ANCH[b][1] - hm)) b = i; }); return b; };
  const emit = (now) => {
    clearTimeout(timer);
    const go = () => { last = Date.now(); lauf(); sync(m); onChange(clean(m)); musSoon(); };
    if (now || Date.now() - last > 120) go(); else timer = setTimeout(go, 120);
  };
  // ---------- Blickrichtung: 3D → Bild und zurück (die verdeckte Richtung bleibt beim Ziehen gleich) ----------
  const sg = () => (vw === 'back' ? -1 : 1);
  const V = (p) => (vw === 'side' ? [p[0], p[1]] : vw === 'top' ? [50 + p[2], 100 - p[0]] : [50 + sg() * p[2], p[1]]);
  const unV = (q, p) => (vw === 'side' ? [q[0], q[1], p[2]] : vw === 'top' ? [100 - q[1], p[1], q[0] - 50] : [p[0], q[1], (q[0] - 50) * sg()]);
  const keys = () => (vw === 'side' ? ['h', 's', 'k2', 'e2', 'k', 'e', 'f2', 'ha2', 'f', 'ha'].filter((k) => getP()[k]) : ['h', 'k2', 'e2', 'k', 'e', 'f2', 'ha2', 'f', 'ha']);
  const spot = (k, P, J) => { const d = D(); return k === 'h' ? V([P.h[0], P.h[1], 0]) : k === 's' ? V([P.s[0], P.s[1], 0]) : LIMB[k] ? V(J[k].j) : V(pt3(P, k, d)); };
  const F = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  const seg3 = (a, b, cls) => `<path class="${cls}" d="M${F(V(a))}L${F(V(b))}"/>`;
  const box3 = (x0, x1, y0, y1, z0, z1, cls) => { let a = [1e9, 1e9], b = [-1e9, -1e9]; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { const q = V([x, y, z]); a = [Math.min(a[0], q[0]), Math.min(a[1], q[1])]; b = [Math.max(b[0], q[0]), Math.max(b[1], q[1])]; } return `<rect class="${cls}" x="${a[0].toFixed(1)}" y="${a[1].toFixed(1)}" width="${Math.max(0.8, b[0] - a[0]).toFixed(1)}" height="${Math.max(0.8, b[1] - a[1]).toFixed(1)}" rx="1"/>`; };
  const dot2 = (p, r, cls) => { const q = V(p); return `<circle class="${cls}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed ? r.toFixed(1) : r}"/>`; };
  /** Geräte so gezeichnet, wie body.js sie baut (gleiche Maße, gleiche Stellen). */
  function gear(P, J) {
    const d = D(), u = 1 / d.U, hand = J.e.e, hand2 = J.e2.e, fore = nrm(sub(J.e.e, J.e.j)), fore2 = nrm(sub(J.e2.e, J.e2.j));
    const xs = [VB[0], VB[0] + VB[2]];
    return m.p.map((p) => {
      const t = p[0];
      if (t === 'floor') return vw === 'top' ? '' : `<path class="fl" d="M${xs[0]} 93.5H${xs[1]}"/>`;
      if (t === 'bar') return vw === 'side' ? dot2([p[1], p[2], 0], 2.6, 'pr') : seg3([p[1], p[2], -0.75 * u], [p[1], p[2], 0.75 * u], 'pr');
      if (t === 'bars') return [-1, 1].map((s) => seg3([p[1] - 0.45 * u, p[2], s * (d.sho + 0.03) * u], [p[1] + 0.45 * u, p[2], s * (d.sho + 0.03) * u], 'pr')).join('') + (vw === 'top' ? '' : [-1, 1].map((s) => seg3([p[1], p[2], s * (d.sho + 0.03) * u], [p[1], 90, s * (d.sho + 0.03) * u], 'pr thin')).join(''));
      if (t === 'grip') return [-1, 1].map((s) => seg3([p[1] - 0.15 * u, p[2], s * d.sho * u], [p[1] + 0.15 * u, p[2], s * d.sho * u], 'pr')).join('');
      if (t === 'box') { const w = (p[4] || 0.46) / 2 * u; return box3(p[1], p[1] + p[3], p[2] + 0.035 * u, 90, -w, w, 'bx'); }
      if (t === 'pad') { const w = (p[5] || 0.4) / 2 * u; return box3(p[1] - p[3] / 2, p[1] + p[3] / 2, p[2] - p[4] / 2, p[2] + p[4] / 2, -w, w, 'bx'); }
      if (t === 'slab') { const w = (p[5] || 0.36) / 2 * u; return vw === 'side' ? seg3([p[1], p[2], 0], [p[3], p[4], 0], 'pr') : box3(Math.min(p[1], p[3]), Math.max(p[1], p[3]), Math.min(p[2], p[4]), Math.max(p[2], p[4]), -w, w, 'bx'); }
      if (t === 'wall') { const x = p[1] - 5.5; return vw === 'side' ? `<path class="fl" d="M${x} ${VB[1]}V93.5"/>` : vw === 'top' ? seg3([x, 50, -0.9 * u], [x, 50, 0.9 * u], 'fl') : ''; }
      if (t === 'water') return vw === 'top' ? '' : `<path class="pr thin" d="M${xs[0]} ${p[1]}H${xs[1]}"/>`;
      if (t === 'db') return (p[2] === 1 ? [[hand, fore]] : [[hand, fore], [hand2, fore2]]).map(([h, f]) => { const c = add(h, mul(f, 0.085 * u)), ax = p[1] === 'z' ? [1, 0, 0] : [0, 0, 1]; return seg3(add(c, mul(ax, -0.12 * u)), add(c, mul(ax, 0.12 * u)), 'pr gear'); }).join('');
      if (t === 'kb') return (p[1] === 2 ? [[hand, fore], [hand2, fore2]] : [[hand, fore]]).map(([h, f]) => dot2(add(h, mul(f, 0.19 * u)), 0.085 * u, 'gearf')).join('');
      if (t === 'bb') { const c = add(mul(add(hand, hand2), 0.5), mul(nrm(add(fore, fore2)), 0.085 * u)), pl = (s) => { const z = [c[0], c[1], s * 0.8 * u]; return vw === 'side' ? dot2(z, 0.21 * u, 'pr thin') : vw === 'top' ? seg3(add(z, [-0.21 * u, 0, 0]), add(z, [0.21 * u, 0, 0]), 'pr') : seg3(add(z, [0, -0.21 * u, 0]), add(z, [0, 0.21 * u, 0]), 'pr'); }; return seg3([c[0], c[1], -1 * u], [c[0], c[1], u], 'pr') + pl(-1) + pl(1); }
      if (t === 'ring') return [[hand, fore], [hand2, fore2]].map(([h, f]) => { const c = add(add(h, mul(f, 0.07 * u)), [0, -0.1 * u, 0]); return seg3(c, [c[0], VB[1], c[2]], 'pr thin') + (vw === 'side' ? dot2(c, 0.1 * u, 'pr thin') : seg3(add(c, [0, -0.1 * u, 0]), add(c, [0, 0.1 * u, 0]), 'pr')); }).join('');
      if (t === 'band') return seg3(hand, J.k.e, 'pr band') + seg3(hand2, J.k2.e, 'pr band');
      if (t === 'bandh') return seg3(add(hand, mul(fore, 0.08 * u)), add(hand2, mul(fore2, 0.08 * u)), 'pr band');
      if (t === 'bandx') { const fx = [p[1], p[2], p[3] * u]; return seg3(hand, fx, 'pr band') + (vw === 'top' ? dot2(fx, 1.5, 'gearf') : seg3([fx[0], 90 - 2.1 * u, fx[2]], [fx[0], 90, fx[2]], 'fl')); }
      if (t === 'loop') return seg3(add(J.k.e, [0, -0.1 * u, 0]), add(J.k2.e, [0, -0.1 * u, 0]), 'pr band');
      if (t === 'cable') { const c = add(mul(add(hand, hand2), 0.5), mul(fore, 0.08 * u)); return seg3(c, [p[1], p[2], 0], 'pr thin') + dot2([p[1], p[2], 0], 1.6, 'gearf'); }
      if (t === 'wheel') return dot2([(hand[0] + hand2[0]) / 2, 90 - 0.09 * u, 0], 0.09 * u, 'pr thin');
      return '';
    }).join('');
  }
  function figure(P, J) {
    const d = D(), H = [P.h[0], P.h[1], 0], S = [P.s[0], P.s[1], 0], up = nrm(sub(S, H)), head = add(S, mul(up, 0.19 / d.U));
    const limb = (j, cls) => { const L = J[j]; return seg3(L.root, L.j, cls) + seg3(L.j, L.e, cls) + (len(sub(L.e, L.end)) > 0.6 ? seg3(L.e, L.end, cls + ' thin') : ''); };
    const sh = (s) => root3(P, s > 0 ? 'e' : 'e2', d), hp = (s) => root3(P, s > 0 ? 'k' : 'k2', d);
    const torso = seg3(H, S, 'near') + seg3(sh(1), sh(-1), 'near') + seg3(hp(1), hp(-1), 'near');
    const hd = dot2(head, vw === 'top' ? 5.5 : 6, 'hd');
    const far = limb('k2', 'far') + limb('e2', 'far'), near = limb('k', 'near') + limb('e', 'near');
    return vw === 'top' ? far + torso + near + hd : far + torso + hd + near;
  }
  const stage = () => {
    const P = getP(), O = getP(prevKey()), J = joints3(m, P), JO = joints3(m, O);
    const hd = keys().map((k) => { const q = spot(k, P, J); return `<g class="hn k-${k} ${k === sel ? 'on' : ''} ${LIMB[k] ? 'jt' : ''} ${k.endsWith('2') && !P[k] ? 'mir' : ''}" data-k="${k}" transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})"><circle class="hit" r="${LIMB[k] ? 6 : 8}"/><circle class="dot" r="${k === 'h' || k === 's' ? 3.4 : LIMB[k] ? 2.8 : 3}"/></g>`; }).join('');
    const ap = anc(), aq = ap && V(anc3(ap));
    const ah = ap ? `<g class="hn anc ${sel === 'anc' ? 'on' : ''}" data-k="anc" transform="translate(${aq[0].toFixed(1)} ${aq[1].toFixed(1)})"><circle class="hit" r="8"/><rect class="dot" x="-3" y="-3" width="6" height="6" transform="rotate(45)"/></g>` : '';
    const S = sel === 'anc' ? aq : keys().includes(sel) ? spot(sel, P, J) : null, lab = S ? `<text class="lab" x="${Math.min(100, Math.max(-8, S[0] + 6))}" y="${Math.max(-15, S[1] - 7)}">${NAME[sel]}</text>` : '';
    const tag = vw === 'side' ? '' : `<text class="lab dim" x="${VB[0] + 3}" y="${VB[1] + 7}">${vw === 'top' ? '↑ vorne' : vw === 'front' ? 'von vorne' : 'von hinten'}</text>`;
    const warn = stop ? `<text class="lab warn" x="50" y="${VB[1] + 9}" text-anchor="middle">Gelenk-Anschlag – weiter geht es nicht</text>` : '';
    return tag + warn + gear(P, J) + `<g class="ghost">${figure(O, JO)}</g><g class="bd">${figure(P, J)}</g>` + hd + ah + lab;
  };
  const seg = (id, opts, cur) => `<div class="seg sm">${opts.map(([v, t]) => `<button data-ed="${id}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  // ---------- 3D-Bearbeitung: Körperteil an der Figur antippen, Regler in Alltagssprache (Grenzen aus JOINT_ROM) ----------
  let mode3 = true, part = 'e', sliding = 0, warn3 = ''; try { mode3 = localStorage.getItem('ks.ed3d') !== '0'; } catch (e) { /* ohne Speicher */ }
  const exId = (preview.match(/data-ex="([^"]+)"/) || [])[1], memo = {}, RJ = JOINT_ROM, RAD = Math.PI / 180;
  const phase3 = () => (m.k && m.k.length ? Math.min(0.9999, keyTimes(m)[order().indexOf(pose)]) : pose === 'b' ? 1 : 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const turn = (v, ax, a) => add(add(mul(v, Math.cos(a)), mul(cross(ax, v), Math.sin(a))), mul(ax, dot(ax, v) * (1 - Math.cos(a))));
  const perp = (v, u) => { const w = sub(v, mul(u, dot(v, u))); return len(w) > 1e-3 ? nrm(w) : null; };
  const acosd = (x) => Math.acos(Math.max(-1, Math.min(1, x))) / RAD;
  /** Rumpf-Rahmen einer Haltung im Baukasten-Raum (x vorn, y unten, z seitlich). */
  const frame = (P, j = 'k') => frame3(P, j, D());
  const bendRef = (j, F, u) => (ARM(j) ? perp(F.fw, u) || F.up : perp(mul(F.fw, -1), u) || F.dn);
  /** Arm/Bein als Winkel: el = heben (0 = hängt), dir = Richtung (0 = vorn, 90 = zur Seite), bend = Ellbogen/Knie, rot = Unterarm/-schenkel schwenken. */
  const limbVals = (P, j) => { const L = joints3(m, P)[j], F = frame(P, j), out = mul(F.sd, SIDE(j)), u = nrm(sub(L.j, L.root)), f = nrm(sub(L.e, L.j)), hz = [dot(u, F.fw), dot(u, out)];
    const el = acosd(dot(u, F.dn)), bend = acosd(dot(u, f)), fd = perp(f, u), n0 = bendRef(j, F, u), sg = (ARM(j) ? -1 : 1) * SIDE(j);
    const v = { el, dir: Math.hypot(hz[0], hz[1]) > 0.06 ? Math.atan2(hz[1], hz[0]) / RAD : memo[j + 'dir'] ?? 0, bend, rot: fd && bend > 4 ? sg * Math.atan2(dot(cross(n0, fd), u), dot(n0, fd)) / RAD : memo[j + 'rot'] ?? 0 };
    memo[j + 'dir'] = v.dir; memo[j + 'rot'] = v.rot; return v; };
  const setLimb = (P, j, v) => { const d = D(), R = root3(P, j, d), F = frame(P, j), out = mul(F.sd, SIDE(j)), arm = ARM(j), end = LIMB[j][0], sg = (arm ? -1 : 1) * SIDE(j);
    const u = nrm(add(mul(F.dn, Math.cos(v.el * RAD)), mul(add(mul(F.fw, Math.cos(v.dir * RAD)), mul(out, Math.sin(v.dir * RAD))), Math.sin(v.el * RAD))));
    const n = turn(bendRef(j, F, u), u, sg * v.rot * RAD), f = add(mul(u, Math.cos(v.bend * RAD)), mul(n, Math.sin(v.bend * RAD)));
    const J = add(R, mul(u, arm ? d.a1 : d.l1)), E = add(J, mul(f, arm ? d.a2 : d.l2)); if (hasFloor(m)) { E[1] = Math.min(E[1], 90); J[1] = Math.min(J[1], 90); }
    P[end] = store(E, end, d); P[j] = store(J, j, d); memo[j + 'dir'] = v.dir; memo[j + 'rot'] = v.rot; fix(m, P, d); };
  const torsoVals = (P) => ({ lean: Math.atan2(P.s[0] - P.h[0], P.h[1] - P.s[1]) / RAD, hip: 90 - P.h[1], sb: P.sb || 0, ...Object.fromEntries(TURN.map((k) => [k, P[k] || 0])) });
  /** Arme mit dem Oberkörper mitdrehen: freie Hände und Ellbogen wandern um die Rumpfachse (aufgestützte Hände bleiben stehen). */
  const spin = (P, deg) => { const d = D(), a = deg * RAD * (d.tws || 1); if (!a) return; const up = frame3(P, 'k', d).up, o = [P.h[0], P.h[1], 0];
    for (const [end, j] of [['ha', 'e'], ['ha2', 'e2']]) { if (!P[end] || (hasFloor(m) && P[end][1] >= 88)) continue;
      const pe = add(o, turn(sub(pt3(P, end, d), o), up, a)), pj = P[j] ? add(o, turn(sub(hint3(P, j, d), o), up, a)) : null; P[end] = store(pe, end, d); if (pj) P[j] = store(pj, j, d); } };
  const setTorso = (P, v) => { const d = D(), T = Math.hypot(P.s[0] - P.h[0], P.s[1] - P.h[1]), h = [P.h[0], 90 - v.hip], s = [h[0] + T * Math.sin(v.lean * RAD), h[1] - T * Math.cos(v.lean * RAD)], dh = h[1] - P.h[1], ds = [s[0] - P.s[0], s[1] - P.s[1]];
    for (const k of ['ha', 'ha2', 'e', 'e2']) if (P[k] && !(hasFloor(m) && P[k][1] >= 88)) { P[k][0] = r1(P[k][0] + ds[0]); P[k][1] = r1(P[k][1] + ds[1]); }
    for (const k of ['k', 'k2']) if (P[k]) P[k][1] = r1(P[k][1] + dh / 2);
    P.h = [r1(h[0]), r1(h[1])]; P.s = [r1(s[0]), r1(s[1])]; if (v.sb) P.sb = Math.round(v.sb); else delete P.sb;
    const turned = (v.tw || 0) + (v.rt || 0) - (P.tw || 0) - (P.rt || 0); if (turned) { own('ha2'); spin(P, turned); }
    for (const k of TURN) if (k in v) { if (v[k]) P[k] = Math.round(v[k]); else delete P[k]; } fix(m, P, d); };
  /** Hüfte: das Bein kommt nur begrenzt hinter den Körper (Streckung) – Grad darüber. */
  const hipOver = (P) => { const J = joints3(m, P), F = frame(P, 'k'); let r = -90; for (const j of ['k', 'k2']) { const u = nrm(sub(J[j].j, J[j].root)), b = dot(u, F.fw); if (b < 0) r = Math.max(r, Math.asin(Math.min(1, -b)) / RAD - RJ.huefte.ext); } return r; };
  const SL = {
    arm: [['el', 'Arm heben', 0, RJ.schulter.flex], ['dir', 'Richtung: vor den Körper · nach vorn · zur Seite · nach hinten', -RJ.schulter.hadd, 90 + RJ.schulter.habd], ['bend', 'Ellbogen beugen', 0, RJ.ellbogen.flex], ['rot', 'Unterarm schwenken: innen · außen', -RJ.schulter.innen, RJ.schulter.aussen], ['wr', 'Handgelenk: strecken · beugen', -RJ.hand.ext, RJ.hand.flex], ['pr', 'Hand drehen: Handfläche unten · oben', -RJ.ellbogen.pro, RJ.ellbogen.sup]],
    leg: [['el', 'Bein heben', 0, RJ.huefte.flex], ['dir', 'Richtung: nach innen · nach vorn · zur Seite · nach hinten', -RJ.huefte.add, 180], ['bend', 'Knie beugen', 0, RJ.knie.flex], ['rot', 'Unterschenkel schwenken: innen · außen', -RJ.huefte.innen, RJ.huefte.aussen], ['fr', 'Fuß drehen: innen · außen', -RJ.huefte.innen, RJ.huefte.aussen]],
    torso: [['lean', 'Oberkörper: zurücklehnen · aufrecht · vorbeugen · liegen', -RJ.ws.ext, 180], ['hip', 'Hüfte: tiefer · höher', 3, 44], ['rt', 'Oberkörper drehen: gegen das Becken', -RJ.ws.rot, RJ.ws.rot], ['sb', 'Zur Seite neigen', -RJ.ws.seit, RJ.ws.seit], ['tw', 'Becken drehen: gegen die Füße', -45, 45], ['c', 'Rücken: Hohlkreuz · gerade · rund', -RJ.ws.ext, RJ.ws.flex], ['hr', 'Kopf drehen', -70, 70], ['hd', 'Kopf: heben · nicken', -40, 40], ['hs', 'Kopf zur Seite neigen', -35, 35]],
  };
  const kindOf = (pt) => (pt === 'torso' ? 'torso' : ARM(pt) ? 'arm' : 'leg');
  const vals3 = () => { const P = getP(); return part === 'torso' ? torsoVals(P) : { ...limbVals(P, part), wr: P.wr || 0, pr: P.pr || 0, fr: P.fr || 0 }; };
  const sideName = (j) => { const cv = host.querySelector('canvas.ed3'), near = cv && cv._pts ? cv._pts.near : 'l', left = (near === 'l') === !j.endsWith('2'); return left ? 'Linke' : 'Rechte'; };
  const partName = (pt) => (pt === 'torso' ? 'Rumpf' : !sep(BASE(pt)) ? (ARM(pt) ? 'Beide Arme' : 'Beide Beine') : `${sideName(pt)}${ARM(pt) ? 'r Arm' : 's Bein'}`);
  // ---------- v2.31 Bedienung: Zeilen mit − / + statt Schiebereglern (verstellen sich nicht beim Scrollen), feste Knopfleiste, „bleibt gleich“ ----------
  let big = null, more3 = opt.easy ? 0 : 1, holdT = 0, held = 0, old3 = false, tip3 = false; const info = new Set();
  try { old3 = localStorage.getItem('ks.edsl') === '1'; tip3 = !localStorage.getItem('ks.ed3tip'); } catch (e) { /* ohne Speicher */ }
  const STEP = (k) => (k === 'hip' ? 2 : 5), unit = (k) => (k === 'hip' ? '' : '°');
  const fixed = (pt) => (m.fix || []).includes(pt);
  /** Arm- bzw. Beinpaar: true = jede Seite einzeln, false = beide gleich (die zweite Seite folgt der ersten). */
  const sep = (b) => !!getP()[LIMB[b + '2'][0]];
  const parts3 = () => ['torso', 'e', ...(sep('e') ? ['e2'] : []), 'k', ...(sep('k') ? ['k2'] : [])];
  const allJ = () => JSON.stringify(poses(m));
  const putAll = (js) => { const A = JSON.parse(js); poses(m).forEach((P, i) => { for (const k of Object.keys(P)) delete P[k]; Object.assign(P, A[i]); }); };
  /** Beweglichkeit (v2.32): „normal“ oder „sehr beweglich“ – verschiebt die Grenzen, an denen Muskellänge und Kapsel bremsen. */
  let flexy = false; try { flexy = localStorage.getItem('ks.edflex') === '1'; } catch (e) { /* ohne Speicher */ }
  /** Zweigelenkiger Muskel: die Oberschenkel-Rückseite lässt die Hüfte bei gestrecktem Knie nur bis etwa 90° beugen (sehr beweglich: 125°); je Grad Kniebeugung ein halbes Grad mehr. Grad darüber. */
  const hamOver = (P) => { const J = joints3(m, P), F = frame(P, 'k'); let r = -90; for (const j of ['k', 'k2']) { const u = nrm(sub(J[j].j, J[j].root)), f = nrm(sub(J[j].e, J[j].j)); if (dot(u, F.fw) <= 0) continue; r = Math.max(r, acosd(dot(u, F.dn)) - (flexy ? 125 : 90) - 0.5 * acosd(dot(u, f))); } return r; };
  const worst = () => { let b = 0, r = 0, h = -90, hm = -90; for (const P of poses(m)) { b = Math.max(b, bendMax(P)); r = Math.max(r, reachMax(P)); h = Math.max(h, hipOver(P)); hm = Math.max(hm, hamOver(P)); } return [b, r, h, hm]; };
  const LIMS = () => [FLEX, GIRDLE + (flexy ? 10 : 0), TOL + (flexy ? 15 : 0), 0];
  /** true, wenn eine Grenze jetzt überschritten ist und es vorher nicht (so weit) war; lim3 merkt sich, welche. */
  let lim3 = -1; const worse = (w, w0) => { const L = LIMS(); lim3 = w.findIndex((x, i) => x > Math.max(L[i], w0[i] + 0.01)); return lim3 >= 0; };
  const HAMS = 'So weit dehnt sich die Rückseite der Oberschenkel nicht. Beuge die Knie etwas – oder stelle unten „Sehr beweglich“ ein.';
  // ---------- v2.32 Körper-Modell: Schwerpunkt, Stützfläche, Gleichgewicht (js/koerper.js) ----------
  let note3 = '', auto3 = true; try { auto3 = localStorage.getItem('ks.edbal') !== '0'; } catch (e) { /* ohne Speicher */ }
  /** Gleichgewicht einer Haltung im Baukasten-Raum. */
  const balOf = (P) => { const d = D(), sk = K.skel(P, joints3(m, P, d), d.U), env = K.envOf(m.p, sk, d.U); if (m.art === 'hang' && !env.grip) env.grip = sk.arms.map((a) => ({ p: a.e })); const b = K.balance(sk, env); b.sk = sk; b.env = env; b.grip = !!env.grip; b.tops = env.tops.length > 0; return b; };
  /** Höhe, in der die Figur im Stand „aufliegt“ (Knöchel über dem Boden) – Bezug für „Boden finden“. */
  const G0 = 0.018;
  const free = (P, k) => P[k] && !(hasFloor(m) && P[k][1] >= 88);
  /** Körper waagerecht verschieben: Füße und aufgestützte Hände bleiben stehen, die Beine gleichen aus. */
  const shiftX = (P, dx) => { for (const k of ['h', 's']) P[k][0] = r1(P[k][0] + dx); for (const k of ['ha', 'ha2', 'e', 'e2']) if (free(P, k)) P[k][0] = r1(P[k][0] + dx); for (const k of ['k', 'k2']) if (P[k]) P[k][0] = r1(P[k][0] + dx / 2); fix(m, P); };
  const dropY = (P, dy) => { for (const k of Object.keys(P)) if (Array.isArray(P[k])) P[k][1] = r1(Math.min(90, P[k][1] + dy)); fix(m, P); };
  /** Nach einer Änderung: kippt eine Haltung jetzt um (und vorher nicht), rückt die Hüfte von selbst über die Füße; hat sie den Boden verloren, wird sie aufgesetzt.
   *  Der Stand vor der Korrektur kommt als eigener Schritt in den Verlauf – „Rückgängig“ nimmt nur die Korrektur zurück. */
  const steady = (old) => { note3 = ''; if (!auto3 || ['sprung', 'schwung', 'wurf', 'hang'].includes(m.art)) return; const O = JSON.parse(old), before = allJ(), w0 = worst(), d = D(); let did = '';
    poses(m).forEach((P, i) => { if (JSON.stringify(P) === JSON.stringify(O[i])) return; let b = balOf(P); const b0 = balOf(O[i]), keep = JSON.stringify(P), back = () => { for (const k of Object.keys(P)) delete P[k]; Object.assign(P, JSON.parse(keep)); };
      const air = (x) => hasFloor(m) && !x.grip && !x.tops && x.state !== 'hang' && K.gap(x.sk) - G0 > 0.012;
      if (air(b) && !air(b0)) { for (let n = 0; n < 4 && air(b); n++) { dropY(P, (K.gap(b.sk) - G0) / d.U); b = balOf(P); } if (air(b)) { back(); b = balOf(P); } else did = 'Auf den Boden gesetzt'; }
      if (b.state === 'faellt' && b0.state !== 'faellt' && b.hull.length) { const mid = b.hull.reduce((s, q) => s + q[1], 0) / b.hull.length, k1 = JSON.stringify(P);
        for (let n = 0; n < 8 && b.margin < K.RAND + 0.004 && b.state !== 'luft'; n++) { const dz = mid - b.base[1]; shiftX(P, Math.sign(dz) * Math.max(0.6, Math.min(Math.abs(dz), K.RAND + 0.01 - b.margin) / d.U)); b = balOf(P); }
        if (b.state === 'faellt' || b.state === 'luft') { for (const k of Object.keys(P)) delete P[k]; Object.assign(P, JSON.parse(k1)); } else did = 'Gleichgewicht korrigiert'; } });
    if (did && allJ() === old) { note3 = ''; return 'fest'; }
    if (!did) return; if (worse(worst(), w0)) { putAll(before); return; }
    if (!held) { const after = allJ(); putAll(before); snap(); putAll(after); retool(); } note3 = did; };
  const balHtml = () => { const b = balOf(getP()), [t, c] = K.STATE[b.state]; return `<i class="${c}"></i><span>${note3 ? note3 : b.state === 'ok' || b.state === 'hang' || b.state === 'luft' ? t[0].toUpperCase() + t.slice(1) : t[0].toUpperCase() + t.slice(1) + ' – ' + b.why}</span>${note3 ? '<button class="chip" data-ed="undo">Rückgängig</button>' : ''}`; };
  // ---------- v2.34 Geräte in echten Maßen: Gerät an der Figur antippen (part = 'g:<id>'), nur seine Einstellungen erscheinen ----------
  const isG = (pt = part) => pt.startsWith('g:'), gprop = (id) => { const g = gearOf(id); return g && m.p.find((x) => x[0] === g.prop || (g.forms || []).includes(x[0])); };
  const gears3 = () => gearsOf(m).filter((id) => (gearOf(id).set || []).length && gprop(id));
  const cmY = (y) => Math.round((90 - y) * D().U * 100), cmX = (x) => Math.round(x * D().U * 100);
  const gearVal = (id, k) => { const p = gprop(id), g = gearOf(id);
    if (k === 'gewicht') return m.kg || 0; if (k === 'griff') return Math.round(2 * (m.a.ha[2] ?? D().sho) * 100); if (k === 'groesse') return Math.round(p[1] * 200); if (k === 'laenge') return cmX(p[3] || 20);
    if (k === 'hoehe') return ['ring', 'bar', 'bars', 'grip'].includes(g.prop) ? cmY(m.a.ha[1]) : cmY(p[2]); return cmX((g.prop === 'box' ? p[1] + (p[3] || 20) / 2 : p[1]) - m.a.h[0]); };
  /** Stelle eines Geräts im Baukasten-Raum [x, y] – für die Markierung und das Antippen. */
  const gearAt = (id) => { const p = gprop(id), g = gearOf(id); return g.prop === 'box' ? [p[1] + (p[3] || 20) / 2, p[2]] : g.prop === 'wall' ? [p[1] - 5.5, 50] : ['bandx', 'cable'].includes(g.prop) ? [p[1], p[2]] : [m.a.ha[0], m.a.ha[1]]; };
  const moveAll = (P, dx, dy) => { for (const k of Object.keys(P)) if (Array.isArray(P[k])) { P[k][0] = r1(P[k][0] + dx); P[k][1] = r1(P[k][1] + dy); } };
  /** Gerät verstellen; der Körper bleibt dran: Hände am Griff wandern mit (hängt/stützt die Figur daran, der ganze Körper), was auf Bank oder Box ruht, hebt und senkt sich mit ihr.
   *  Kommt die Figur nicht hinterher (Reichweite, Gelenkgrenze), wird nichts geändert → false. */
  const gearSet = (id, k, nv) => { const p = gprop(id), g = gearOf(id), d = D(), cur = gearVal(id, k), du = (nv - cur) / 100 / d.U; if (nv === cur) return false; const old = allJ(), oldP = JSON.stringify(m.p), w0 = worst(); let lost = false;
    if (k === 'gewicht') { if (nv > 0) m.kg = nv; else delete m.kg; return true; }
    if (k === 'griff') { for (const P of poses(m)) { for (const e of ['ha', 'ha2']) if (P[e]) P[e][2] = r2((P[e][2] ?? d.sho) + (nv - cur) / 200); fix(m, P, d); } }
    else if (k === 'groesse') p[1] = r2(nv / 200);
    else if (k === 'laenge') p[3] = r1(nv / 100 / d.U);
    else { const dx = k === 'abstand' ? du : 0, dy = k === 'hoehe' ? -du : 0, grip = ['bar', 'bars', 'grip', 'ring'].includes(g.prop), gx = m.a.ha[0], gy = m.a.ha[1];
      for (const P of poses(m)) { const b = balOf(P), want = [];
        if (grip) { const hs = ['ha', 'ha2'].filter((e) => P[e] && (g.prop === 'ring' || Math.hypot(P[e][0] - gx, P[e][1] - gy) < 5)); if (!hs.length) continue;
          if (!b.on.length || !b.on.some((x) => x === 'fuss' || x === 'knie' || x === 'po')) moveAll(P, dx, dy); else for (const e of hs) { P[e][0] = r1(P[e][0] + dx); P[e][1] = r1(P[e][1] + dy); }
          for (const e of hs) want.push([e, P[e].slice()]); }
        else if (g.prop === 'box') { const x0 = p[1], x1 = p[1] + (p[3] || 20), onB = (q, tol) => q && q[0] >= x0 - 4 && q[0] <= x1 + 4 && Math.abs(q[1] - p[2]) < tol;
          const seat = onB(P.h, 9) || onB(P.s, 9), feet = ['f', 'f2'].filter((e) => onB(P[e], 4)), hands = ['ha', 'ha2'].filter((e) => onB(P[e], 5)), allFeet = feet.length && !['f', 'f2'].some((e) => P[e] && !feet.includes(e));
          if (seat) { for (const e of ['h', 's', 'ha', 'ha2', 'e', 'e2', ...feet]) if (P[e] && (!['ha', 'ha2'].includes(e) || free(P, e) || hands.includes(e))) { P[e][0] = r1(P[e][0] + dx); P[e][1] = r1(P[e][1] + dy); } }
          else if (allFeet && !hands.length && !b.on.includes('hand')) moveAll(P, dx, dy);
          else for (const e of [...feet, ...hands]) { P[e][0] = r1(P[e][0] + dx); P[e][1] = r1(P[e][1] + dy); want.push([e, P[e].slice()]); } }
        fix(m, P, d); for (const [e, q] of want) if (Math.hypot(P[e][0] - q[0], P[e][1] - q[1]) > 0.6) lost = true; }
      if (g.prop === 'box' || g.prop === 'wall') { p[1] = r1(p[1] + dx); if (g.prop === 'box') p[2] = r1(Math.max(40, Math.min(88.5, p[2] + dy))); } else if (!grip) ancSet(p, p[1] + dx, p[2] + dy); sync(m); }
    if (lost || worse(worst(), w0)) { putAll(old); m.p = JSON.parse(oldP); warn3 = 'So weit kommt die Figur nicht mit – das Gerät bleibt, wo es ist. Stelle zuerst die Haltung um.'; return false; }
    warn3 = ''; return true; };
  const grow = (id, k) => { const [n, u, st] = GSET[k], v = gearVal(id, k); return `<div class="ed3r"><span>${n}</span><button class="ed3b" data-ed="gstep" data-v="${k}:-${st}" aria-label="${n} weniger">−</button><span class="ed3v"><b>${String(v).replace('.', ',')} ${u}</b></span><button class="ed3b" data-ed="gstep" data-v="${k}:${st}" aria-label="${n} mehr">+</button></div>`; };
  const gearRows = () => { const id = part.slice(2), g = gearOf(id), p = gprop(id), pk = g.prop === 'ball' ? p[2] || 'hand' : g.prop === 'roll' ? p[2] || 'thigh' : null;
    return g.set.map((k) => grow(id, k)).join('') + (pk && g.pos ? `<p class="edl">Wo?</p>${seg('gpos', g.pos.map(([q, t]) => [id + ':' + q, t]), id + ':' + pk)}` : '') + `<p class="hint edhint">${g.n} · Widerstand: ${RES[g.res]} · Kontakt: ${g.con.join(', ')}. Was am Gerät hängt oder darauf ruht, wandert beim Verstellen mit.</p>`; };
  const LIMIT = 'Weiter geht es an diesem Gelenk nicht – so beweglich ist der Körper dort nicht.';
  /** Schreibt Werte eines Körperteils in eine oder (bei „bleibt gleich“) alle Haltungen. v = { key: wert }. Über einer Gelenkgrenze wird alles zurückgenommen → false. */
  const setVals = (pt, v, every) => { const P = getP(), old = allJ(), w0 = worst(), L = every || fixed(pt) ? poses(m) : [P]; if (pt !== 'torso') own(LIMB[pt][0]);
    const base = pt === 'torso' ? torsoVals(P) : limbVals(P, pt), full = every || fixed(pt) ? { wr: P.wr || 0, pr: P.pr || 0, fr: P.fr || 0, ...v } : v;
    for (const k of ['wr', 'pr', 'fr']) if (k in full && (pt === 'torso' ? 0 : ARM(pt) ? k !== 'fr' : k === 'fr')) for (const Q of L) { if (full[k]) Q[k] = full[k]; else delete Q[k]; }
    if (every || Object.keys(v).some((k) => k in base)) { const t = { ...base, ...v }; for (const Q of L) { if (pt === 'torso') setTorso(Q, t); else setLimb(Q, pt, t); } }
    const bad = worse(worst(), w0), ham = lim3 === 3;
    let fest = false; if (bad) putAll(old); else fest = steady(old) === 'fest'; warn3 = bad ? (ham ? HAMS : LIMIT) : fest ? 'Weiter geht es so nicht – die Figur bleibt am Boden. Zum Abheben braucht es einen Sprung oder einen Griff.' : ''; return !bad && !fest; };
  /** Anzeige nach einer Änderung ohne Neuaufbau (Scroll-Position und gedrückter Knopf bleiben): Zahl, Hinweis, Aufleuchten am Anschlag. */
  const showVal = (key, ok) => { const v = vals3(); for (const el of host.querySelectorAll(`[data-ed-jv="${key}"]`)) el.textContent = Math.round(v[key]) + unit(key);
    const w = host.querySelector('#ed3warn'); if (w) w.textContent = warn3; const bl = host.querySelector('#ed3bal'); if (bl) bl.innerHTML = balHtml(); if (!ok) flash3(); };
  const flash3 = () => { const el = host.querySelector('.ed3dot'); if (!el) return; el.classList.remove('lim'); void el.offsetWidth; el.classList.add('lim'); };
  const stepVal = (v) => { const [key, dv] = v.split(':'), r = SL[kindOf(part)].find((x) => x[0] === key), cur = Math.round(vals3()[key]), nv = Math.max(r[2], Math.min(r[3], cur + +dv));
    if (nv === cur) { warn3 = LIMIT; showVal(key, false); return; } showVal(key, setVals(part, { [key]: nv })); emit(); };
  const stopHold = () => { clearTimeout(holdT); clearInterval(holdT); holdT = 0; };
  host.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-ed=jstep]'); stopHold(); held = 0; if (!b) return; const v = b.dataset.v;
    holdT = setTimeout(() => { held = 1; snap(); retool(); holdT = setInterval(() => stepVal(v), 110); }, 420); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) host.addEventListener(t, stopHold);
  const short = (t) => t.split(':')[0];
  const row3 = ([k, t], v) => `<div class="ed3r"><span>${short(t)}</span><button class="ed3b" data-ed="jstep" data-v="${k}:-${STEP(k)}" aria-label="${short(t)} weniger">−</button><button class="ed3v" data-ed="jopen" data-v="${k}" aria-label="${short(t)} genau einstellen"><b data-ed-jv="${k}">${Math.round(v[k])}${unit(k)}</b></button><button class="ed3b" data-ed="jstep" data-v="${k}:${STEP(k)}" aria-label="${short(t)} mehr">+</button></div>`;
  const range3 = ([k, t, a, b], v) => `<label class="fld ed3s">${t}: <b data-ed-jv="${k}">${Math.round(v[k])}${unit(k)}</b><input type="range" min="${a}" max="${b}" step="1" value="${Math.round(Math.max(a, Math.min(b, v[k])))}" data-ed-j="${k}"></label>`;
  const sliders3 = () => { if (isG()) return gearRows(); const v = vals3(), L = SL[kindOf(part)];
    if (old3) return L.map((r) => range3(r, v)).join('');
    if (big && L.some((r) => r[0] === big)) return `<div class="ed3big">${range3(L.find((r) => r[0] === big), v)}<button class="btn" data-ed="jdone">Fertig</button></div>`;
    return L.slice(0, more3 ? L.length : 3).map((r) => row3(r, v)).join('') + (L.length > 3 ? `<button class="chip edmore" data-ed="more3">${more3 ? 'Weniger' : 'Mehr'}</button>` : ''); };
  const bar3 = () => `${tools()}${part !== 'torso' && !isG() && sep(BASE(part)) ? '<button class="chip" data-ed="mirror3">⇄ Andere Seite gleich</button>' : ''}<button class="chip" data-ed="kmir">Spiegeln</button>${[['e', 'ha2', 'Arme'], ['k', 'f2', 'Beine']].map(([b, k, n]) => `<button class="chip ${sep(b) ? '' : 'on'}" data-ed="two" data-v="${k}">${n} ${sep(b) ? 'einzeln' : 'gleich'}</button>`).join('')}`;
  /** Erklärtext hinter dem ⓘ-Knopf (gleiche Form wie das „?“ der Begriffe): sichtbar erst nach dem Antippen. */
  const tip = (id, title, text) => `<p class="edl edh">${title}<button class="q" data-ed="info" data-v="${id}" aria-label="Erklärung zu ${title}">i</button></p>${info.has(id) ? `<p class="hint edhint">${text}</p>` : ''}`;
  const stage3 = () => { if (isG() && !gears3().includes(part.slice(2))) part = 'torso'; if (!isG() && part !== 'torso' && part.endsWith('2') && !sep(BASE(part))) part = BASE(part);
    return `<div class="ed3w"><div class="media anim fig"><canvas class="b3 ed3" data-ex="${exId}" data-live data-pick data-t="${phase3()}" width="8" height="8"></canvas><svg class="ed3ov" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points=""/><line/></svg><i class="ed3com"></i><i class="ed3dot ${fixed(part) ? 'lock' : ''}"></i>${part === 'torso' ? '<button class="ed3rot l" data-ed="jstep" data-v="rt:-15" aria-label="Oberkörper nach links drehen">⟲</button><button class="ed3rot r" data-ed="jstep" data-v="rt:15" aria-label="Oberkörper nach rechts drehen">⟳</button>' : ''}
      ${tip3 ? '<button class="ed3tip" data-ed="tipok"><b>So geht’s</b><span>Antippen = Körperteil auswählen</span><span>− und + = bewegen</span><span>Wischen = Figur drehen</span><i>Verstanden</i></button>' : ''}</div>
      <div class="ed3bal" id="ed3bal">${balHtml()}</div><div class="ed3mus" id="ed3mus">${musHtml()}</div><div class="edtools ed3bar">${bar3()}</div></div>
    ${tip('p3', 'Was willst du bewegen?', 'Tippe an der Figur an, was du bewegen willst – oder wähle es hier. Zum Drehen über die Figur wischen. Ein Tipp auf die Zahl öffnet einen großen Regler.')}
    <div class="chips ed3p">${parts3().map((pt) => `<button class="chip ${pt === part ? 'on' : ''}" data-ed="part" data-v="${pt}">${fixed(pt) ? '🔒 ' : ''}${partName(pt)}</button>`).join('')}${gears3().map((id) => `<button class="chip gear ${part === 'g:' + id ? 'on' : ''}" data-ed="part" data-v="g:${id}">${gearOf(id).n}</button>`).join('')}</div>
    <div id="ed3s">${sliders3()}</div><p class="lab warn" id="ed3warn">${warn3}</p>
    <div class="chips ed3o"><button class="chip ${fixed(part) ? 'on' : ''}" data-ed="fix3" ${isG() ? 'hidden' : ''}>${fixed(part) ? '🔒 Bleibt gleich' : '🔓 Bleibt gleich'}</button>${q3('fix3q', 'Bleibt gleich', 'Dieses Körperteil steht am Anfang, am Ende und in allen Schritten dazwischen gleich. Eine Änderung gilt dann überall.')}
      <button class="chip" data-ed="sl3">${old3 ? 'Neue Bedienung (− / +)' : 'Bisherige Regler'}</button>
      <button class="chip ${flexy ? 'on' : ''}" data-ed="flex3">Beweglichkeit: ${flexy ? 'sehr beweglich' : 'normal'}</button>${q3('flexq', 'Beweglichkeit')}
      <button class="chip ${auto3 ? 'on' : ''}" data-ed="bal3">Gleichgewicht ${auto3 ? 'hält die App' : 'nur anzeigen'}</button>${q3('balq', 'Gleichgewicht')}</div>${info.has('balq') ? '<p class="hint edhint">Der Punkt an der Figur ist der Schwerpunkt des Körpers, die Fläche am Boden die Standfläche. Grün: steht sicher. Gelb: nur mit Kraft oder Geschick zu halten. Rot: fällt um. Würde eine Änderung die Figur umwerfen, rückt die App die Hüfte von selbst über die Füße – „Rückgängig“ nimmt das zurück. Geschätzt aus Durchschnitts-Körpermaßen, kein Messwert.</p>' : ''}${info.has('fix3q') ? '<p class="hint edhint">Dieses Körperteil steht am Anfang, am Ende und in allen Schritten dazwischen gleich. Eine Änderung gilt dann überall. Praktisch z. B. für die Beine beim Bizeps-Curl.</p>' : ''}${info.has('flexq') ? '<p class="hint edhint">Muskeln, die über zwei Gelenke laufen, bremsen: Mit gestreckten Knien lässt die Rückseite der Oberschenkel die Hüfte nur bis etwa 90° beugen. „Sehr beweglich“ erlaubt mehr (Hüfte bis 125°, Bein weiter hinter den Körper, Arm weiter hinter die Schulter) – für Turnen, Yoga, Tanz. Richtwerte, kein Messwert.</p>' : ''}`; };
  // v2.35 Muskelmodell: Aktivierung je Muskel für die gewählte Haltung und über die ganze Wiederholung
  let mus3 = true, musMore = false, musR = null, musT = 0, musN = 0, musPrev = null, musNote = ''; try { mus3 = localStorage.getItem('ks.edmus') !== '0'; } catch (e) { /* ohne Speicher */ }
  const fullP = (P) => ({ ...m.a, ...P });
  const lerpP = (A, B, t) => { const o = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[k] ?? B[k], b = B[k] ?? A[k]; o[k] = Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => v + ((b[i] ?? v) - v) * t) : typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : t < 0.5 ? a : b; } return o; };
  const frameOf = (P) => { const b = balOf(P); return { sk: b.sk, opt: { env: b.env, kg: +m.kg || 0, rack: m.p.some((x) => x[0] === 'bar'), mass: +opt.mass || 0 } }; };
  const MUSN = 20;
  const musFrames = () => { const L = poses(m).map(fullP), F = [frameOf(fullP(getP()))]; for (let i = 0; i < MUSN; i++) { const x = i / (MUSN - 1) * (L.length - 1), j = Math.min(L.length - 2, Math.floor(x)); F.push(frameOf(lerpP(L[j], L[j + 1], x - j))); } return F; };
  const musMap = () => { const c = musR && musR.frames[0]; return mus3 && c && c.state === 'ok' ? Object.fromEntries(Object.entries(c.keys).filter(([, o]) => o.a > 0.04).map(([k, o]) => [k, Math.min(1, 0.12 + o.a)])) : null; };
  const musPaint = () => { const el = host.querySelector('#ed3mus'); if (el) el.innerHTML = musHtml(); if (BODY.setHeat) BODY.setHeat(exId, step === 2 && mode3 ? musMap() : null); };
  const musRun = () => { if (!mus3 || step !== 2 || !mode3 || !exId) { if (BODY.setHeat) BODY.setHeat(exId, null); return; } const id = ++musN; let F; try { F = musFrames(); } catch (e) { return; } muskeln(F).then((r) => { if (id !== musN || !r) return; musR = r; musPaint(); }); };
  function musSoon() { clearTimeout(musT); musT = setTimeout(musRun, 160); }
  const musBeat = setInterval(() => { if (!host.isConnected) { clearInterval(musBeat); if (BODY.setHeat) BODY.setHeat(exId, null); } else if (BODY.setHeat && step === 2 && mode3) BODY.setHeat(exId, musMap()); }, 1500);
  const musTip = () => { const top = Math.max(0, ...Object.entries(musR.peak).filter(([k]) => k !== 'schienbein' && k !== 'nacken').map(([, v]) => v)); return MU.vorschlag(Object.fromEntries(Object.entries(musR.peak).map(([k, v]) => [k, top > 0 ? v / top : 0]))); };
  const musHtml = () => {
    const nm = (k) => (MUSF[k] ? MUSF[k][0] : k), pc = (a) => Math.round(a * 100);
    const head = `<div class="ed3mh"><button class="chip ${mus3 ? 'on' : ''}" data-ed="mus3">Muskeln ${mus3 ? 'anzeigen' : 'aus'}</button>${q3('musq', 'Muskeln')}${mus3 && musR ? `<button class="chip" data-ed="musmore" aria-expanded="${musMore}">${musMore ? 'Weniger' : 'Verlauf & Vorschlag'}</button>` : ''}${musNote ? `<span>${musNote}</span><button class="chip" data-ed="musundo">Rückgängig</button>` : ''}</div>`;
    const why = info.has('musq') ? `<p class="hint edhint">Die App rechnet aus Haltung, Körpergewicht und Zusatzgewicht, wie stark jeder Muskel halten muss (100 % = alles, was er in dieser Länge kann). Balken = gewählte Haltung, Kurve = ganze Wiederholung. Gelb: der Muskel ist stark gedehnt. Rot: über 100 % – so nicht zu halten. Ein Rechenmodell mit Durchschnittswerten aus der Fachliteratur, keine Messung an dir; Schwung, Bänder und Kabelzüge zählen noch nicht mit.${musR ? ` Zuletzt gerechnet: ${musR.ms < 10 ? musR.ms.toFixed(1).replace('.', ',') : Math.round(musR.ms)} ms für ${musR.frames.length} Haltungen${musR.hier ? ' (ohne Hintergrund-Rechner)' : ''}.` : ''}</p>` : '';
    if (!mus3) return head + why;
    if (!musR) return head + why + '<p class="hint">Rechnet …</p>';
    const cur = musR.frames[0];
    if (cur.state === 'luft') return head + why + '<p class="hint">In der Luft hält kein Muskel gegen die Schwerkraft.</p>';
    const L = Object.entries(cur.keys).filter(([, o]) => o.a >= 0.03).sort((a, b) => b[1].a - a[1].a).slice(0, musMore ? 6 : 3);
    const rows = L.map(([k, o]) => `<div class="ed3mr ${o.a > 1 ? 'over' : o.l > 1.2 ? 'str' : ''}" data-mk="${k}"><span>${nm(k)}${o.l > 1.2 ? '<small>gedehnt</small>' : ''}</span><i><b style="width:${Math.min(100, pc(o.a))}%"></b></i><em>${pc(o.a)} %</em></div>`).join('');
    const over = L.some(([, o]) => o.a > 1) ? '<p class="hint ed3mo">Über 100 %: laut Rechnung mehr, als ein gut trainierter Muskel in dieser Haltung hält – Haltung prüfen, weniger Gewicht nehmen oder die Last näher an den Körper bringen.</p>' : '';
    const top = Object.entries(musR.peak).sort((a, b) => b[1] - a[1]).slice(0, 3).filter(([, v]) => v > 0.03), rep = musR.frames.slice(1), mx = Math.max(0.2, ...top.map(([, v]) => v)) * 1.08;
    const line = ([k], i) => `<polyline class="m${i}" points="${rep.map((f, j) => (j / (rep.length - 1) * 100).toFixed(1) + ',' + (38 - Math.min(mx, (f.keys[k] ? f.keys[k].a : 0)) / mx * 36).toFixed(1)).join(' ')}"/>`;
    const curve = top.length ? `<svg class="ed3mc" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${mx >= 1 ? `<line x1="0" x2="100" y1="${(38 - 36 / mx).toFixed(1)}" y2="${(38 - 36 / mx).toFixed(1)}"/>` : ''}${top.map(line).join('')}</svg><div class="ed3ml">${top.map(([k, v], i) => `<span><i class="m${i}"></i>${nm(k)} bis ${pc(v)} %</span>`).join('')}<span>Anfang → Ende</span></div>` : '';
    const v = musTip(), tipp = v.p.length ? `<div class="ed3mh"><span>Vorschlag: ${v.p.map(nm).join(', ')}${v.s.length ? ' · hilft: ' + v.s.map(nm).join(', ') : ''}</span>${opt.mus ? '<button class="chip" data-ed="musok">Muskeln übernehmen</button>' : ''}</div>` : '';
    return head + why + (rows || '<p class="hint">In dieser Haltung muss kaum ein Muskel arbeiten.</p>') + over + (musMore ? curve + tipp : '');
  };
  const q3 = (id, title) => `<button class="q" data-ed="info" data-v="${id}" aria-label="Erklärung zu ${title}">i</button>`;
  const upd3 = () => { const cv = host.querySelector('canvas.ed3'); if (cv) cv.dataset.t = phase3(); const s3 = host.querySelector('#ed3s'); if (s3 && !sliding) s3.innerHTML = sliders3(); };
  /** Angetipptes Körperteil: nächstes Glied zu den gemerkten Gelenk-Punkten des Bilds (data-pick in body.js). */
  const pick3 = (cv, x, y) => { const T = cv._pts; if (!T) return null; const q = T.p, n = T.near, f = n === 'l' ? 'r' : 'l';
    const seg2 = (a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(x - a[0] - vx * t, (y - a[1] - vy * t) / 1.5); };
    const chain = (...N) => Math.min(...N.slice(1).map((k, i) => seg2(q[N[i]], q[k])));
    const D3 = { torso: chain('pelvis', 'spine_03', 'Head') + 0.012, e: chain('upperarm_' + n, 'lowerarm_' + n, 'hand_' + n), e2: chain('upperarm_' + f, 'lowerarm_' + f, 'hand_' + f) + 0.004, k: chain('thigh_' + n, 'calf_' + n, 'foot_' + n), k2: chain('thigh_' + f, 'calf_' + f, 'foot_' + f) + 0.004 };
    const best = Object.keys(D3).sort((a, b) => D3[a] - D3[b])[0]; return D3[best] < 0.09 ? best : null; };
  const gscr = (T, id) => { const a = gearAt(id), U = D().U; return T.proj ? T.proj(0, (90 - a[1]) * U, a[0] * U) : [0.5, 0.5]; };
  /** Angetipptes Gerät: nächstes Gerät zum Tipp, wenn kein Körperteil getroffen ist (oder das Gerät deutlich näher liegt). */
  const pickG = (cv, x, y) => { const T = cv._pts; let best = null, bd = 0.07; if (!T || !T.proj) return null; for (const id of gears3()) { const s = gscr(T, id), dd = Math.hypot(x - s[0], (y - s[1]) / 1.5); if (dd < bd) { bd = dd; best = id; } } return best && [best, bd]; };
  let tap3 = null;
  host.addEventListener('pointerdown', (ev) => { const cv = ev.target.closest('canvas.ed3'); tap3 = cv ? [ev.clientX, ev.clientY] : null; });
  host.addEventListener('pointerup', (ev) => { const cv = ev.target.closest('canvas.ed3'); if (!cv || !tap3 || Math.hypot(ev.clientX - tap3[0], ev.clientY - tap3[1]) > 8) return; const r = cv.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height, pt = pick3(cv, px, py), pg = pickG(cv, px, py); if (pg && (!pt || pg[1] < 0.03)) { part = 'g:' + pg[0]; warn3 = ''; note3 = ''; big = null; full(); return; } if (pt) { part = pt.endsWith('2') && !sep(BASE(pt)) ? BASE(pt) : pt; warn3 = ''; big = null; full(); } });
  // Markierung am gewählten Körperteil (folgt der Figur beim Drehen)
  const dot3 = () => { const cv = host.querySelector('canvas.ed3'), el = host.querySelector('.ed3dot'); if (!host.isConnected) return; requestAnimationFrame(dot3); if (!cv || !el || !cv._pts) return; const T = cv._pts, sd = part.endsWith('2') ? (T.near === 'l' ? 'r' : 'l') : T.near, q = isG() ? gscr(T, part.slice(2)) : T.p[part === 'torso' ? 'spine_03' : (ARM(part) ? 'lowerarm_' : 'calf_') + sd]; el.style.left = q[0] * 100 + '%'; el.style.top = q[1] * 100 + '%'; el.style.opacity = 1; ov3(T); };
  /** Schwerpunkt (Punkt), Lot und Stützfläche am Boden ins Bild der Figur legen. Gerechnet wird nur, wenn sich die Haltung geändert hat. */
  let balK = '', balV = null;
  const ov3 = (T) => { const sv = host.querySelector('.ed3ov'), cm = host.querySelector('.ed3com'); if (!sv || !cm || !T.proj) return; const P = getP(), key = JSON.stringify(P) + JSON.stringify(m.p);
    if (key !== balK) { balK = key; balV = balOf(P); } const b = balV, sd = T.near === 'l' ? 1 : -1, pr = (q, h, l) => T.proj(q * sd, h, l), c = pr(...b.com), g = pr(b.com[0], b.gy, b.com[2]), cl = K.STATE[b.state][1];
    sv.setAttribute('class', 'ed3ov ' + cl); cm.className = 'ed3com ' + cl; cm.style.left = c[0] * 100 + '%'; cm.style.top = c[1] * 100 + '%'; cm.style.opacity = 1;
    sv.firstElementChild.setAttribute('points', b.hull.map((q) => { const s = pr(q[0], b.gy, q[1]); return (s[0] * 100).toFixed(1) + ',' + (s[1] * 100).toFixed(1); }).join(' '));
    const ln = sv.lastElementChild; ln.setAttribute('x1', c[0] * 100); ln.setAttribute('y1', c[1] * 100); ln.setAttribute('x2', g[0] * 100); ln.setAttribute('y2', g[1] * 100); };
  requestAnimationFrame(dot3);
  const kind = () => (m.art ? m.art : m.hold ? 'halten' : (m.k && m.k.length) || seqUI ? 'ablauf' : 'hin');
  const speed = () => (kind() === 'ablauf' ? spd : m.dur ? (m.dur >= 4 ? 0 : m.dur <= 2 ? 2 : 1) : 1);
  // ---------- Ablauf: Haltungen als Kacheln (Start, Schritte, Ende) ----------
  const clone = (o) => JSON.parse(JSON.stringify(o));
  /** Dauer eines Ablaufs aus Zahl und Länge der Abschnitte; ohne Kreis läuft er hin und wieder zurück. */
  const seqDur = () => { const n = (m.k ? m.k.length : 0) + 1, tot = (m.kd || Array(n).fill(1)).reduce((x, y) => x + y, 0); return r1(Math.max(1.6, Math.min(16, tot * (m.loop ? 0.85 : 2) * [1.5, 1, 0.65][spd]))); };
  const seqFix = () => { if (m.k && !m.k.length) delete m.k; const n = (m.k ? m.k.length : 0) + 1; if (m.kd && (m.kd.length !== n || m.kd.every((x) => x === 1))) delete m.kd; if (m.loop) m.b = clone(m.a); if (!getP()) pose = 'a'; if (m.k || m.loop) m.dur = seqDur(); };
  /** Alle Haltungen haben dieselben Punkte: ist irgendwo die zweite Seite getrennt, dann überall. */
  const harmon = () => { const d = D(); for (const [e, j] of [['ha2', 'e2'], ['f2', 'k2']]) if (poses(m).some((P) => P[e])) for (const P of poses(m)) if (!P[e]) { P[e] = P[BASE(e)].slice(); if (P[BASE(j)]) P[j] = P[BASE(j)].slice(); else delete P[j]; } rehint(m, d); };
  /** Neue Haltung dorthin schieben, wo die Figur gerade steht (Füße am Boden bleiben am selben Fleck, sonst die Hüfte). */
  const align = (L, ref) => { const fx = (P) => { const f = ['f', 'f2'].filter((k) => P[k] && P[k][1] >= 88).map((k) => P[k][0]); return f.length ? f.reduce((x, y) => x + y, 0) / f.length : null; }, a = fx(L[0]), b = fx(ref), dx = a != null && b != null ? b - a : ref.h[0] - L[0].h[0];
    for (const P of L) for (const k in P) if (Array.isArray(P[k])) P[k][0] = r1(P[k][0] + dx); };
  const tilt = (P) => Math.abs(Math.atan2(P.s[0] - P.h[0], P.h[1] - P.s[1])) * 180 / Math.PI;
  const LBL = (k, i) => (k === 'a' ? 'Start' : k === 'b' ? (m.loop ? 'wie Start' : 'Ende') : 'Schritt ' + (i + 1));
  const mini = (P) => { const J = joints({ a: P, b: {}, p: [] }, 0), pts = [J.h, J.s, J.head, ...J.arm, ...J.arm2, ...J.leg, ...J.leg2], x0 = Math.min(...pts.map((q) => q[0])) - 8, x1 = Math.max(...pts.map((q) => q[0])) + 8, y0 = Math.min(...pts.map((q) => q[1])) - 9, w = Math.max(x1 - x0, 96 - y0), ln = (r, l) => `M${r[0].toFixed(0)} ${r[1].toFixed(0)}L${l[0][0].toFixed(0)} ${l[0][1].toFixed(0)}L${l[1][0].toFixed(0)} ${l[1][1].toFixed(0)}`;
    return `<svg viewBox="${((x0 + x1 - w) / 2).toFixed(0)} ${(96 - w).toFixed(0)} ${w.toFixed(0)} ${w.toFixed(0)}"><path d="${ln(J.s, J.arm2)}${ln(J.h, J.leg2)}" opacity=".45"/><path d="M${J.h[0].toFixed(0)} ${J.h[1].toFixed(0)}L${J.s[0].toFixed(0)} ${J.s[1].toFixed(0)}${ln(J.s, J.arm)}${ln(J.h, J.leg)}"/><circle cx="${J.head[0].toFixed(0)}" cy="${J.head[1].toFixed(0)}" r="5.5"/></svg>`; };
  const tiles = () => `<div class="edtl">${order().map((k, i) => `<button class="edtile ${k === pose ? 'on' : ''}${k === 'b' && m.loop ? ' lock' : ''}" data-ed="pose" data-v="${k}">${mini(getP(k))}<b>${LBL(k, i)}</b></button>`).join('')}</div>`;
  const pickRes = () => { const w = q.trim().toLowerCase(); if (!w) return '<p class="hint">Tippe einen Begriff ein oder wähle oben ein Stichwort.</p>';
    const L = tplList().filter(([, n]) => n.toLowerCase().includes(w)); if (!L.length) return '<p class="hint">Nichts gefunden. Versuch ein anderes Wort.</p>';
    return L.slice(0, 10).map(([k, n]) => (pick.mode === 'app' ? `<button data-ed="kpick" data-v="${k}:x">${n}</button>` : `<div class="edpk"><span>${n}</span><button data-ed="kpick" data-v="${k}:a">Start</button><button data-ed="kpick" data-v="${k}:b">Ende</button></div>`)).join('') + (L.length > 10 ? `<p class="hint">… und ${L.length - 10} weitere – tippe genauer.</p>` : ''); };
  const flow = () => { const o = order(), i = o.indexOf(pose), isK = pose[0] === 'k', kd = m.kd || [];
    if (pick) return `<div class="edpick"><p class="edl">${pick.mode === 'app' ? 'Welche Übung soll danach kommen?' : pick.mode === 'set' ? `Vorlage für „${LBL(pose, i)}“: Start oder Ende welcher Übung?` : 'Neuer Schritt: Start oder Ende welcher Übung?'}</p>
      <input class="edq" type="search" placeholder="z. B. Kniebeuge, Liegestütz, Brücke" value="${q.replace(/"/g, '&quot;')}" data-ed-q>
      <div class="chips">${QUICK.map((w) => `<button class="chip" data-ed="qw" data-v="${w}">${w}</button>`).join('')}</div>
      <div id="ed_tpl" class="edtpl">${pickRes()}</div><button class="chip" data-ed="kcancel">Abbrechen</button></div>`;
    return `<div class="edtools">${tools()}</div>${tip('seq', 'Ablauf', 'Ein Ablauf geht durch mehrere Haltungen. Tippe eine Kachel an, um sie zu ändern – die Figur stellst du unter „Haltung“ ein.')}${tiles()}
      <div class="chips"><button class="chip on" data-ed="kadd">＋ Schritt aus Vorlage</button><button class="chip" data-ed="kapp">＋ Übung anhängen</button>${opt.capture ? '<button class="chip" data-ed="kcam">📹 Schritt aufnehmen</button>' : ''}</div>
      <p class="edl">${LBL(pose, i)}</p><div class="chips">${pose === 'b' && m.loop ? '' : '<button class="chip" data-ed="kset">Vorlage</button><button class="chip" data-ed="kmir">Spiegeln</button>'}<button class="chip" data-ed="kdup">Kopie danach</button>${isK ? `<button class="chip" data-ed="kmv" data-v="-1" ${i > 1 ? '' : 'disabled'}>◀</button><button class="chip" data-ed="kmv" data-v="1" ${i < o.length - 2 ? '' : 'disabled'}>▶</button><button class="chip" data-ed="kdel">Löschen</button>` : ''}</div>
      ${i > 0 ? `<p class="edl">Weg hierher</p>${seg('kdur', [[0.6, 'Schnell'], [1, 'Normal'], [1.8, 'Langsam']], kd[i - 1] || 1)}` : ''}
      <div class="chips"><button class="chip ${m.loop ? 'on' : ''}" data-ed="kloop">Kreis: am Ende direkt wieder von vorn</button></div>`; };
  const latVal = (P, k, d) => (LIMB[k] ? SIDE(k) * joints3(m, P, d)[k].j[2] * d.U : latOf(P, k, d));
  const lat = () => {
    if (!NAME[sel] || sel === 'h' || sel === 's' || sel === 'anc') return '';
    const d = D(), cm = Math.round(latVal(getP(), sel, d) * 100);
    return `<label class="fld">Abstand zur Körpermitte (${NAME[sel]}): <b id="ed_latv">${cm} cm</b><input type="range" min="-30" max="90" step="1" value="${cm}" data-ed-r="lat"></label>`;
  };
  const tplRes = () => {
    if (step === 3 && pick) return pickRes();
    const w = q.trim().toLowerCase(); if (!w) return '<p class="hint">Tippe einen Begriff ein oder wähle oben ein Stichwort.</p>';
    const L = tplList().filter(([, n]) => n.toLowerCase().includes(w));
    return L.length ? L.slice(0, 12).map(([k, n]) => `<button class="${k === tplKey ? 'on' : ''}" data-ed="tpl" data-v="${k}">${n}${k === tplKey ? ' ✓' : ''}</button>`).join('') + (L.length > 12 ? `<p class="hint">… und ${L.length - 12} weitere – tippe genauer.</p>` : '') : '<p class="hint">Nichts gefunden. Versuch ein anderes Wort – oder geh einfach weiter und stell die Figur selbst ein.</p>';
  };
  const nav = () => `<div class="edsteps">${STEPS.map((t, i) => `<button data-ed="step" data-v="${i}" class="${i === step ? 'on' : ''}"><i>${i + 1}</i>${t}</button>`).join('')}</div>`;
  const next = () => (step < 3 ? `<button class="btn ednext" data-ed="step" data-v="${step + 1}">Weiter: ${STEPS[step + 1]} ›</button>` : '<p class="hint edfin">Fertig? Dann unten speichern. Du kannst jederzeit zu einem Schritt zurück.</p>');
  const tools = () => `<button class="chip" data-ed="undo" ${hist.length ? '' : 'disabled'}>↶ Rückgängig</button><button class="chip" data-ed="redo" ${redo.length ? '' : 'disabled'}>↷ Wiederholen</button>`;
  const stageBox = () => `<div class="edtools">${tools()}</div><div class="edwrap"><svg class="figure edstage" viewBox="${VB.join(' ')}">${stage()}</svg></div>`;
  const ancBox = () => {
    const p = anc(); if (!p) return '';
    return `<div class="edanc"><h3>${p[0] === 'cable' ? 'Höhe der Rolle' : 'Wo ist das Band befestigt?'}${q3('anc', 'Befestigung')}</h3>
      ${seg('anch', ANCH.map((a, i) => [i, a[0]]), ancH(p))}
      ${seg('ancs', [['f', 'Vor dir'], ['b', 'Hinter dir']], p[1] >= m.a.h[0] ? 'f' : 'b')}
      ${info.has('anc') ? '<p class="hint edhint">Oder zieh die Raute im Bild genau dorthin, wo es bei dir hängt.</p>' : ''}</div>`;
  };
  // Position eines Geräts (Ball: Hände/Wand/unter dem Po/unter den Füßen, Rolle: Körperstelle) und was es ist (Widerstand, Kontakt)
  const posBox = () => gearsOf(m).map((id) => { const g = gearOf(id), p = m.p.find((x) => x[0] === g.prop); if (!p || g.prop === 'floor') return '';
    const pk = g.prop === 'ball' ? p[2] || 'hand' : g.prop === 'roll' ? p[2] || 'thigh' : null, pos = pk && g.pos ? `<h3>${g.n}: Wo?</h3>${seg('gpos', g.pos.map(([k, t]) => [id + ':' + k, t]), id + ':' + (g.prop === 'ball' && pk === 'hand' && m.p.some((x) => x[0] === 'wall') ? 'wall' : pk))}` : '';
    return `<div class="edgear">${pos}<p class="hint"><b>${g.n}</b> · Widerstand: ${RES[g.res]} · Kontakt: ${g.con.join(', ')}${g.prop !== g.id && !['mat'].includes(g.id) ? ' · wird als ähnliche Form gezeigt' : ''}</p></div>`; }).join('');
  // ---------- Text → Übung (js/spec.js): feste Regeln, zeigt ehrlich, was erkannt wurde und was nicht ----------
  let specTx = '', specR = null;
  const hesc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const specBox = () => (specR ? `<div class="edspecr"><b>Das habe ich verstanden</b>${specR.found.map(([t, v]) => `<p><span>${t}</span>${v ? hesc(v) : '<i>nicht erkannt</i>'}</p>`).join('')}
      ${specR.miss.length ? `<p class="miss"><span>Nicht erkannt</span>${specR.miss.map(hesc).join(', ')}</p>` : ''}
      ${specR.side && specR.side !== 'beide' ? `<p class="hint">Die Seite stellst du unter „Haltung“ ein – dort lässt sich jeder Arm und jedes Bein einzeln bewegen.</p>` : ''}
      ${specR.start && specR.moves.length ? `<p class="hint">Die Starthaltung kommt aus der Vorlage. Weicht sie von deiner ab, stelle sie unter „Haltung“ ein.</p>` : ''}
      ${tip('spec', 'Wie wurde das erkannt?', 'Ich arbeite mit festen Stichwörtern, nicht mit künstlicher Intelligenz. Sieh dir die Figur oben an und passe sie in den nächsten Schritten an.')}
      <button class="btn" data-ed="step" data-v="2">Weiter: Haltung anpassen</button></div>` : '');
  /** Löst eine Baukasten-Aktion aus, als wäre der Knopf getippt worden – so nutzt der Text-Weg genau dieselben Wege wie die Hand. */
  const run = (ed, v) => { const b = document.createElement('button'); b.dataset.ed = ed; if (v != null) b.dataset.v = v; b.hidden = true; body.appendChild(b); b.click(); b.remove(); };
  const content0 = () => {
    if (step === 0) return `${opt.capture ? `<button class="btn edcam" data-ed="cam">📹 Mich aufnehmen<small>Mach die Übung vor der Kamera – daraus entsteht die Figur</small></button><p class="edor">oder</p>` : ''}${tip('tpl', 'Vorlage suchen', 'Such dir eine ähnliche Übung als Ausgangspunkt. Danach passt du sie an.')}
      <input class="edq" type="search" placeholder="z. B. Kniebeuge, Rudern, Brücke" value="${q.replace(/"/g, '&quot;')}" data-ed-q>
      <div class="chips">${QUICK.map((w) => `<button class="chip" data-ed="qw" data-v="${w}">${w}</button>`).join('')}</div>
      <div id="ed_tpl" class="edtpl">${tplRes()}</div>
      <p class="edor">oder</p><p class="edl">Beschreibe die Übung in eigenen Worten</p>
      <textarea class="edspec" rows="3" data-ed-spec placeholder="z. B. Band auf Brusthöhe befestigt, im Stehen mit dem rechten Arm rudern">${hesc(specTx)}</textarea>
      <button class="btn ghost" data-ed="spec">Aus dem Text bauen</button>${specBox()}`;
    if (step === 1) { const has = gearsOf(m); return `${tip('gear', 'Gerät wählen', 'Was brauchst du für die Übung? Tippe an, was dazugehört.')}${stageBox()}${ancBox()}
${posBox()}
      ${GEAR.map(([t, L]) => `<h3>${t}</h3><div class="chips">${L.map(([g, n]) => `<button class="chip ${has.includes(g) ? 'on' : ''}" data-ed="gear" data-v="${g}">${n}</button>`).join('')}</div>`).join('')}`; }
    if (step === 2) return `${note ? `<p class="ednote">${note}</p>` : ''}${m.k && m.k.length ? tiles() : seg('pose', [['a', '① Start'], ['b', '② Ende']], pose)}
      ${mode3 && exId ? stage3() + `<button class="chip edmore" data-ed="emode" data-v="2d">Bisheriger Baukasten (2D)</button>` : stageBox() + twoD() + (exId ? `<button class="chip edmore" data-ed="emode" data-v="3d">Zur 3D-Bearbeitung</button>` : '')}`; };
  const twoD = () => `
      ${tip('p2', 'Punkte ziehen', `${pose[0] === 'k' ? 'Zieh die Punkte für diesen Schritt. Die blasse Figur ist der Schritt davor.' : `Zieh die Punkte dorthin, wo ${pose === 'a' ? 'die Bewegung beginnt' : 'sie endet'}. Die blasse Figur ist die ${pose === 'a' ? 'Endhaltung' : m.k && m.k.length ? 'Haltung davor' : 'Starthaltung'}.`}`)}
      <p class="edl">Blick</p>${seg('v2', VIEWS, vw)}
      ${pose[0] === 'k' ? '' : `<div class="row"><button class="btn ghost" data-ed="copy">${pose === 'a' ? 'Ende = Start' : 'Start = Ende'}</button><button class="btn ghost" data-ed="swap">Start ↔ Ende</button></div>`}
      <div id="ed_lat">${lat()}</div>
      <button class="chip edmore" data-ed="more">${more ? '▾ Weniger' : '▸ Mehr Einstellungen'}</button>
      ${more ? `<p class="hint">${HINT[vw]}</p><div class="chips">
        <button class="chip ${m.a.ha2 ? 'on' : ''}" data-ed="two" data-v="ha2">Arme getrennt</button>
        <button class="chip ${m.a.f2 ? 'on' : ''}" data-ed="two" data-v="f2">Beine getrennt</button>
        <button class="chip" data-ed="flip" data-v="k">Knie andersrum</button>
        <button class="chip" data-ed="flip" data-v="e">Ellbogen andersrum</button></div>` : ''}`;
  // ---------- v2.32 Bewegungsarten mit eigener Bahn: nur die Eckhaltungen wählen, den Weg rechnet die App ----------
  const KINDS = [['hin', 'Hin und zurück', '<path d="M4 9h13M13 5l4 4-4 4M20 17H7M11 13l-4 4 4 4"/>'], ['halten', 'Halten', '<path d="M8 5v14M16 5v14"/>'], ['ablauf', 'Ablauf', '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>'], ['sprung', 'Springen', '<path d="M3 20c3-18 15-18 18 0"/><path d="M17 15l4 5-6 1"/>'], ['schwung', 'Schwingen', '<path d="M12 3L6 17"/><circle cx="5.5" cy="18.5" r="2.5"/><path d="M11 21c4 0 7-2 8-5"/>'], ['wurf', 'Werfen', '<circle cx="18" cy="6" r="3"/><path d="M3 20c2-6 6-10 11-12"/>'], ['hang', 'Hängen', '<path d="M3 4h18M9 4v6M15 4v6"/><circle cx="12" cy="13" r="2.5"/><path d="M12 15.5V21"/>'], ['lauf', 'Laufen', '<circle cx="14" cy="5" r="2"/><path d="M13 8l-3 5 4 2-1 6M10 13l-4 1M14 10l4 2"/>']];
  const PIV = { s: ['Schulter (Arm)', 0.65], h: ['Hüfte (Bein)', 0.9], g: ['Griff (ganzer Körper)', 1.25] };
  const mirP = (P) => { const Q = clone(P); for (const [x, y] of [['ha', 'ha2'], ['e', 'e2'], ['f', 'f2'], ['k', 'k2']]) { if (P[y]) Q[x] = clone(P[y]); else delete Q[x]; if (P[x]) Q[y] = clone(P[x]); else delete Q[y]; } return Q; };
  /** Laufen: aus den zwei gewählten Haltungen wird ein Schritt-Kreis – dieselben Haltungen folgen mit vertauschten Seiten. */
  const lauf = () => { if (m.art !== 'lauf') return; m.k = [clone(m.b), mirP(m.a), mirP(m.b)]; m.loop = 1; delete m.kd; };
  const artBox = () => { const a = m.art, cm = Math.round((m.fly || 10) * D().U * 100);
    if (a === 'sprung') return `<div class="ed3r"><span>Sprunghöhe</span><button class="ed3b" data-ed="fly" data-v="-2" aria-label="niedriger">−</button><span class="ed3v"><b>${cm} cm</b></span><button class="ed3b" data-ed="fly" data-v="2" aria-label="höher">+</button></div><p class="hint edhint">Start = Hocke am Boden, Ende = gestreckt beim Absprung. Flug und Landung rechnet die App (Wurfparabel, hier ${(2 * Math.sqrt(2 * cm / 100 / 9.81)).toFixed(2)} s in der Luft).</p>`;
    if (a === 'schwung') return `<p class="edl">Drehpunkt</p>${seg('piv', Object.entries(PIV).map(([k, v]) => [k, v[0]]), m.sw || 's')}<p class="hint edhint">Start und Ende sind die beiden Umkehrpunkte. Dazwischen pendelt die Figur – unten am schnellsten. Das Tempo ergibt sich aus der Pendellänge (${(m.dur || 1.6).toFixed(1)} s je Schwung).</p>`;
    if (a === 'wurf') return '<p class="hint edhint">Start = ausgeholt, Ende = Arm gestreckt beim Loslassen. Kugelhantel, Kurzhantel oder Ball verlassen dort die Hand und fliegen in Richtung der Handbewegung.</p>';
    if (a === 'hang') return '<p class="hint edhint">Die Hände gelten als fest am Griff – die Figur darf vom Boden abheben. Wähle im Schritt „Gerät“ am besten eine Stange oder Ringe.</p>';
    if (a === 'lauf') return '<p class="hint edhint">Start = ein Bein vorn, Ende = Abdruck. Die App hängt dieselben Haltungen mit vertauschten Seiten an – so entsteht ein Schritt-Kreis. Stelle dafür „Beine einzeln“ (und Arme) ein.</p>';
    return ''; };
  const content = () => { const c = content0(); return c == null ? `<p class="edl">Art der Übung</p><div class="edkind">${KINDS.map(([v, t, ic]) => `<button data-ed="kind" data-v="${v}" class="${v === kind() ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span>${t}</span></button>`).join('')}</div>${kind() === 'ablauf' ? flow() : ''}${artBox()}${['sprung', 'schwung'].includes(kind()) ? '' : `<p class="edl">Tempo</p>${seg('speed', Object.entries(SPEED).map(([k, v]) => [k, v[0]]), speed())}`}` : c; };
  const panel = () => `${nav()}${content()}${next()}`;
  const svg = () => host.querySelector('.edstage');
  const draw = () => { const sv = svg(); if (!sv) return upd3(); sv.innerHTML = stage(); const l = host.querySelector('#ed_lat'); if (l) l.innerHTML = lat(); };
  const retool = () => { const t = host.querySelector('.edtools'); if (t) t.innerHTML = t.classList.contains('ed3bar') ? bar3() : tools(); };
  host.innerHTML = `${preview ? `<div class="edprev">${preview}</div>` : ''}<div class="edbody"></div>`;
  const body = host.querySelector('.edbody'), full = () => { host.classList.toggle('ed3on', step === 2 && mode3 && !!exId); body.innerHTML = panel(); musSoon(); };
  const pt = (ev) => { const r = svg().getBoundingClientRect(); return [VB[0] + (ev.clientX - r.left) / r.width * VB[2], VB[1] + (ev.clientY - r.top) / r.height * VB[3]]; };
  // zweite Seite (Arm/Bein) beim ersten Anfassen eigenständig machen
  const own = (k) => { if (!k.endsWith('2') || getP()[k]) return; const [e, j] = ARM(k) ? ['ha2', 'e2'] : ['f2', 'k2'], d = D(); for (const P of poses(m)) { P[e] = store(pt3(P, e, d), e, d); P[j] = store(hint3(P, j, d), j, d); } };
  const move = (k, q) => {
    const P = getP(), d = D();
    if (k === 'anc') { const p = anc(), n = unV(q, anc3(p)); ancSet(p, n[0], n[1]); if (p[0] === 'bandx') p[3] = r2(n[2] * d.U); return; }
    if (k === 'h') {
      const top = vw === 'top', dx = vw === 'side' ? q[0] - P.h[0] : top ? (100 - q[1]) - P.h[0] : 0, dy = top ? 0 : q[1] - P.h[1];
      P.h = [P.h[0] + dx, P.h[1] + dy]; P.s = [P.s[0] + dx, P.s[1] + dy];
    } else if (k === 's') P.s = q;
    else if (LIMB[k] || JOF[k]) {
      // Gelenke einzeln: Ellbogen/Knie dreht nur Oberarm/Oberschenkel um Schulter/Hüfte (Unterarm/Unterschenkel behält seine Richtung),
      // Hand/Fuß dreht nur Unterarm/Unterschenkel um Ellbogen/Knie (Ellbogen/Knie bleibt stehen)
      const j = LIMB[k] ? k : JOF[k], end = LIMB[j][0], L = joints3(m, P, d)[j], arm = ARM(j), l2 = arm ? d.a2 : d.l2;
      const fl = hasFloor(m), low = 90 - (arm ? 0.045 / d.U : d.foot);
      let el = L.j, aim;
      if (LIMB[k]) {
        // in der Bildebene um Schulter/Hüfte drehen: die verdeckte Richtung bleibt, damit bleibt die Länge des Oberarms gleich
        const r = V(L.root), jo = V(L.j), an = Math.atan2(q[1] - r[1], q[0] - r[0]) - Math.atan2(jo[1] - r[1], jo[0] - r[0]), c = Math.cos(an), sn = Math.sin(an);
        el = unV([r[0] + (jo[0] - r[0]) * c - (jo[1] - r[1]) * sn, r[1] + (jo[0] - r[0]) * sn + (jo[1] - r[1]) * c], L.j);
        aim = add(el, sub(L.e, L.j));
      } else { aim = unV(q, L.end); if (fl && aim[1] >= 88) aim[1] = low; }
      let w = add(el, mul(nrm(sub(aim, el)), l2)), tip = w;
      if (fl && w[1] > low && low - el[1] <= l2) {
        // Hand/Fuß kommt auf den Boden: Handgelenk/Knöchel auf Bodenhöhe, Richtung nach vorne/seitlich bleibt
        const h = Math.sqrt(Math.max(0, l2 * l2 - (low - el[1]) ** 2)), hz = [w[0] - el[0], 0, w[2] - el[2]], hd = len(hz) > 1e-6 ? nrm(hz) : [1, 0, 0];
        w = [el[0] + hd[0] * h, low, el[2] + hd[2] * h]; tip = [w[0], 90, w[2]];
      } else if (fl && w[1] >= 88) tip = [w[0], 87.9, w[2]];
      const old = [P[end], P[j]];
      P[end] = store(tip, end, d); P[j] = store(el, j, d); fix(m, P, d);
      // ganz gestreckt kann die Gelenk-Lösung Ellbogen/Knie nicht halten: diesen Schritt auslassen statt das Gelenk wandern zu lassen
      if (len(sub(joints3(m, P, d)[j].j, el)) > 0.5) { P[end] = old[0]; P[j] = old[1]; fix(m, P, d); }
      return;
    } else P[k] = store(unV(q, pt3(P, k, d)), k, d);
    fix(m, P, d);
  };
  host.addEventListener('pointerdown', (ev) => {
    if (!ev.target.closest('.edstage')) return;
    const p = pt(ev), P = getP(), J = joints3(m, P);
    // immer den nächstgelegenen Punkt nehmen (bei Gleichstand Hand/Fuß vor Rumpf, vordere Seite vor der hinteren)
    let k = null, best = 15; for (const q of keys()) { const c = spot(q, P, J), dd = Math.hypot(c[0] - p[0], c[1] - p[1]) - (LIMB[q] || q === 'h' || q === 's' ? 0 : 0.6) - (q.endsWith('2') ? 0 : 0.2); if (dd <= best) { best = dd; k = q; } }
    const ap = anc(); if (ap) { const c = V(anc3(ap)); if (Math.hypot(c[0] - p[0], c[1] - p[1]) - 0.5 <= best) k = 'anc'; }
    if (!k) return;
    snap(); if (k !== 'anc') own(k); const c = k === 'anc' ? V(anc3(ap)) : spot(k, getP(), joints3(m, getP())); ev.preventDefault(); sel = k; drag = { k, off: [c[0] - p[0], c[1] - p[1]] }; svg().setPointerCapture(ev.pointerId); draw();
  });
  // Gelenk-Anschlag: Ellbogen und Knie lassen sich nicht weiter als FLEX Grad beugen – der Schritt wird dann nicht übernommen
  const bendMax = (P) => { const J = joints3(m, P); let b = 0; for (const j of ['e', 'e2', 'k', 'k2']) { const L = J[j], u = nrm(sub(L.j, L.root)), f = nrm(sub(L.e, L.j)); b = Math.max(b, Math.acos(Math.max(-1, Math.min(1, dot(u, f)))) * 180 / Math.PI); } return b; };
  // Schulter-Anschlag wie in der 3D-Figur (reachOver aus rom.js): Oberarm kommt nur begrenzt hinter und vor den Körper
  const reachMax = (P) => { const J = joints3(m, P), F = frame3(P, 'e', D()); let r = -90; for (const j of ['e', 'e2']) { const L = J[j], u = nrm(sub(L.j, L.root)); r = Math.max(r, reachOver(dot(u, F.fw), dot(u, F.up), dot(u, F.sd) * SIDE(j))); } return r; };
  host.addEventListener('pointermove', (ev) => {
    if (!drag) return; const p = pt(ev), old = drag.k === 'anc' ? null : JSON.stringify(getP());
    move(drag.k, [p[0] + drag.off[0], p[1] + drag.off[1]]);
    if (old) { const o = JSON.parse(old); stop = bendMax(getP()) > Math.max(FLEX, bendMax(o) + 0.01) || reachMax(getP()) > Math.max(GIRDLE, reachMax(o) + 0.01); if (stop) setP(o); }
    draw(); emit();
  });
  const end = () => { if (stop) { stop = false; if (drag) draw(); } if (drag) { const a = drag.k === 'anc'; drag = null; emit(true); if (a) full(); else retool(); } };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  host.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-ed]'); if (!el) return;
    const v = el.dataset.v, o = pose === 'b' ? 'a' : 'b', d = D(), act = el.dataset.ed;
    if (['copy', 'swap', 'two', 'flip', 'gear', 'hold', 'speed', 'anch', 'ancs', 'gpos'].includes(act)) snap();
    switch (act) {
      case 'step': step = +v; if (step !== 2 && step !== 1 && sel === 'anc') sel = 'ha'; ev.preventDefault(); full(); host.scrollIntoView({ block: 'start', behavior: 'smooth' }); return;
      case 'cam': ev.preventDefault(); opt.capture((r) => {
        snap(); load(fromPoints(r.A, r.B, r)); step = 2;
        note = r.hold ? 'Aus deiner Aufnahme: eine Halteübung. Prüfe die Haltung und zieh nach, was nicht passt.' : `Aus deiner Aufnahme${r.reps ? ` (${r.reps} Wiederholung${r.reps > 1 ? 'en' : ''} erkannt)` : ''}: Prüfe Start und Ende und zieh nach, was nicht passt. Das Gerät wählst du unter „Gerät“.`;
        full(); host.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }); return;
      case 'more': more = !more; ev.preventDefault(); full(); return;
      case 'qw': q = v; ev.preventDefault(); full(); return;
      case 'tpl': ev.preventDefault(); snap(); load(moveByKey(v), v); return;
      case 'undo': case 'redo': { note3 = ''; const from = act === 'undo' ? hist : redo, to = act === 'undo' ? redo : hist; if (!from.length) return; to.push(JSON.stringify(m)); m = JSON.parse(from.pop()); if (!anc() && sel === 'anc') sel = 'ha'; if (!getP()) pose = 'a'; if (!getP()[sel] && sel !== 'anc' && !LIMB[sel]) sel = 'ha'; break; }
      case 'anch': { const p = anc(); if (p) { ancSet(p, p[1], 90 - ANCH[+v][1] / d.U); sel = 'anc'; } break; }
      case 'ancs': { const p = anc(); if (p) { ancSet(p, m.a.h[0] + (v === 'f' ? 40 : -40), p[2]); sel = 'anc'; } break; }
      case 'pose': pose = v; break;
      case 'copy': m[o] = JSON.parse(JSON.stringify(getP())); break;
      case 'swap': [m.a, m.b] = [m.b, m.a]; break;
      case 'two': {
        const b0 = BASE(v), j = v === 'ha2' ? 'e2' : 'k2';
        if (m.a[v]) { for (const P of poses(m)) { delete P[v]; delete P[j]; } if (sel === v || sel === j) sel = b0; if (part === j) part = BASE(j); if (m.fix) { m.fix = m.fix.filter((x) => x !== j); if (!m.fix.length) delete m.fix; } }
        else { for (const P of poses(m)) { P[v] = store(pt3(P, v, d), v, d); P[j] = store(hint3(P, j, d), j, d); fix(m, P, d); } }
        break;
      }
      case 'flip': // Gelenk an der Linie Schulter–Hand bzw. Hüfte–Fuß spiegeln
        for (const P of poses(m)) { const J = joints3(m, P, d); for (const j of [v, v + '2']) if (P[j]) { const L = J[j], ax = nrm(sub(L.e, L.root)), f = add(L.root, mul(ax, dot(sub(L.j, L.root), ax))); P[j] = store(sub(mul(f, 2), L.j), j, d); } fix(m, P, d); }
        break;
      case 'gear': {
        // v = Geräte-id aus js/gear.js; gespeichert wird die 3D-Form in m.p (wie bisher) und die Auswahl in m.gr (neu, optional)
        const g = gearOf(v), has = gearsOf(m), drop = (id) => { const q = gearOf(id), k = m.p.findIndex((x) => x[0] === q.prop || (q.forms || []).includes(x[0])); if (k >= 0) m.p.splice(k, 1); };
        if (has.includes(v)) { drop(v); m.gr = has.filter((x) => x !== v); }
        else {
          const A = m.a, a3 = pt3(A, 'ha', d), b3 = pt3(m.b, 'ha', d), dir = len(sub(a3, b3)) > 2 ? nrm(sub(a3, b3)) : [1, 0, 0];
          const fx = add(a3, mul(dir, 30)), cx = add(a3, mul(dir, 40)), same = has.filter((x) => gearOf(x).prop === g.prop); same.forEach(drop);
          const bx = (dy, w) => ['box', r1(A.h[0] - w / 2), r1(Math.min(86, A.h[1] + dy)), w];
          const addp = { floor: ['floor'], water: ['water', r1(A.s[1])], bar: ['bar', A.ha[0], A.ha[1]], bars: ['bars', A.ha[0], A.ha[1]], grip: ['grip', A.ha[0], A.ha[1]], wall: ['wall', r1(Math.min(A.h[0], A.s[0]) - 6)],
            box: v === 'plyo' ? ['box', r1(A.f[0] + 6), 66, 22] : v === 'step' ? ['box', r1(A.f[0] + 6), 82, 18] : v === 'stool' ? bx(4, 16) : bx(4, 28),
            ring: ['ring'], db: ['db'], bb: ['bb'], kb: ['kb'], band: ['band'], bandh: ['bandh'], loop: ['loop'], rope: ['rope'], wheel: ['wheel'], roll: ['roll', r1(A.h[0] + 8), 'thigh'], ball: ['ball', ...(g.arg || [0.12])],
            bandx: ['bandx', r1(fx[0]), r1(Math.min(88, fx[1])), r2(fx[2] * d.U)], cable: ['cable', r1(cx[0]), r1(cx[1])] }[g.prop];
          m.p.push(addp); m.gr = [...has.filter((x) => !same.includes(x)), v]; if (g.prop === 'bandx' || g.prop === 'cable') sel = 'anc';
        }
        if (!m.gr.length) delete m.gr;
        if (!anc() && sel === 'anc') sel = 'ha';
        for (const P of poses(m)) fix(m, P, d); break;
      }
      case 'gpos': { const [id, k] = v.split(':'), g = gearOf(id), p = m.p.find((x) => x[0] === g.prop); if (!p) return;
        if (g.prop === 'ball') { const wi = m.p.findIndex((x) => x[0] === 'wall'); if (k === 'wall') { delete p[2]; p.length = 2; if (wi < 0) m.p.push(['wall', r1(Math.max(m.a.ha[0], m.b.ha ? m.b.ha[0] : 0) + 10)]); } else { if (k === 'hand') p.length = 2; else p[2] = k; } } else p[2] = k;
        break; }
      case 'spec': { ev.preventDefault(); const r = parseSpec(specTx); specR = null; const k0 = r.moves[0] || START_MOVE[r.start];
        if (k0 && moveByKey(k0)) { snap(); load(moveByKey(k0), k0); }
        if (r.kind === 'halten') run('kind', 'halten');
        if (r.kind === 'ablauf') { run('kind', 'ablauf'); for (const k of r.moves) { pick = { mode: 'add' }; run('kpick', k + ':b'); } run('kloop'); pose = 'a'; }
        for (const o of r.gear) { if (!gearsOf(m).includes(o.id)) run('gear', o.id); if (o.pos && gearsOf(m).includes(o.id)) run('gpos', o.id + ':' + o.pos); }
        specR = r; sel = 'ha'; full(); emit(true); return; }
      case 'emode': mode3 = v === '3d'; try { localStorage.setItem('ks.ed3d', mode3 ? '1' : '0'); } catch (e) { /* ohne Speicher */ } ev.preventDefault(); full(); return;
      case 'gstep': { ev.preventDefault(); const [k, dv] = v.split(':'), id = part.slice(2), G = GSET[k], cur = gearVal(id, k), nv = Math.max(G[3], Math.min(G[4], cur + +dv)); snap(); if (!gearSet(id, k, nv) && nv !== cur) { hist.pop(); } note3 = ''; break; }
      case 'flex3': flexy = !flexy; warn3 = ''; try { localStorage.setItem('ks.edflex', flexy ? '1' : '0'); } catch (e) { /* ohne Speicher */ } ev.preventDefault(); full(); return;
      case 'mus3': mus3 = !mus3; musNote = ''; try { localStorage.setItem('ks.edmus', mus3 ? '1' : '0'); } catch (e) { /* ohne Speicher */ } ev.preventDefault(); musPaint(); musSoon(); return;
      case 'musmore': musMore = !musMore; ev.preventDefault(); musPaint(); return;
      case 'musok': if (opt.mus && musR) { musPrev = opt.mus(musTip()); musNote = 'Muskeln übernommen'; musPaint(); } ev.preventDefault(); return;
      case 'musundo': if (opt.mus && musPrev) opt.mus(null, musPrev); musPrev = null; musNote = ''; musPaint(); ev.preventDefault(); return;
      case 'bal3': auto3 = !auto3; note3 = ''; try { localStorage.setItem('ks.edbal', auto3 ? '1' : '0'); } catch (e) { /* ohne Speicher */ } ev.preventDefault(); full(); return;
      case 'part': part = v; warn3 = ''; note3 = ''; big = null; ev.preventDefault(); full(); return;
      case 'jstep': { ev.preventDefault(); if (held) { held = 0; return; } const j0 = allJ(); snap(); stepVal(v); if (allJ() === j0) hist.pop(); retool(); return; }
      case 'jopen': big = v; sliding = 0; ev.preventDefault(); full(); return;
      case 'jdone': big = null; sliding = 0; ev.preventDefault(); full(); return;
      case 'more3': more3 = more3 ? 0 : 1; ev.preventDefault(); full(); return;
      case 'info': if (info.has(v)) info.delete(v); else info.add(v); ev.preventDefault(); full(); return;
      case 'sl3': old3 = !old3; big = null; try { localStorage.setItem('ks.edsl', old3 ? '1' : '0'); } catch (e) { /* ohne Speicher */ } ev.preventDefault(); full(); return;
      case 'tipok': tip3 = false; try { localStorage.setItem('ks.ed3tip', '1'); } catch (e) { /* ohne Speicher */ } ev.preventDefault(); full(); return;
      case 'fix3': { snap(); if (fixed(part)) { m.fix = m.fix.filter((x) => x !== part); if (!m.fix.length) delete m.fix; warn3 = ''; }
        else if (setVals(part, {}, true)) m.fix = [...(m.fix || []), part]; break; }
      case 'mirror3': { snap(); const P = getP(), far = part.endsWith('2'), b0 = BASE(part), end = LIMB[b0][0]; for (const Q of poses(m)) for (const k of [end, b0]) if (!Q[k + '2'] && Q[k]) Q[k + '2'] = Q[k].slice();
        if (far) { P[end] = P[end + '2'].slice(); P[b0] = P[b0 + '2'].slice(); } else { P[end + '2'] = P[end].slice(); P[b0 + '2'] = P[b0].slice(); } fix(m, P, d); break; }
      case 'fly': snap(); m.fly = Math.max(2, Math.min(40, Math.round(((m.fly || 10) * D().U * 100 + +v) / (D().U * 100) * 10) / 10)); break;
      case 'piv': snap(); m.sw = v; m.dur = r1(swingTime(PIV[v][1])); break;
      case 'kind': snap(); pick = null; { const was = m.art; delete m.art; delete m.fly; delete m.sw; if (was === 'lauf') { delete m.k; delete m.loop; } }
        if (KINDS.findIndex((x) => x[0] === v) > 2) { seqUI = false; delete m.k; delete m.kd; delete m.loop; delete m.hold; delete m.stay; delete m.th; delete m.dur; if (pose[0] === 'k') pose = 'a'; m.art = v;
          if (v === 'sprung') { m.fly = 10; if (m.a.h[1] < m.b.h[1]) { const t = m.a; m.a = m.b; m.b = t; pose = 'a'; } } if (v === 'schwung') { m.sw = 's'; m.dur = r1(swingTime(PIV.s[1])); } if (v === 'wurf') m.dur = 2.6; if (v === 'lauf') { own('ha2'); own('f2'); m.dur = 1.2; lauf(); } }
        else if (v === 'ablauf') { seqUI = true; delete m.hold; delete m.stay; delete m.th; if (!m.k) pose = 'a'; }
        else { seqUI = false; delete m.k; delete m.kd; delete m.loop; if (pose[0] === 'k') pose = 'a'; if (v === 'halten') { m.hold = 1; m.stay = 1; m.th = 1; } else { delete m.hold; delete m.stay; delete m.th; } const t = SPEED[spd][m.hold ? 2 : 1]; if (t) m.dur = t; else delete m.dur; }
        break;
      case 'kadd': case 'kset': case 'kapp': pick = { mode: act.slice(1) }; q = ''; ev.preventDefault(); full(); return;
      case 'kcancel': pick = null; ev.preventDefault(); full(); return;
      case 'kpick': { snap(); const [key, w] = v.split(':'), src = fromMove(moveByKey(key)), o = order(), i = o.indexOf(pose); m.k = m.k || []; const kd = m.kd || Array(m.k.length + 1).fill(1);
        if (pick.mode === 'app') {
          // Übung anhängen: das bisherige Ende wird ein Schritt, danach folgt die ganze Übung; kippt der Körper dabei stark (stehen ↔ liegen), kommt eine Hocke dazwischen
          const L = poses(src).map(clone), end = m.b; align(L, end); const add = [];
          if (Math.abs(tilt(end) - tilt(L[0])) > 55) { const sq = [clone(fromMove(moveByKey('squat')).b)]; align(sq, tilt(end) < tilt(L[0]) ? end : L[0]); add.push(sq[0]); }
          add.push(...(m.loop ? L : L.slice(0, -1))); m.k.push(clone(end), ...add); if (m.loop) m.k.splice(m.k.length - add.length - 1, 1); else m.b = L[L.length - 1];
          m.kd = Array(m.k.length + 1).fill(1); kd.forEach((x, j) => { if (j < m.kd.length) m.kd[j] = x; }); pose = 'k' + (m.k.length - 1);
        } else {
          const P = [clone(w === 'a' ? src.a : src.b)]; align(P, getP());
          if (pick.mode === 'set') setP(P[0]); else { const at = pose === 'a' ? 0 : pose === 'b' ? m.k.length : i; m.k.splice(at, 0, P[0]); kd.splice(at, 0, 1); m.kd = kd; pose = 'k' + at; }
        }
        pick = null; harmon(); seqFix(); break; }
      case 'kdup': { snap(); m.k = m.k || []; const i = order().indexOf(pose), at = pose === 'b' ? m.k.length : i, kd = m.kd || Array(m.k.length + 1).fill(1); m.k.splice(at, 0, clone(getP())); kd.splice(at, 0, 1); m.kd = kd; seqUI = true; pose = 'k' + at; seqFix(); break; }
      case 'kmir': { snap(); harmon(); const all = [['ha', 'ha2'], ['e', 'e2'], ['f', 'f2'], ['k', 'k2']], P = getP(); for (const [x, y] of all) if (!P[y] && P[x]) for (const Q of poses(m)) if (Q[x]) Q[y] = Q[x].slice(); for (const [x, y] of all) if (P[x] && P[y]) [P[x], P[y]] = [P[y], P[x]]; seqFix(); break; }
      case 'kmv': { const i = +pose.slice(1), j = i + +v; if (pose[0] !== 'k' || j < 0 || j >= m.k.length) return; snap(); [m.k[i], m.k[j]] = [m.k[j], m.k[i]]; pose = 'k' + j; break; }
      case 'kdel': { if (pose[0] !== 'k') return; snap(); const i = +pose.slice(1); m.k.splice(i, 1); if (m.kd) m.kd.splice(i, 1); pose = i ? 'k' + (i - 1) : 'a'; seqFix(); break; }
      case 'kdur': { snap(); const i = order().indexOf(pose) - 1, n = (m.k ? m.k.length : 0) + 1; m.kd = m.kd && m.kd.length === n ? m.kd : Array(n).fill(1); m.kd[i] = +v; seqFix(); break; }
      case 'kloop': snap(); if (m.loop) delete m.loop; else { m.loop = 1; delete m.lin; if (pose === 'b') pose = 'a'; } seqUI = true; seqFix(); if (!m.loop && !m.k) { const t = SPEED[spd][1]; if (t) m.dur = t; else delete m.dur; } break;
      case 'kcam': ev.preventDefault(); opt.capture((r) => { snap(); const f = fromPoints(r.A, r.B, r), P = [clone(f.b)]; align(P, getP()); m.k = m.k || []; const at = pose === 'a' ? 0 : pose === 'b' ? m.k.length : order().indexOf(pose); m.k.splice(at, 0, P[0]); delete m.kd; pose = 'k' + at; harmon(); seqFix(); full(); emit(true); }); return;
      case 'hold': if (+v) { m.hold = 1; m.stay = 1; m.th = 1; } else { delete m.hold; delete m.stay; delete m.th; } if (m.dur) { const t = SPEED[speed()][m.hold ? 2 : 1]; if (t) m.dur = t; else delete m.dur; } break;
      case 'speed': { spd = +v; if (kind() === 'ablauf' && (m.k || m.loop)) { m.dur = seqDur(); break; } const t = SPEED[v][m.hold ? 2 : 1]; if (t) m.dur = t; else delete m.dur; break; }
      // eine Blickrichtung für beides: Bearbeitungsfigur und laufende Vorschau (Oben gibt es nur zum Bearbeiten)
      case 'v2': vw = v; if (v === 'side') delete m.view; else if (v !== 'top') m.view = v; if (vw !== 'side' && sel === 's') sel = 'ha'; break;
      default: return;
    }
    ev.preventDefault(); full(); emit(true);
  });
  host.addEventListener('input', (ev) => {
    if (ev.target.dataset.edQ != null) { q = ev.target.value; host.querySelector('#ed_tpl').innerHTML = tplRes(); return; }
    if (ev.target.dataset.edSpec != null) { specTx = ev.target.value; return; }
    if (ev.target.dataset.edJ) { // großer Regler bzw. bisherige Regler der 3D-Bearbeitung
      const key = ev.target.dataset.edJ; if (!sliding) { snap(); sliding = 1; retool(); }
      showVal(key, setVals(part, { [key]: +ev.target.value })); emit(); return;
    }
    if (ev.target.dataset.edR !== 'lat') return;
    if (!latSnap) { snap(); latSnap = 1; retool(); }
    const cm = +ev.target.value, P = getP(), d = D(); own(sel);
    if (LIMB[sel]) { const L = joints3(m, P, d)[sel]; P[sel] = [r1(L.j[0]), r1(L.j[1]), cm / 100]; } else { const q = P[sel]; P[sel] = [q[0], q[1], cm / 100]; }
    fix(m, P, d); svg().innerHTML = stage(); host.querySelector('#ed_latv').textContent = cm + ' cm'; emit();
  });
  host.addEventListener('change', (ev) => {
    if (ev.target.dataset.edR === 'lat') latSnap = 0;
    if (ev.target.dataset.edJ) sliding = 0;
  });
  function load(mv, key = '') { m = fromMove(mv); seqUI = false; pick = null; pose = 'a'; sel = 'ha'; vw = m.view || 'side'; tplKey = key; full(); emit(true); }
  full(); emit(true);
  return { load, get: () => clean(m) };
}
