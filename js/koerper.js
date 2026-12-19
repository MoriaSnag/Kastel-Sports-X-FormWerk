// Körper-Modell ohne DOM: Schwerpunkt, Stützfläche und Gleichgewicht einer Haltung.
// Genutzt vom Baukasten (js/editor.js), der 3D-Figur (js/body.js) und der Prüfung (tools/gelenke.html).
// Alle Punkte sind [quer, hoch, längs] in Metern (Höhe = Index 1, Boden = 0) – so wie die Knochen in body.js;
// der Baukasten rechnet seine Punkte mit skel() dorthin um.

/** Anteil jedes Körperteils an der Körpermasse und Lage seines Schwerpunkts (Anteil der Länge ab dem körpernahen Ende).
 *  Quelle: D. A. Winter, Biomechanics and Motor Control of Human Movement, 4. Aufl. 2009, Tab. 4.1 (nach Dempster 1955).
 *  Kopf+Hals 0,081 · Rumpf (Brust, Bauch, Becken) 0,497 · Oberarm 0,028 · Unterarm 0,016 · Hand 0,006 ·
 *  Oberschenkel 0,100 · Unterschenkel 0,0465 · Fuß 0,0145 – zusammen 1,0. */
export const MASS = {
  kopf: [0.081, 1], // Punkt = Kopfmitte
  rumpf: [0.497, 0.5], // Hüftmitte → Schultermitte
  oberarm: [0.028, 0.436], unterarm: [0.016, 0.43], hand: [0.006, 1],
  oberschenkel: [0.1, 0.433], unterschenkel: [0.0465, 0.433], fuss: [0.0145, 1],
};

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Skelett = { head, s, h, arms: [{ root, j, e }], legs: [{ root, j, e }] } (j = Ellbogen/Knie, e = Hand/Fuß).
 *  → Schwerpunkt [quer, hoch, längs]. */
export function com(sk) {
  const acc = [0, 0, 0]; let M = 0;
  const add = (p, w) => { acc[0] += p[0] * w; acc[1] += p[1] * w; acc[2] += p[2] * w; M += w; };
  add(sk.head, MASS.kopf[0]); add(mix(sk.h, sk.s, MASS.rumpf[1]), MASS.rumpf[0]);
  for (const a of sk.arms) { add(mix(a.root, a.j, MASS.oberarm[1]), MASS.oberarm[0]); add(mix(a.j, a.e, MASS.unterarm[1]), MASS.unterarm[0]); add(a.e, MASS.hand[0]); }
  for (const l of sk.legs) { add(mix(l.root, l.j, MASS.oberschenkel[1]), MASS.oberschenkel[0]); add(mix(l.j, l.e, MASS.unterschenkel[1]), MASS.unterschenkel[0]); add(l.e, MASS.fuss[0]); }
  return [acc[0] / M, acc[1] / M, acc[2] / M];
}

/** Wie nah ein Punkt einer Fläche sein muss, um als Kontakt zu zählen (m). Die Knochen-Punkte liegen im Körper,
 *  nicht auf der Haut: das Fußgelenk steht ~8 cm über der Sohle, die Hüftmitte im Sitzen ~12 cm über dem Boden. */
export const TOL = { fuss: 0.13, hand: 0.11, knie: 0.13, ellbogen: 0.1, po: 0.2, ruecken: 0.25, kopf: 0.25 };
/** Größe der Auflage um den Punkt (m): nach vorn, nach hinten, halbe Breite. Der Fuß reicht vom Gelenk weit nach vorn. */
const PATCH = { fuss: [0.18, 0.06, 0.05], hand: [0.09, 0.09, 0.05], knie: [0.04, 0.04, 0.05], ellbogen: [0.03, 0.03, 0.04], po: [0.1, 0.1, 0.16], ruecken: [0.1, 0.1, 0.17], kopf: [0.07, 0.07, 0.07] };

/** Flächen, auf denen der Körper liegen/stehen kann: Boden (Höhe 0, überall) und Kästen { y, z0, z1 } (Bank, Box, Stufe, Ball). */
const surfaces = (env) => [...(env.floor === false ? [] : [{ y: 0, z0: -1e9, z1: 1e9, n: 'boden' }]), ...(env.tops || [])];

