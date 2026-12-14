// Technik-Check: Auswertung der Körperpunkte (ohne DOM, ohne Kamera).
// Eingabe sind die 33 Punkte von MediaPipe Pose je Bild: { x, y, visibility } mit x/y 0…1 im Bild (y nach unten).
// Feste Regeln je Bewegungsart – keine Diagnose, nur Hinweise zu klar messbaren Winkeln.

const L = { sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27 }; // linke Seite, rechte = +1
const SQUAT = ['kniebeuge_kg', 'sumo_kniebeuge', 'band_kniebeuge', 'goblet', 'kniebeuge_kh', 'kb_sumo', 'kniebeuge', 'frontkniebeuge'];
const PUSH = ['liegestuetz', 'knie_liegestuetz', 'erhoehte_liegestuetz', 'weite_liegestuetz', 'decline_liegestuetz'];
/** Bewegungsart für den Technik-Check oder '' (Übung wird noch nicht unterstützt). */
const IDS = {
  squat: SQUAT, push: PUSH,
  pull: ['klimmzug', 'chinup', 'weite_klimmzug', 'band_klimmzug', 'gewichts_klimmzug', 'explosiv_klimmzug'],
  lunge: ['ausfallschritt', 'rueck_ausfall', 'kh_ausfallschritt', 'lh_ausfall', 'bulgarian_kg', 'bulgarian'],
  dead: ['kreuzheben', 'rdl', 'sumo', 'kh_rdl', 'band_rdl'],
  plank: ['plank', 'plank_hoch'],
  dip: ['dips', 'bank_dips', 'knie_bank_dips', 'erhoehte_bank_dips', 'ring_dips', 'stangen_dips'],
  row: ['lh_rudern', 'kh_rudern', 'kh_rudern_beid', 'kabelrudern', 'tbar', 'kb_rudern', 'band_rudern', 'australian', 'ring_rudern', 'tisch_rudern'],
  press: ['schulterdruecken_lh', 'kh_schulterdruecken', 'kb_press', 'band_schulterdruecken'],
  thrust: ['hip_thrust', 'hip_thrust_kg', 'hip_thrust_kh', 'glute_bridge', 'glute_bridge_hoch', 'glute_bridge_kh'],
};
export const kindOf = (e) => (e && Object.keys(IDS).find((k) => IDS[k].includes(e.id))) || '';

/** Winkel am Punkt b (Grad), asp = Breite/Höhe des Bildes. */
export function ang(a, b, c, asp = 1) {
  const ux = (a.x - b.x) * asp, uy = a.y - b.y, vx = (c.x - b.x) * asp, vy = c.y - b.y;
  const d = Math.hypot(ux, uy) * Math.hypot(vx, vy); if (!d) return 180;
  return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / d))) * 180 / Math.PI;
}
const vis = (p) => p ? (p.visibility == null ? 1 : p.visibility) : 0;
/** Besser sichtbare Körperseite: Punkte als { sh, el, wr, hip, kn, an } und die schwächste Sichtbarkeit. */
export function sidePts(lm, keep) {
  const get = (o) => Object.fromEntries(Object.entries(L).map(([k, i]) => [k, lm[i + o]]));
  const a = get(0), b = get(1), sum = (s) => Object.values(s).reduce((n, p) => n + vis(p), 0), sa = sum(a), sb = sum(b);
  // bei der einmal gewählten Seite bleiben, solange die andere nicht klar besser ist (sonst springt das Signal)
  const o = keep === 0 ? (sb > sa * 1.25 ? 1 : 0) : keep === 1 ? (sa > sb * 1.25 ? 0 : 1) : sa >= sb ? 0 : 1;
  const r = o ? b : a; r._o = o; r.alt = o ? a : b; r.mouth = lm[9] && lm[10] ? { x: (lm[9].x + lm[10].x) / 2, y: (lm[9].y + lm[10].y) / 2 } : null; return r;
}
const cl = (v) => Math.max(0, Math.min(1, v)), VMIN = 0.3;
/** Wirklich im Bild? MediaPipe schätzt auch Punkte außerhalb des Bildes und gibt ihnen teils hohe Sichtbarkeit – deshalb zählt die Lage mit. */
const seen = (p) => (p && p.x > -0.02 && p.x < 1.02 && p.y > -0.02 && p.y < 1.02 ? vis(p) : 0);
const ang3 = (a, b, c) => { const u = [a.x - b.x, a.y - b.y, a.z - b.z], v = [c.x - b.x, c.y - b.y, c.z - b.z], d = Math.hypot(...u) * Math.hypot(...v); return d ? Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / d))) * 180 / Math.PI : 180; };
/** Gelenkwinkel aus Bild (2D) und Raum (3D, MediaPipe-Weltpunkte q): je schräger die Kamera steht (k3 → 1), desto mehr zählt der Raumwinkel. */
const joint = (p, q, n, a, k3) => { const d2 = ang(p[n[0]], p[n[1]], p[n[2]], a); return q ? d2 + (ang3(q[n[0]], q[n[1]], q[n[2]]) - d2) * k3 : d2; };

