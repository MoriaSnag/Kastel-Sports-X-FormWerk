// Aufnahme → Übung: aus erkannten Körperpunkten (MediaPipe Pose) Start- und Endhaltung einer Bewegung ableiten.
// Ohne DOM, damit es sich in Node testen lässt. Koordinaten einer Haltung: [vorwärts, Höhe über dem Boden, nach links],
// alles in Rumpflängen (Schulter–Hüfte = 1). editor.js fromPoints() macht daraus eine bearbeitbare Animation.
const PAIR = { s: [11, 12], e: [13, 14], w: [15, 16], h: [23, 24], k: [25, 26], a: [27, 28], heel: [29, 30], toe: [31, 32] };
// seitlicher Abstand zur Körpermitte, wenn die Kamera genau von der Seite schaut (dann fehlt die Tiefe)
const WIDE = { s: 0.37, e: 0.4, w: 0.4, h: 0.17, k: 0.17, a: 0.17, heel: 0.17, toe: 0.17 };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mid = (a, b) => (a && b ? mul(add(a, b), 0.5) : a || b);

/** Ein Kamerabild → Haltung im Körper-Rahmen oder null, wenn Schultern oder Hüfte fehlen.
 *  lm = Bildpunkte (0–1), wl = Punkte in Metern (wenn vorhanden, genauer), asp = Breite / Höhe des Bilds. */
export function poseOf(lm, wl, asp = 0.75) {
  if (!lm) return null;
  const ok = (i) => lm[i] && (lm[i].visibility == null ? 1 : lm[i].visibility) > 0.4;
  const pt = (i) => (ok(i) ? (wl && wl[i] ? [wl[i].x, -wl[i].y, -wl[i].z] : [lm[i].x * asp, -lm[i].y, -(lm[i].z || 0) * asp]) : null);
  const G = {}; for (const k in PAIR) G[k] = PAIR[k].map(pt);
  const hm = mid(G.h[0], G.h[1]), sm = mid(G.s[0], G.s[1]); if (!hm || !sm) return null;
  const T = len(sub(sm, hm)); if (T < 1e-4) return null;
  const up = [0, 1, 0]; let R = [0, 0, 0];
  for (const k of ['h', 's']) if (G[k][0] && G[k][1]) R = add(R, sub(G[k][1], G[k][0]));
  R[1] = 0; const side = len(R) < 0.4 * T;
  // Blickrichtung: von der Seite gefilmt zeigen Zehen (sonst die Nase) nach vorn
  const toe = mid(G.toe[0], G.toe[1]), heel = mid(G.heel[0], G.heel[1]), nose = pt(0), hint = toe && heel ? sub(toe, heel) : nose ? sub(nose, sm) : null;
  let fwd, left;
  if (side) { fwd = [hint && hint[0] < 0 ? -1 : 1, 0, 0]; left = cross(up, fwd); } else { R = nrm(R); fwd = cross(up, R); left = mul(R, -1); if (hint && dot(hint, fwd) < -0.02 * T) { fwd = mul(fwd, -1); left = mul(left, -1); } }
  const C = (p) => { const v = sub(p, hm); return [dot(v, fwd) / T, dot(v, up) / T, dot(v, left) / T]; };
  const P = {};
  for (const k in PAIR) {
    let [a, b] = G[k].map((p) => p && C(p)); if (!a && !b) { P[k] = null; continue; }
    if (side) { const q = a || b; a = [(a || q)[0], (a || q)[1], WIDE[k]]; b = [(b || q)[0], (b || q)[1], -WIDE[k]]; } else { a = a || [b[0], b[1], -b[2]]; b = b || [a[0], a[1], -a[2]]; }
    P[k] = [a, b];
  }
  if (!P.e || !P.w || !P.k || !P.a) return null;
  // Boden: der tiefste Punkt des Körpers steht auf dem Boden (Knöchel, Handgelenk, Knie … liegen ein Stück darüber)
  const lows = []; const low = (k, off) => { if (P[k]) lows.push(P[k][0][1] - off, P[k][1][1] - off); };
  low('heel', 0.02); low('toe', 0.02); low('a', 0.15); low('w', 0.07); low('k', 0.1); low('e', 0.07); low('h', 0.2); low('s', 0.2);
  const fl = Math.min(...lows), J = { h: [0, -fl, 0], s: C(sm) };
  J.s[1] -= fl;
  const put = (k, n) => { J[n] = [P[k][0][0], P[k][0][1] - fl, P[k][0][2]]; J[n + '2'] = [P[k][1][0], P[k][1][1] - fl, P[k][1][2]]; };
  put('w', 'ha'); put('e', 'e'); put('a', 'f'); put('k', 'k');
  return J;
}

const KEYS = ['h', 's', 'ha', 'ha2', 'e', 'e2', 'f', 'f2', 'k', 'k2'];
const avg = (L) => { const o = {}; for (const k of KEYS) o[k] = [0, 1, 2].map((i) => L.reduce((s, J) => s + J[k][i], 0) / L.length); return o; };
// Abstand zweier Haltungen: Lage aller Punkte relativ zur Hüfte, dazu die Höhe der Hüfte
const gap = (A, B) => { let s = (A.h[1] - B.h[1]) ** 2; for (const k of KEYS) if (k !== 'h') { const a = sub(A[k], A.h), b = sub(B[k], B.h); s += (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; } return Math.sqrt(s); };

/** Aufnahme (Liste aus { t, J }) → { ok, A, B, hold, dur, reps } oder { ok: false, why }.
 *  Start = Haltung in der ersten halben Sekunde, Ende = die Haltung, die am weitesten davon entfernt ist. */
export function derive(frames) {
  const F = frames.filter((f) => f && f.J);
  if (F.length < 12) return { ok: false, why: 'Ich konnte dich nicht durchgehend erkennen. Stell das Handy so auf, dass dein ganzer Körper im Bild ist, und achte auf genug Licht.' };
  const t0 = F[0].t, first = F.filter((f) => f.t - t0 <= 0.5), A = avg((first.length >= 3 ? first : F.slice(0, 3)).map((f) => f.J));
  // geglättet: Mittel über fünf Bilder
  const S = F.map((_, i) => avg(F.slice(Math.max(0, i - 2), i + 3).map((f) => f.J))), D = S.map((J) => gap(A, J));
  let bi = 0; D.forEach((v, i) => { if (v > D[bi]) bi = i; });
  const B = S[bi], top = D[bi], hold = top < 0.3;
  // Bewegung des Körpers im Raum: der Punkt, der am Start am Boden steht, bleibt an seiner Stelle
  const anchor = ['f', 'f2', 'ha', 'ha2', 'k', 'k2'].reduce((a, k) => (A[k][1] < A[a][1] ? k : a), 'f'), sh = A[anchor][0] - B[anchor][0];
  const Bm = {}; for (const k of KEYS) Bm[k] = [B[k][0] + sh, B[k][1], B[k][2]];
  // Wiederholungen: wie oft die Bewegung über die Hälfte des Wegs hinausgeht
  let reps = 0, on = false, tA = null, tZ = null;
  D.forEach((v, i) => { if (!on && v > top * 0.6) { on = true; reps++; if (tA == null) tA = F[i].t; tZ = F[i].t; } else if (on && v < top * 0.35) on = false; });
  const dur = !hold && reps >= 2 ? Math.round(Math.max(1.6, Math.min(6, (tZ - tA) / (reps - 1))) * 10) / 10 : 0;
  return { ok: true, A, B: hold ? A : Bm, hold, dur, reps: hold ? 0 : reps };
}