/** Alle Stellen, an denen der Körper aufliegt: [{ part, p, on }]. */
export function contacts(sk, env = {}) {
  const S = surfaces(env), out = [], tol = { ...TOL, ...(env.tol || {}) };
  const test = (part, p) => { for (const s of S) if (p[2] >= s.z0 - 0.15 && p[2] <= s.z1 + 0.15 && p[1] - s.y <= tol[part] && p[1] - s.y > -0.25) { out.push({ part, p, on: s.n || 'auflage', y: s.y }); return; } };
  sk.legs.forEach((l) => { test('fuss', l.e); test('knie', l.j); }); sk.arms.forEach((a) => { test('hand', a.e); test('ellbogen', a.j); test('ruecken', a.root); });
  test('po', sk.h); test('ruecken', sk.s); test('ruecken', [0, 1, 2].map((i) => (sk.h[i] + sk.s[i]) / 2)); test('kopf', sk.head);
  return out;
}

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** Konvexe Hülle von 2D-Punkten (Andrew), gegen den Uhrzeigersinn. */
export function hull(P) {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/** Abstand eines Punkts zum Rand der Hülle: positiv = innen, negativ = außen (m). */
export function inside(H, q) {
  if (!H.length) return -1e9; if (H.length === 1) return -Math.hypot(q[0] - H[0][0], q[1] - H[0][1]);
  let min = 1e9, out = false, dOut = 1e9;
  for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], vx = b[0] - a[0], vy = b[1] - a[1], L = Math.hypot(vx, vy) || 1e-9;
    const side = (vx * (q[1] - a[1]) - vy * (q[0] - a[0])) / L, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / (L * L))), d = Math.hypot(q[0] - a[0] - vx * t, q[1] - a[1] - vy * t);
    if (H.length > 2) { if (side < 0) out = true; min = Math.min(min, Math.abs(side)); } dOut = Math.min(dOut, d); }
  return H.length === 2 || out ? -dOut : min;
}

/** Stützfläche am Boden: Hülle über die Auflagen aller Kontakte, als [[quer, längs], …]. fwd = Blickrichtung [quer, längs]. */
export function support(C, fwd = [0, 1]) {
  const n = Math.hypot(fwd[0], fwd[1]) || 1, f = [fwd[0] / n, fwd[1] / n], r = [f[1], -f[0]], pts = [];
  for (const c of C) { const [a, b, w] = PATCH[c.part]; for (const [df, dr] of [[a, w], [a, -w], [-b, w], [-b, -w]]) pts.push([c.p[0] + f[0] * df + r[0] * dr, c.p[2] + f[1] * df + r[1] * dr]); }
  return hull(pts);
}

/** Reserve in m, ab der eine Haltung als sicher gilt; darunter „nur mit Kraft/Geschick“. */
export const RAND = 0.03;
/** So weit darf der Schwerpunkt rechnerisch neben der Stützfläche liegen, bevor „fällt um“ gemeldet wird (Körpermaße und Auflagen sind geschätzt). */
export const SPIEL = 0.03;
/** Seitliche Verlagerung des Beckens, die der Körper von selbst macht (Einbeinstand), in m. */
export const SEIT = 0.14;

/** Gleichgewicht einer Haltung.
 *  env: { tops: [{ y, z0, z1 }], grip: [{ p }] (feste Griffe: Stange, Ringe, Barren – nur genannt, wenn die Hand dran ist),
 *         pull: true (Band/Kabel/Wand hält mit), fwd, floor: false (Wasser) }
 *  → { com, base, hull, margin, state, why, on }
 *  state: 'ok' steht sicher · 'kraft' nur mit Kraft oder Geschick zu halten · 'faellt' kippt um · 'luft' kein Kontakt · 'hang' hängt am Griff. */
export function balance(sk, env = {}) {
  const c = com(sk), base = [c[0], c[2]], C = contacts(sk, env), H = support(C, env.fwd), G = env.grip || [];
  const gy = C.length ? Math.min(...C.map((x) => x.y)) : 0;
  const res = (state, why, margin = 0) => ({ com: c, base, hull: H, gy, margin, state, why, on: C.map((x) => x.part) });
  if (env.floor === false && !C.length && !G.length) return res('ok', 'im Wasser');
  // am Griff: hängt der Körper darunter, ist er ruhig, wenn der Schwerpunkt unter dem Griff liegt; über dem Griff (Stütz) zählt der Griff als Auflage
  if (G.length) {
    const gy = G.reduce((s, g) => s + g.p[1], 0) / G.length, gp = hull(G.flatMap((g) => [[g.p[0] - 0.04, g.p[2] - 0.04], [g.p[0] + 0.04, g.p[2] + 0.04], [g.p[0] - 0.04, g.p[2] + 0.04], [g.p[0] + 0.04, g.p[2] - 0.04]]));
    const all = hull([...gp, ...H]), mg = inside(all, base);
    if (c[1] < gy) { const calm = mg >= -0.12; return { ...res(calm ? (C.length ? 'ok' : 'hang') : 'kraft', calm ? 'hängt unter dem Griff' : 'hängt schräg – nur mit Kraft', mg), hull: all }; }
    return { ...res(mg >= 0 || (C.length && mg > -0.15) ? 'kraft' : 'faellt', mg >= 0 ? 'Stütz am Griff' : 'Schwerpunkt neben dem Griff', mg), hull: all };
  }
  if (!C.length) return env.pull ? res('kraft', 'stützt sich am Gerät') : res('luft', 'kein Kontakt zum Boden');
  // Das Becken kann seitlich über das Standbein wandern (im Modell nicht eigens einstellbar): bis SEIT m zählt das als ausgeglichen
  { const xs = H.map((q) => q[0]), lo = Math.min(...xs), hi = Math.max(...xs), mid = (lo + hi) / 2; if (base[0] < lo || base[0] > hi) base[0] += Math.sign(mid - base[0]) * Math.min(SEIT, Math.abs(mid - base[0])); }
  const mg = inside(H, base);
  if (mg < -SPIEL) return res(env.pull ? 'kraft' : 'faellt', env.pull ? 'stützt sich am Gerät oder lehnt sich in den Zug' : 'Schwerpunkt neben der Standfläche', mg);
  const feet = C.some((x) => x.part === 'fuss' || x.part === 'knie' || x.part === 'po' || x.part === 'ruecken');
  if (!feet) return res('kraft', 'nur auf den Händen', mg);
  return res(mg < RAND ? 'kraft' : 'ok', mg < RAND ? 'knapp am Rand der Standfläche' : 'steht sicher', mg);
}