/** Kniewinkel einer Seite; ohne Füße im Bild aus dem Raumwinkel, sonst aus der Neigung des Oberschenkels. */
const kneeOf = (p, q, a, k3) => {
  const wA = cl((seen(p.an) - VMIN) / 0.3), pT = q ? ang3(q.hip, q.kn, q.an) : 180 - ang({ x: p.kn.x, y: p.kn.y - 1 }, p.kn, p.hip, a) * 1.15;
  return wA * joint(p, q, ['hip', 'kn', 'an'], a, k3) + (1 - wA) * pT;
};
const lean = (p, a) => Math.round(ang({ x: p.hip.x, y: p.hip.y - 1 }, p.hip, p.sh, a));

export const TEXT = {
  high: ['Höhe', 'Zieh höher – das Kinn soll über die Stange', 'Höher'], hang: ['Unten strecken', 'Unten die Arme fast ganz strecken', 'Ganz aushängen'],
  pullin: ['Zugweg', 'Zieh weiter – die Ellbogen eng nach hinten', 'Weiter ziehen'], ext: ['Strecken', 'Vorn die Arme fast ganz strecken', 'Arme strecken'],
  low: ['Ablassen', 'Lass die Hände tiefer ab – etwa bis auf Ohrhöhe', 'Tiefer ablassen'], lockout: ['Ausdrücken', 'Drück oben ganz aus – so hoch wie bei deiner besten Wiederholung', 'Ganz hoch'],
  thrust: ['Hüfte', 'Drück die Hüfte ganz hoch – Oberkörper und Oberschenkel in einer Linie', 'Hüfte höher'],
  hipup: ['Aufrichten', 'Oben die Hüfte ganz strecken und aufrecht stehen', 'Hüfte strecken'], arms: ['Arme', 'Arme lang lassen – nicht mit den Armen ziehen', 'Arme lang'],
  depth: ['Tiefe', 'Geh tiefer', 'Tiefer'], lock: ['Oben ganz strecken', 'Oben ganz strecken', 'Ganz strecken'],
  lean: ['Oberkörper', 'Brust aufrichten, Oberkörper nicht so weit vorkippen', 'Brust hoch'],
  sag: ['Körperlinie', 'Hüfte hängt durch – Bauch und Po anspannen', 'Hüfte hoch'], pike: ['Körperlinie', 'Hüfte zu hoch – Körper in eine Linie bringen', 'Hüfte runter'],
  fast: ['Tempo', 'Langsamer und kontrollierter ablassen', 'Langsamer'],
};
const KINDS = {
  squat: {
    name: 'Kniebeuge', view: 'Stell das Handy seitlich oder schräg auf. Am besten ist der ganze Körper im Bild – es geht auch ohne Füße.', miss: 'Schultern und Hüfte müssen im Bild sein',
    // Wie viel ist zu sehen? 0 = alles, 1 = Füße fehlen, 2 = auch die Knie fehlen, −1 = zu wenig
    mode: (p) => seen(p.sh) >= VMIN && seen(p.hip) >= VMIN ? (seen(p.kn) >= VMIN ? (seen(p.an) >= 0.45 ? 0 : 1) : 2) : -1,
    // Leitwinkel: Kniewinkel; ohne Füße aus der Neigung des Oberschenkels, ohne Knie aus dem Absinken der Schulter geschätzt
    sig: (p, a, T, q, k3) => {
      const wA = cl((seen(p.an) - VMIN) / 0.3), wK = cl((seen(p.kn) - VMIN) / 0.3), knee = joint(p, q, ['hip', 'kn', 'an'], a, k3);
      // Füße nicht im Bild: der Raumwinkel bleibt brauchbar; ohne ihn die Neigung des Oberschenkels
      const pT = q ? ang3(q.hip, q.kn, q.an) : 180 - ang({ x: p.kn.x, y: p.kn.y - 1 }, p.kn, p.hip, a) * 1.15;
      const len = Math.hypot((p.sh.x - p.hip.x) * a, p.sh.y - p.hip.y); T.len = Math.max(T.len || 0, len); T.y0 = T.y0 == null ? p.sh.y : Math.min(T.y0 + 0.0004, p.sh.y);
      const pS = 175 - 105 * Math.max(0, (p.sh.y - T.y0) / (T.len || 1));
      return wK * (wA * knee + (1 - wA) * pT) + (1 - wK) * pS;
    }, down: 125,
    ok: (p, a) => Math.abs(p.sh.y - p.hip.y) > Math.abs(p.sh.x - p.hip.x) * a * 0.7 ? '' : 'Stell dich aufrecht hin',
    // Messwerte am tiefsten Punkt
    at: (p, a) => ({ lean: Math.round(ang({ x: p.hip.x, y: p.hip.y - 1 }, p.hip, p.sh, a)) }),
    faults: (r) => [r.mode < 2 && r.min > 108 + 6 * r.mode && 'depth', r.lean > 60 && 'lean', r.mode < 2 && r.top < 145 && 'lock', r.dur < 0.7 && 'fast'].filter(Boolean),
    crit: [['depth', 'Tief genug (Oberschenkel etwa waagerecht)'], ['lean', 'Oberkörper bleibt aufrecht'], ['lock', 'Oben ganz gestreckt'], ['fast', 'Ruhiges Tempo']],
  },
  push: {
    name: 'Liegestütz', view: 'Stell das Handy seitlich oder schräg auf den Boden. Arme, Schultern und Hüfte müssen im Bild sein.', miss: 'Arme, Schultern und Hüfte müssen im Bild sein',
    mode: (p) => ['sh', 'el', 'wr', 'hip'].every((n) => seen(p[n]) >= VMIN) ? (seen(p.kn) >= VMIN ? 0 : 1) : -1,
    sig: (p, a, T, q, k3) => joint(p, q, ['sh', 'el', 'wr'], a, k3), down: 120,
    ok: (p, a) => Math.abs(p.sh.x - p.hip.x) * a > Math.abs(p.sh.y - p.hip.y) * 0.8 || Math.abs(p.sh.y - p.hip.y) < 0.22 ? '' : 'Geh in die Liegestütz-Position',
    at: (p, a) => {
      const end = vis(p.an) > 0.5 ? p.an : p.kn, line = ang(p.sh, p.hip, end, a);
      // Hüfte unter der Linie Schulter–Fuß (y nach unten größer) = hängt durch
      const t = (p.hip.x - p.sh.x) / ((end.x - p.sh.x) || 1e-6), yl = p.sh.y + (end.y - p.sh.y) * t;
      return { line: Math.round(line), sagging: p.hip.y > yl ? 1 : 0 };
    },
    faults: (r) => [r.min > 105 && 'depth', r.mode < 1 && r.line < 158 && (r.sagging ? 'sag' : 'pike'), r.top < 142 && 'lock', r.dur < 0.6 && 'fast'].filter(Boolean),
    crit: [['depth', 'Tief genug (Ellbogen etwa 90°)'], ['sag', 'Körper bleibt eine Linie'], ['lock', 'Oben ganz gestreckt'], ['fast', 'Ruhiges Tempo']],
  },
  pull: {
    name: 'Klimmzug', view: 'Stell das Handy vor oder hinter dich, schräg geht auch. Hände, Arme und Schultern müssen im Bild sein – die Beine nicht.', miss: 'Hände und Schultern müssen im Bild sein',
    mode: (p) => ['sh', 'el', 'wr'].every((n) => seen(p[n]) >= VMIN) ? 0 : -1,
    // Leitwert: Abstand Schulter–Hand in der Höhe, gemessen am eigenen Aushängen (180 = ganz unten). Gilt aus jeder Blickrichtung.
    sig: (p, a, T) => {
      const b = p.alt, two = seen(b.sh) >= VMIN && seen(b.wr) >= VMIN, d = two ? (p.sh.y - p.wr.y + b.sh.y - b.wr.y) / 2 : p.sh.y - p.wr.y;
      // größter Abstand bisher; ein einzelner Ausreißer zählt nicht (der kleinere von zwei Bildern in Folge)
      T.arm = Math.max(T.arm || 0.02, Math.min(d, T.dp ?? d)); T.dp = d; const wy = two ? (p.wr.y + b.wr.y) / 2 : p.wr.y; if (p.mouth) T.cm = Math.min(T.cm ?? 9, (p.mouth.y - wy) / T.arm);
      return 180 * cl(d / T.arm);
    }, down: 110,
    // erst zählen, wenn die Arme lang nach oben gehen (sonst zählt schon das Hochgreifen)
    ok: (p, a) => p.sh.y - p.wr.y > 0.55 * Math.hypot((p.sh.x - p.hip.x) * a, p.sh.y - p.hip.y) ? '' : 'Häng dich an die Stange',
    // Kinn über der Stange? Mund im Vergleich zur Höhe der Hände, in Armlängen (kleiner = höher)
    at: (p, a, q, k3, T) => ({ chin: T.cm == null ? 0 : +T.cm.toFixed(2) }),
    faults: (r) => [r.chin > 0.12 && 'high', r.top < 150 && 'hang', r.dur < 0.6 && 'fast'].filter(Boolean),
    crit: [['high', 'Hoch genug (Kinn über die Stange)'], ['hang', 'Unten fast ganz gestreckt'], ['fast', 'Ruhiges Tempo']],
  },
  lunge: {
    name: 'Ausfallschritt', view: 'Stell das Handy seitlich oder schräg auf. Am besten ist der ganze Körper im Bild – es geht auch ohne Füße.', miss: 'Schultern, Hüfte und Knie müssen im Bild sein',
    mode: (p) => ['sh', 'hip', 'kn'].every((n) => seen(p[n]) >= VMIN) ? (seen(p.an) >= 0.45 ? 0 : 1) : -1,
    // Leitwinkel: das stärker gebeugte Knie (beim Ausfallschritt beugen beide Beine)
    sig: (p, a, T, q, k3) => { const b = p.alt, k = kneeOf(p, q, a, k3); return seen(b.hip) >= VMIN && seen(b.kn) >= VMIN ? Math.min(k, kneeOf(b, q && q.alt, a, k3)) : k; }, down: 125,
    ok: (p, a) => Math.abs(p.sh.y - p.hip.y) > Math.abs(p.sh.x - p.hip.x) * a * 0.7 ? '' : 'Stell dich aufrecht hin',
    at: (p, a) => ({ lean: lean(p, a) }),
    faults: (r) => [r.min > 112 + 6 * r.mode && 'depth', r.lean > 42 && 'lean', r.top < 138 && 'lock', r.dur < 0.7 && 'fast'].filter(Boolean),
    crit: [['depth', 'Tief genug (Knie etwa 90°)'], ['lean', 'Oberkörper bleibt aufrecht'], ['lock', 'Oben ganz aufgerichtet'], ['fast', 'Ruhiges Tempo']],
  },
  dead: {
    name: 'Kreuzheben', view: 'Stell das Handy seitlich oder schräg auf, von vorn geht auch. Schultern und Hüfte müssen im Bild sein, am besten auch die Knie.', miss: 'Schultern und Hüfte müssen im Bild sein',
    note: 'Ob der Rücken gerade bleibt, kann die Kamera nicht sicher beurteilen – achte selbst darauf oder lass jemanden zuschauen.',
    mode: (p) => seen(p.sh) >= VMIN && seen(p.hip) >= VMIN ? (seen(p.kn) >= VMIN ? (seen(p.an) >= 0.45 ? 0 : 1) : 2) : -1,
    // Leitwinkel: Hüftwinkel (Schulter–Hüfte–Knie); ohne Knie im Bild der Raumwinkel, sonst die Neigung des Oberkörpers.
    // lift: die erste Wiederholung darf unten beginnen (Stange liegt am Boden).
    sig: (p, a, T, q, k3) => { const wK = cl((seen(p.kn) - VMIN) / 0.3); return wK * joint(p, q, ['sh', 'hip', 'kn'], a, k3) + (1 - wK) * (q ? ang3(q.sh, q.hip, q.kn) : 180 - lean(p, a)); }, down: 120, lift: true,
    ok: () => '',
    at: (p, a, q, k3) => ({ arm: Math.round(joint(p, q, ['sh', 'el', 'wr'], a, k3)) }),
    faults: (r) => [r.top < 156 && 'hipup', r.arm < 135 && 'arms', r.dur < 0.8 && 'fast'].filter(Boolean),
    crit: [['hipup', 'Oben ganz aufgerichtet'], ['arms', 'Arme bleiben lang'], ['fast', 'Ruhiges Tempo']],
  },
  dip: {
    name: 'Dips', view: 'Stell das Handy seitlich oder schräg auf. Schultern, Ellbogen und Hände müssen im Bild sein – die Beine nicht.', miss: 'Schultern, Ellbogen und Hände müssen im Bild sein',
    mode: (p) => ['sh', 'el', 'wr'].every((n) => seen(p[n]) >= VMIN) ? 0 : -1,
    sig: (p, a, T, q, k3) => joint(p, q, ['sh', 'el', 'wr'], a, k3), down: 115,
    ok: (p) => p.wr.y > p.sh.y ? '' : 'Geh in den Stütz',
    at: () => ({}),
    faults: (r) => [r.min > 115 && 'depth', r.top < 138 && 'lock', r.dur < 0.6 && 'fast'].filter(Boolean),
    crit: [['depth', 'Tief genug (Ellbogen etwa 90°)'], ['lock', 'Oben gestreckt'], ['fast', 'Ruhiges Tempo']],
  },
  row: {
    name: 'Rudern', view: 'Stell das Handy seitlich oder schräg auf. Schulter, Ellbogen und Hand der Kamera-Seite müssen im Bild sein.', miss: 'Schulter, Ellbogen und Hand müssen im Bild sein',
    mode: (p) => ['sh', 'el', 'wr'].every((n) => seen(p[n]) >= VMIN) ? 0 : -1,
    // Leitwinkel: Ellbogen der besser sichtbaren Seite – gestreckt = vorn, gebeugt = herangezogen
    sig: (p, a, T, q, k3) => joint(p, q, ['sh', 'el', 'wr'], a, k3), down: 115,
    ok: () => '',
    at: () => ({}),
    faults: (r) => [r.min > 110 && 'pullin', r.top < 138 && 'ext', r.dur < 0.6 && 'fast'].filter(Boolean),
    crit: [['pullin', 'Weit genug herangezogen'], ['ext', 'Vorn fast ganz gestreckt'], ['fast', 'Ruhiges Tempo']],
  },
  press: {
    name: 'Schulterdrücken', view: 'Stell das Handy vor dich, schräg oder seitlich geht auch. Hände, Schultern und Hüfte müssen im Bild sein – auch wenn die Arme oben sind.', miss: 'Hände, Schultern und Hüfte müssen im Bild sein',
    mode: (p) => ['sh', 'wr', 'hip'].every((n) => seen(p[n]) >= VMIN) ? 0 : -1,
    // Leitwert: Höhe der Hände über den Schultern, gemessen an der eigenen größten Höhe (180 = ganz oben). Beginnt unten (lift).
    sig: (p, a, T) => {
      const b = p.alt, two = seen(b.sh) >= VMIN && seen(b.wr) >= VMIN, d = Math.max(0, two ? (p.sh.y - p.wr.y + b.sh.y - b.wr.y) / 2 : p.sh.y - p.wr.y);
      const tl = Math.hypot((p.sh.x - p.hip.x) * a, p.sh.y - p.hip.y); T.arm = Math.max(T.arm || 0, 0.6 * tl, Math.min(d, T.dp ?? d)); T.dp = d;
      return 180 * cl(d / T.arm);
    }, down: 110, lift: true, travel: 90, // das Hochnehmen der Hanteln auf Schulterhöhe ist noch keine Wiederholung
    ok: (p, a) => Math.abs(p.sh.y - p.hip.y) > Math.abs(p.sh.x - p.hip.x) * a * 0.7 ? '' : 'Setz oder stell dich aufrecht hin',
    at: () => ({}),
    faults: (r) => [r.min > 80 && 'low', r.top < 150 && 'lockout', r.dur < 0.6 && 'fast'].filter(Boolean),
    crit: [['low', 'Weit genug abgelassen'], ['lockout', 'Oben ganz ausgedrückt'], ['fast', 'Ruhiges Tempo']],
  },
  thrust: {
    name: 'Hip Thrust', view: 'Stell das Handy seitlich auf den Boden. Schultern, Hüfte und Knie müssen im Bild sein.', miss: 'Schultern, Hüfte und Knie müssen im Bild sein',
    mode: (p) => ['sh', 'hip', 'kn'].every((n) => seen(p[n]) >= VMIN) ? 0 : -1,
    // Leitwinkel: Hüftwinkel; beginnt unten (lift), der Weg ist kürzer als bei anderen Übungen (travel)
    sig: (p, a, T, q, k3) => joint(p, q, ['sh', 'hip', 'kn'], a, k3), down: 135, lift: true, travel: 28,
    ok: () => '',
    at: () => ({}),
    faults: (r) => [r.top < 155 && 'thrust', r.dur < 0.6 && 'fast'].filter(Boolean),
    crit: [['thrust', 'Hüfte oben ganz gestreckt'], ['fast', 'Ruhiges Tempo']],
  },
  plank: {
    name: 'Plank', view: 'Stell das Handy seitlich oder schräg auf den Boden. Schultern, Hüfte und Beine müssen im Bild sein.', miss: 'Schultern, Hüfte und Beine müssen im Bild sein', hold: true,
    mode: (p) => seen(p.sh) >= VMIN && seen(p.hip) >= VMIN && (seen(p.kn) >= VMIN || seen(p.an) >= VMIN) ? 0 : -1,
    ok: (p, a, q) => (q ? Math.abs(q.sh.y - q.hip.y) < 0.62 * Math.hypot(q.sh.x - q.hip.x, q.sh.y - q.hip.y, q.sh.z - q.hip.z) : Math.abs(p.sh.x - p.hip.x) * a > Math.abs(p.sh.y - p.hip.y) * 0.8) ? '' : 'Geh in den Stütz',
    // Körperlinie Schulter–Hüfte–Fuß; darunter = Hüfte hängt, darüber = Hüfte zu hoch
    sig: (p, a, T, q, k3) => {
      const n = seen(p.an) >= 0.45 ? 'an' : 'kn', e = p[n], t = (p.hip.x - p.sh.x) / ((e.x - p.sh.x) || 1e-6);
      let sag = p.hip.y > p.sh.y + (e.y - p.sh.y) * t;
      if (q && k3 > 0.5) { const u = q[n], l = Math.hypot(u.x - q.sh.x, u.z - q.sh.z) || 1e-6, tt = Math.hypot(q.hip.x - q.sh.x, q.hip.z - q.sh.z) / l; sag = q.hip.y > q.sh.y + (u.y - q.sh.y) * tt; }
      T.sag = sag; return joint(p, q, ['sh', 'hip', n], a, k3);
    }, line: 155,
    crit: [['sag', 'Hüfte hängt nicht durch'], ['pike', 'Hüfte nicht zu hoch']],
  },
};
export const kindInfo = (k) => KINDS[k];

