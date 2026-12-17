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
  let hm = mid(G.h[0], G.h[1]), sm = mid(G.s[0], G.s[1]); if (!hm || !sm) return null;
  // Steht die Person? Im Bild ist der Rumpf nahezu senkrecht und die Füße (wenn sichtbar) sind unten. Das Bild ist dafür verlässlicher
  // als die geschätzte Tiefe – deren Rauschen hat sonst aus einer stehenden Armübung eine liegende gemacht.
  const i2 = (i) => (ok(i) ? [lm[i].x * asp, lm[i].y] : null), m2 = (a, b) => { const p = i2(a), q = i2(b); return p && q ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : p || q; };
  const h2 = m2(23, 24), s2 = m2(11, 12), a2 = m2(27, 28), k2 = m2(25, 26), T2 = Math.hypot(s2[0] - h2[0], s2[1] - h2[1]) || 1;
  const tilt = Math.atan2(Math.abs(s2[0] - h2[0]), h2[1] - s2[1]) * 180 / Math.PI, low2 = a2 || k2;
  const stand = tilt < 30 && (!low2 || low2[1] - h2[1] > 0.4 * T2);
  // Stehend: wie weit sich der Rumpf zur Kamera neigt, ist im Bild nicht zu sehen – die geschätzte Tiefe dafür verwerfen
  // (Schultern und Arme wandern gemeinsam zurück über die Hüfte). Die Neigung im Bild (von der Seite gefilmt) bleibt erhalten.
  if (stand && sm[1] - hm[1] > 1e-4) { const dz = sm[2] - hm[2]; for (const k of ['s', 'e', 'w']) for (const q of G[k]) if (q) q[2] -= dz; sm = mid(G.s[0], G.s[1]); }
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
  if (stand) {
    // fehlende Füße/Knie: stehend annehmen – gerade unter Hüfte bzw. Knie ergänzen
    if (!P.k) P.k = [[0, -0.9, WIDE.k], [0, -0.9, -WIDE.k]];
    if (!P.a) P.a = P.k.map((q) => [q[0], q[1] - 0.9, q[2]]);
  }
  if (!P.e || !P.w || !P.k || !P.a) return null;
  // Boden: der tiefste Punkt des Körpers steht auf dem Boden (Knöchel, Handgelenk, Knie … liegen ein Stück darüber)
  const lows = []; const low = (k, off) => { if (P[k]) lows.push(P[k][0][1] - off, P[k][1][1] - off); };
  low('heel', 0.02); low('toe', 0.02); low('a', 0.15); low('w', 0.07); low('k', 0.1); low('e', 0.07); low('h', 0.2); low('s', 0.2);
  const fl = Math.min(...lows), J = { h: [0, -fl, 0], s: C(sm) };
  Object.defineProperty(J, 'stand', { value: stand, enumerable: false });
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
  let F = frames.filter((f) => f && f.J);
  // Ausrichtung aus den ersten Bildern beibehalten: einzelne Bilder, die plötzlich „liegend“ statt „stehend“ melden (oder umgekehrt), fallen weg
  if (F.length >= 12 && F[0].J.stand != null) { const st0 = F.slice(0, 8).filter((f) => f.J.stand).length >= 4; F = F.filter((f, i) => f.J.stand === st0 || [-3, -2, -1, 1, 2, 3].filter((d) => F[i + d] && F[i + d].J.stand !== st0).length >= 4); }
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

// ── Aufnahme-Ablauf: automatisch starten und beenden ────────────────────────────────────────────────────────────
const inView = (p) => (p && p.x > 0.02 && p.x < 0.98 && p.y > 0.02 && p.y < 0.98 ? (p.visibility == null ? 1 : p.visibility) : 0);
/** Ganzer Körper sicher im Bild: Schultern, Hüfte, Ellbogen, Handgelenke, Knie und Knöchel (je mindestens eine Seite)
 *  liegen innerhalb des Bilds und sind gut erkannt – wie seen() in pose.js, nicht nur „sichtbar“. */