/** Baukasten-Punkte → Skelett in Metern. J = joints3(m, P) aus editor.js ([vor, runter, seitlich] in Einheiten, Boden = 90), U = Meter je Einheit. */
export function skel(P, J, U, headUp = 0.17) {
  const v = (p) => [p[2] * U, (90 - p[1]) * U, p[0] * U], up = [P.s[0] - P.h[0], P.h[1] - P.s[1]], n = Math.hypot(up[0], up[1]) || 1;
  const limb = (k, fb) => { const L = J[k] || J[fb]; return { root: v(L.root), j: v(L.j), e: v(L.e) }; };
  const mirror = (L) => ({ root: [-L.root[0], L.root[1], L.root[2]], j: [-L.j[0], L.j[1], L.j[2]], e: [-L.e[0], L.e[1], L.e[2]] });
  const arm = limb('e'), leg = limb('k');
  return { head: [0, (90 - P.s[1]) * U + headUp * up[1] / n, P.s[0] * U + headUp * up[0] / n], s: [0, (90 - P.s[1]) * U, P.s[0] * U], h: [0, (90 - P.h[1]) * U, P.h[0] * U],
    arms: [arm, J.e2 ? limb('e2') : mirror(arm)], legs: [leg, J.k2 ? limb('k2') : mirror(leg)] };
}

/** Skelett aus benannten Gelenkpunkten der 3D-Figur. get(name) → [quer, hoch, längs] in m (Namen wie in body.js: pelvis, spine_03, Head, upperarm_l …). */
export function skelOf(get) {
  const limb = (a, b, c) => ['l', 'r'].map((s) => ({ root: get(a + s), j: get(b + s), e: get(c + s) }));
  return { head: get('Head'), s: get('spine_03'), h: get('pelvis'), arms: limb('upperarm_', 'lowerarm_', 'hand_'), legs: limb('thigh_', 'calf_', 'foot_') };
}
/** Tiefster Punkt über dem Boden (m), jeweils abzüglich der Höhe, in der das Gelenk aufliegt. Für „Boden finden“. */
export function gap(sk) {
  const R = [[sk.h, 0.1], [sk.s, 0.1], [sk.head, 0.1], ...sk.legs.flatMap((l) => [[l.e, 0.07], [l.j, 0.06]]), ...sk.arms.flatMap((a) => [[a.e, 0.03], [a.j, 0.04]])];
  return Math.min(...R.map(([p, r]) => p[1] - r));
}

/** Geräte einer Bewegung (m.p in Baukasten-Einheiten) → Umgebung für balance(). hands = Handpunkte des Skeletts (m). */
export function envOf(props, sk, U, off = 0) {
  const env = { tops: [], grip: [], fwd: [0, 1] }, H = (y) => (90 - y) * U, Z = (x) => (x - off) * U;
  for (const p of props || []) {
    if (p[0] === 'water') env.floor = false;
    if (p[0] === 'box' || p[0] === 'slab' || p[0] === 'pad') env.tops.push({ y: H(p[2]), z0: Z(p[1]), z1: Z(p[1] + (p[3] || 20)), n: 'bank' });
    if (p[0] === 'ball' && (p[2] === 'hip' || p[2] === 'feet')) { const at = p[2] === 'hip' ? sk.h : sk.legs[0].e; env.tops.push({ y: Math.min(at[1], 2 * p[1]), z0: at[2] - p[1], z1: at[2] + p[1], n: 'ball' }); }
    if (['bar', 'bars', 'grip', 'ring'].includes(p[0])) for (const a of sk.arms) { const near = p[0] === 'ring' ? true : Math.hypot(a.e[1] - H(p[2]), a.e[2] - Z(p[1])) < 0.12; if (near) env.grip.push({ p: a.e }); }
    env.pull = env.pull || ['bandx', 'bandv', 'bandh', 'cable', 'wall', 'roll', 'wheel', 'rope', 'loop', 'ball'].includes(p[0]);
  }
  if (!env.grip.length) delete env.grip;
  return env;
}

export const STATE = { ok: ['steht sicher', 'ok'], kraft: ['nur mit Kraft zu halten', 'warn'], faellt: ['fällt um', 'bad'], luft: ['in der Luft', 'warn'], hang: ['hängt', 'ok'] };