/** Verfolgt einen Satz: push(lm, t, asp) je Bild → { ready, hint, reps, rep? } ; summary() am Ende. */
export class Tracker {
  constructor(kind) { this.k = KINDS[kind]; this.kind = kind; this.reps = []; this.ph = 'up'; this.s = null; this.cur = null; this.top = 0; this.lost = 0; this.sd = null; this.tOk = -9; this.rough = 0; }
  /** lm = Bildpunkte, w = MediaPipe-Weltpunkte (3D, optional) */
  push(lm, t, asp = 1, w = null) {
    const K = this.k, p = lm && sidePts(lm, this.sd), md = p ? K.mode(p) : -1;
    // Kurze Aussetzer (verdeckt, unscharf, kurz aus dem Bild) überbrücken: bis 1,2 s gilt der letzte Stand weiter
    if (md < 0) { if (t - this.tOk < 1.2) return { ready: true, hold: true, hint: '', reps: this.reps.length, sig: this.s, bottom: this.ph === 'down' }; this.lost++; return { ready: false, hint: K.miss, reps: this.reps.length }; }
    // Ausgangshaltung nur einmal prüfen – danach nie wieder blockieren (wer sich beim Absenken vorbeugt, soll trotzdem gezählt werden)
    const q0 = w ? Object.fromEntries(Object.entries(L).map(([k, i]) => [k, w[i + p._o]])) : null;
    if (!this.was) { const bad = K.ok(p, asp, q0); if (bad) return { ready: false, hint: bad, reps: 0 }; this.was = true; }
    this.lost = 0; this.sd = p._o; this.tOk = t; this.rough = Math.max(this.rough, md); if (this.cur) this.cur.mode = Math.max(this.cur.mode || 0, md);
    // Wie schräg steht die Kamera? Schulterbreite im Bild gegen die Rumpflänge: 0 = genau seitlich, 1 = deutlich schräg oder von vorn
    const q = q0, ls = lm[L.sh], rs = lm[L.sh + 1]; if (q) q.alt = Object.fromEntries(Object.entries(L).map(([k, i]) => [k, w[i + 1 - p._o]]));
    const k3 = q && ls && rs ? cl((Math.abs(ls.x - rs.x) * asp / (Math.hypot((p.sh.x - p.hip.x) * asp, p.sh.y - p.hip.y) || 1) - 0.2) / 0.3) : 0;
    // Ausreißer einzelner Bilder dämpfen: Mittelwert der letzten drei ohne den extremsten
    // (nur bei flüssiger Bildfolge – auf langsamen Geräten würde das die Bewegung verschlucken)
    const r0 = K.sig(p, asp, this, q, k3), h = this.hist = [...(this.hist || []), [r0, t]].slice(-3), raw = h.length < 3 || t - h[0][1] > 0.25 ? r0 : h.map((x) => x[0]).sort((x, y) => x - y)[1];
    const dt = this.tp == null ? 0 : t - this.tp, al = dt > 0 ? 1 - Math.exp(-dt / 0.09) : 0.5; this.tp = t; this.s = this.s == null ? raw : this.s + (raw - this.s) * al; const s = this.s;
    let rep = null;
    if (K.hold) {
      // Halteübung: Zeit in der Position zählen, getrennt nach guter Linie / Hüfte hängt / Hüfte zu hoch
      const H = this.H || (this.H = { t: 0, ok: 0, sag: 0, pike: 0 }), inPos = !K.ok(p, asp, q), state = s >= K.line ? 'ok' : this.sag ? 'sag' : 'pike';
      if (inPos && dt > 0) { const d = Math.min(dt, 0.5); H.t += d; H[state] += d; }
      return { ready: true, hint: inPos ? '' : 'Pause – geh wieder in den Stütz', reps: Math.floor(H.t), sig: s, bottom: inPos && state !== 'ok', state: inPos ? state : '', secs: true };
    }
    // Übungen, die unten beginnen (Kreuzheben vom Boden): das erste Aufrichten zählt als Wiederholung
    if (K.lift && !this.first && this.ph === 'up' && !this.reps.length) {
      if (this.lo == null || s < this.lo) { this.lo = s; this.tLo = t; this.lTop = s; this.tLT = t; this.loM = K.at(p, asp, q, k3, this); }
      if (s > this.lTop) { this.lTop = s; this.tLT = t; }
      // oben angekommen: 0,4 s kein Anstieg mehr oder es geht schon wieder abwärts
      if (this.lTop - this.lo >= (K.travel || 40) && (t - this.tLT > 0.4 || s < this.lTop - 12)) {
        const r = { n: 1, min: Math.round(this.lo), top: Math.round(this.lTop), dur: +((this.tLT - this.tLo) * 2).toFixed(2), tMin: this.tLo, mode: md, ...this.loM };
        r.faults = K.faults(r); this.reps.push(r); rep = r; this.first = true;
      }
    }
    if (this.ph === 'up') {
      this.top = Math.max(this.top, s);
      if (s < this.top - Math.min(25, (K.travel || 40) * 0.6) && s < K.down + 25) { this.ph = 'down'; this.first = true; this.cm = null; this.cur = { t0: t, min: s, top0: this.top, m: K.at(p, asp, q, k3, this), tMin: t, mode: md }; }
    } else if (this.ph === 'down') {
      const c = this.cur;
      if (s < c.min) { c.min = s; c.m = K.at(p, asp, q, k3, this); c.tMin = t; }
      if (s > c.min + Math.max(18, (c.top0 - c.min) * 0.6)) { this.ph = 'rise'; c.peak = s; c.tPeak = t; }
    } else {
      // Hochkommen verfolgen, bis der Winkel 0,4 s nicht mehr steigt oder es wieder abwärts geht
      const c = this.cur;
      if (s > c.peak) { c.peak = s; c.tPeak = t; }
      if (t - c.tPeak > 0.4 || s < c.peak - 12) {
        const r = { n: this.reps.length + 1, min: Math.round(c.min), top: Math.round(c.peak), dur: +(c.tPeak - c.t0).toFixed(2), tMin: c.tMin, mode: c.mode || 0, ...c.m };
        // nur echte Wiederholungen zählen: ein kleines Wippen (weniger als 40° Weg) ist keine
        // Übungen, die unten beginnen, werden am Weg nach oben gemessen (ein kleiner Ruck davor soll die erste Wiederholung nicht verschlucken)
        if ((K.lift ? c.peak : c.top0) - c.min >= (K.travel || 40)) { r.faults = K.faults(r); this.reps.push(r); rep = r; }
        this.ph = 'up'; this.cur = null; this.top = c.peak;
      }
    }
    return { ready: true, hint: '', reps: this.reps.length, rep, sig: s, bottom: this.ph === 'down' };
  }
  summary() {
    // eine Wiederholung, die beim Beenden gerade oben ankommt, zählt noch mit
    if (this.ph === 'rise' && this.cur && this.cur.peak - this.cur.min >= Math.max(this.k.travel || 40, 0.7 * (this.cur.top0 - this.cur.min))) { const c = this.cur, r = { n: this.reps.length + 1, min: Math.round(c.min), top: Math.round(c.peak), dur: +(c.tPeak - c.t0).toFixed(2), tMin: c.tMin, mode: c.mode || 0, ...c.m }; r.faults = this.k.faults(r); this.reps.push(r); this.ph = 'up'; this.cur = null; }
    if (this.k.hold) {
      const H = this.H || { t: 0, ok: 0, sag: 0, pike: 0 }, K = this.k, n = Math.round(H.t), sh = (k) => (H.t ? H[k] / H.t : 0);
      const crit = K.crit.map(([key, label]) => ({ key, label, bad: Math.round(H[key]), ok: n > 0 && sh(key) <= 0.2 }));
      const tips = ['sag', 'pike'].filter((k) => sh(k) > 0.2).sort((a, b) => H[b] - H[a]).map((k) => ({ key: k, text: TEXT[k][1], n: Math.round(H[k]) }));
      return { kind: this.kind, name: K.name, rough: 0, reps: n, secs: true, crit, tips, worst: null, score: n ? Math.round(sh('ok') * 100) : 0, list: [] };
    }
    // eine Wiederholung, die unten begann und beim Beenden gerade oben ankommt
    if (this.k.lift && !this.first && !this.reps.length && this.lo != null && this.lTop - this.lo >= (this.k.travel || 40)) { const r = { n: 1, min: Math.round(this.lo), top: Math.round(this.lTop), dur: +((this.tLT - this.tLo) * 2).toFixed(2), tMin: this.tLo, mode: 0, ...this.loM }; r.faults = this.k.faults(r); this.reps.push(r); }
    const K = this.k, n = this.reps.length, cnt = {};
    for (const r of this.reps) for (const f of r.faults) cnt[f] = (cnt[f] || 0) + 1;
    const crit = K.crit.map(([key, label]) => { const keys = key === 'sag' ? ['sag', 'pike'] : [key], bad = keys.reduce((a, k) => a + (cnt[k] || 0), 0); return { key, label, bad, ok: n > 0 && bad <= Math.floor(n / 4) }; });
    const tips = Object.entries(cnt).filter(([, c]) => c > Math.floor(n / 4)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, c]) => ({ key: k, text: TEXT[k][1], n: c }));
    const worst = this.reps.slice().sort((a, b) => b.faults.length - a.faults.length || b.min - a.min)[0] || null;
    return { kind: this.kind, name: K.name, note: K.note || '', rough: this.kind === 'squat' ? this.rough : 0, reps: n, crit, tips, worst, score: n ? Math.round(crit.filter((c) => c.ok).length / crit.length * 100) : 0, list: this.reps };
  }
}