export const fullBody = (lm) => !!lm && [[11, 12], [23, 24], [13, 14], [15, 16], [25, 26], [27, 28]].every(([a, b]) => Math.max(inView(lm[a]), inView(lm[b])) >= 0.5);

/** Ablauf einer Aufnahme ohne DOM. push(t, lm, J) je Kamerabild liefert ein Ereignis:
 *  'seen' (Körper sicher erkannt → Countdown), 'lost' (wieder weg), 'go' (Aufnahme läuft), 'done' (fertig, frames = genutzter Ausschnitt).
 *  o: reps (Standard 3), hold (Sekunden, dann Halteübung), wait, count, lead (Zeit für die Ansage vor dem Countdown), max. */
export function recorder(o = {}) {
  const N = o.reps ?? 3, HOLD = o.hold || 0, WAIT = o.wait ?? 0.8, CD = o.count ?? 3, LEAD = o.lead ?? 0, MAX = o.max ?? 20;
  const R = { st: 'wait', frames: [], reps: 0, why: '', left: CD, t: 0, manual: false };
  let since = null, tc = 0, tr = 0, A = null, first = [], top = 0, on = false, tEnd = 0, still = null, lost = null, gone = null; const buf = [];
  const fin = (why, cut) => { R.st = 'done'; R.why = why; R.frames = R.frames.filter((f) => f.t <= cut + 0.05); return 'done'; };
  /** Start von Hand (Knopf): Countdown sofort, auch wenn nicht der ganze Körper im Bild ist. */
  R.start = (t) => { if (R.st !== 'wait') return ''; R.st = 'count'; R.manual = true; tc = t; return 'seen'; };
  R.stop = () => (R.st === 'rec' ? fin('hand', R.t) : '');
  R.push = (t, lm, J) => {
    const full = R.manual ? !!J : fullBody(lm) && !!J;
    if (R.st === 'wait') { if (!full) { since = null; return ''; } if (since == null) since = t; if (t - since < WAIT) return ''; R.st = 'count'; tc = t + LEAD; return 'seen'; }
    if (R.st === 'count') {
      if (!full && !R.manual) { if (gone == null) gone = t; if (t - gone > 0.5) { R.st = 'wait'; since = gone = null; return 'lost'; } } else gone = null;
      R.left = Math.min(CD, Math.max(0, tc + CD - t)); R.lead = t < tc; if (t < tc + CD) return ''; R.st = 'rec'; tr = t; return 'go';
    }
    if (R.st !== 'rec') return '';
    const rt = R.t = t - tr;
    // aus dem Bild gegangen: Aufnahme endet, der Weg hinaus zählt nicht mit
    if (!full) { if (lost == null) lost = rt; if (rt - lost > 0.6) return R.frames.length >= 12 ? fin('weg', R.reps ? Math.max(tEnd, Math.min(lost, tEnd + 0.4)) : lost - 0.3) : fin('weg', -1); } else lost = null;
    if (full) {
      R.frames.push({ t: rt, J });
      if (rt <= 0.5 || first.length < 3) first.push(J);
      else {
        if (!A) A = avg(first);
        const d = gap(A, J); top = Math.max(top, d);
        if (!on && d > Math.max(0.3, top * 0.6)) on = true;
        else if (on && d < top * 0.35) { on = false; R.reps++; tEnd = rt; if (!HOLD && R.reps >= N) return fin('reps', rt); }
        // Stillstand nach mindestens einer Wiederholung: 1,5 Sekunden kaum Bewegung
        buf.push({ t: rt, J }); while (buf.length > 2 && rt - buf[1].t >= 0.3) buf.shift();
        const mv = rt - buf[0].t >= 0.25 ? gap(buf[0].J, J) / (rt - buf[0].t) : 1;
        if (!HOLD && R.reps >= 1 && !on && mv < 0.35) { if (still == null) still = rt; if (rt - still >= 1.5) return fin('still', Math.max(tEnd, still)); } else still = null;
      }
    }
    if (HOLD && rt >= HOLD) return fin('hold', rt);
    if (rt >= MAX) return fin('max', rt);
    return '';
  };
  return R;
}