/** Künstliche Körperpunkte für Tests: tiefe 0…1 (0 = oben), opt verändert die Haltung. */
export function fake(kind, d, opt = {}) {
  const lm = [...Array(33)].map(() => ({ x: 0.5, y: 0.5, visibility: 0.1 })), set = (k, x, y) => { lm[L[k]] = { x, y, visibility: 0.95 }; };
  const rad = (g) => g * Math.PI / 180;
  if (kind === 'pull') {
    const y = 0.12 + 0.3 * (1 - d * (opt.depth ?? 0.75)); lm[9] = { x: 0.45, y: y - 0.07, visibility: 0.9 }; lm[10] = { x: 0.47, y: y - 0.07, visibility: 0.9 }; set('wr', 0.42, 0.12); set('sh', 0.46, y); set('el', 0.38, (0.12 + y) / 2); set('hip', 0.47, y + 0.25); set('kn', 0.47, y + 0.42); set('an', 0.47, y + 0.58);
  } else if (kind === 'dip' || kind === 'row') {
    const el = (opt.top ?? 170) - d * (opt.depth ?? 85), ua = 0.14, fa = 0.14, s = { x: 0.5, y: 0.3 }, g = rad(180 - el);
    set('sh', s.x, s.y); set('el', s.x, s.y + ua); set('wr', s.x + Math.sin(g) * fa, s.y + ua + Math.cos(g) * fa); set('hip', 0.5, 0.56); set('kn', 0.5, 0.74); set('an', 0.5, 0.9);
  } else if (kind === 'press') {
    const h = 0.03 + (opt.low ?? 0) + d * ((opt.top ?? 0.3) - 0.03 - (opt.low ?? 0)); set('sh', 0.45, 0.4); set('hip', 0.46, 0.66); set('kn', 0.46, 0.8); set('an', 0.46, 0.94); set('wr', 0.38, 0.4 - h); set('el', 0.36, 0.4 - h / 2 + 0.05);
  } else if (kind === 'thrust') {
    const hp = 120 + d * ((opt.top ?? 176) - 120), s = { x: 0.25, y: 0.6 }, tr = 0.22, th = 0.2, hip = { x: s.x + tr * Math.cos(rad((180 - hp) * 0.5)), y: s.y + tr * Math.sin(rad((180 - hp) * 0.5)) };
    const g = rad((180 - hp) * 0.5); set('sh', s.x, s.y); set('hip', hip.x, hip.y); set('kn', hip.x + th * Math.cos(g), hip.y - th * Math.sin(g)); set('an', hip.x + th * Math.cos(g), 0.85); set('el', 0.2, 0.62); set('wr', 0.18, 0.7);
  } else if (kind === 'dead') {
    const hp = (opt.top ?? 176) - d * (opt.depth ?? 85), hip = { x: 0.5, y: 0.55 }, tr = 0.26, g = rad(180 - hp);
    set('an', 0.5, 0.92); set('kn', 0.5, 0.74); set('hip', hip.x, hip.y); const s = { x: hip.x + Math.sin(g) * tr, y: hip.y - Math.cos(g) * tr }; set('sh', s.x, s.y);
    const bend = opt.arm ?? 0; set('el', s.x + bend * 0.08, s.y + 0.11); set('wr', s.x, s.y + 0.22 - bend * 0.1);
  } else if (kind === 'plank') {
    const s = { x: 0.25, y: 0.7 }, an = { x: 0.85, y: 0.82 }; set('sh', s.x, s.y); set('an', an.x, an.y); set('el', 0.25, 0.82); set('wr', 0.17, 0.82);
    set('hip', 0.55, 0.76 + (opt.sag ?? 0)); set('kn', 0.7, 0.79 + (opt.sag ?? 0) / 2);
    if (opt.stand) { set('sh', 0.5, 0.2); set('hip', 0.5, 0.5); set('kn', 0.5, 0.7); set('an', 0.5, 0.9); }
  } else if (kind === 'squat' || kind === 'lunge') {
    const kn = 178 - d * (opt.depth ?? 95), an = { x: 0.5, y: 0.9 }, sh = 0.22, th = 0.22, tr = 0.26;
    const a1 = rad((180 - kn) * 0.45), knee = { x: an.x + Math.sin(a1) * sh, y: an.y - Math.cos(a1) * sh };
    const a2 = a1 - rad(180 - kn), hip = { x: knee.x + Math.sin(a2) * th, y: knee.y - Math.cos(a2) * th };
    const le = rad(d * (opt.lean ?? 35)), s = { x: hip.x + Math.sin(le) * tr, y: hip.y - Math.cos(le) * tr };
    set('an', an.x, an.y); if (opt.cut) lm[L.an] = { x: an.x, y: 1.1, visibility: 0.6 }; set('kn', knee.x, knee.y); set('hip', hip.x, hip.y); set('sh', s.x, s.y); set('el', s.x + 0.05, s.y + 0.1); set('wr', s.x + 0.12, s.y + 0.05);
  } else {
    const el = (opt.top ?? 172) - d * (opt.depth ?? 90), ua = 0.12, fa = 0.12, wr = { x: 0.3, y: 0.85 };
    const h = Math.sqrt(Math.max(0, ua * ua + fa * fa - 2 * ua * fa * Math.cos(rad(el)))), s = { x: 0.3, y: wr.y - h }, an = { x: 0.85, y: 0.84 };
    const mid = { x: (s.x + an.x) / 2, y: (s.y + an.y) / 2 + (opt.sag ?? 0) * d };
    set('wr', wr.x, wr.y); set('sh', s.x, s.y); set('an', an.x, an.y); set('hip', mid.x, mid.y); set('kn', (mid.x + an.x) / 2, (mid.y + an.y) / 2);
    // Ellbogen so, dass der Winkel stimmt: auf der Mittelsenkrechten von Schulter–Hand
    const off = Math.sqrt(Math.max(0, ua * ua - (h / 2) * (h / 2))); set('el', s.x + off, s.y + h / 2);
  }
  return lm;
}
