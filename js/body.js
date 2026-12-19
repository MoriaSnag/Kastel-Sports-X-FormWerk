// 3D-Figur: stellt die menschliche Figur (CC0, Quaternius „Universal Base Characters“) für jede Bewegung aus anim.js in Pose und zeichnet es.
// Die Bewegungen bleiben als zwei Haltungen in der Seitenansicht beschrieben (MOVES); hier werden daraus
// Winkel gelesen, mit den echten Körpermaßen neu aufgebaut, am Kontaktpunkt verankert und per IK auf das Skelett gelegt.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { moveOf, joints, phase, keyTimes, L, _test, ownReset } from './anim.js';
import { musclesOf, MUSF } from './plans.js';
import { ROM, GIRDLE, clampRom, reachOver } from './rom.js';

const V3 = THREE.Vector3, Qn = THREE.Quaternion;
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const W = 900, H = 600, TH = 200;
const PICK = ['Head', 'spine_03', 'pelvis', ...['l', 'r'].flatMap((s) => ['upperarm_', 'lowerarm_', 'hand_', 'thigh_', 'calf_', 'foot_'].map((n) => n + s))];
/** Aussehen: Hauttöne (Faktor auf die Hauttextur), Haarfarben, Frisuren je Geschlecht (Datei models/haar_<x>.gltf). */
/** Stil der Figur: studio = einfarbig ohne Textur wie in Kastel Sports (Standard), sport = bisherige Figur mit Haut-Textur, Sportkleidung und Haaren. */
export const FSTYLES = { studio: 'Studio (einfarbig)', sport: 'Sportlich (bisherige Figur)' };
/** Hauttöne: [Farbe im Studio-Stil, Name, Faktor auf die Haut-Textur im Sport-Stil]. Abstufungen wie SKINS in Kastel Sports, dazu das neutrale Studio-Grau. */
export const TONES = { studio: ['#d8d2ca', 'Studio'], sehrhell: ['#efcdb4', 'Sehr hell', [1.7, 1.56, 1.47]], hell: ['#e2b592', 'Hell', [1.5, 1.38, 1.3]], mittel: ['#d2a27a', 'Mittel', [1.2, 1.12, 1.07]], gebraeunt: ['#b07a50', 'Gebräunt', [1, 1, 1]], dunkel: ['#7f5134', 'Dunkel', [0.62, 0.54, 0.5]], tief: ['#4e3020', 'Sehr dunkel', [0.4, 0.33, 0.3]] };
export const HCOLS = { braun: [0x6b4a36, 'Braun'], schwarz: [0x26211f, 'Schwarz'], blond: [0xd9b26a, 'Blond'], rot: [0xa5502a, 'Rot'], grau: [0xa9a9ad, 'Grau'] };
export const HAIRS = { m: { kurz: 'Kurz', buzz: 'Sehr kurz', ohne: 'Glatze' }, f: { dutt: 'Dutt', lang: 'Lang', buzz_f: 'Sehr kurz', ohne: 'Ohne' } };
/** Statur aus Größe und Gewicht: 0 = Ausgangsfigur, negativ schlanker, positiv fülliger (je 10 BMI-Punkte = 1). */
export function fatOf(kg, cm, sex) { if (!(kg > 0) || !(cm > 0)) return 0; const b = kg / (cm / 100) ** 2; return Math.max(-0.7, Math.min(2.2, (b - (sex === 'f' ? 22 : 24)) / 10)); }
// Wo die Figur zu- oder abnimmt: Knochen-Muster → Meter je Statur-Einheit, Zuschlag für die Vorderseite (Bauch)
const FAT = [[/^spine_01/, 0.04, 0.9], [/^pelvis/, 0.034, 0.35], [/^spine_02/, 0.034, 0.5], [/^spine_03/, 0.02, 0.2], [/^thigh/, 0.022, 0], [/^calf/, 0.008, 0], [/^clavicle/, 0.012, 0], [/^upperarm/, 0.012, 0], [/^lowerarm/, 0.006, 0], [/^neck/, 0.01, 0]];
const COL = { hair: 0x6b4a36, cloth: 0x232733, hot: 0xff7a2f, steel: 0x8b94a8, dark: 0x3b4152, wood: 0x5a6074 };
let B = null, find = null, cache = new Map(), az = 0, failed = false, pace = null, breath = 0, reviving = false;
const CACHE_MAX = 120; // Standbilder im Speicher (je ca. 160 KB); ältere fallen heraus und werden bei Bedarf neu gemalt.

// Welche Körperteile leuchten bei welchem Muskel? [Knochen-Muster, Seite: 1 vorn, -1 hinten, 0 beide, Abstand zum Gelenk]
// Feine Muskeln aus MUSF (plans.js); primäre leuchten kräftig, sekundäre schwächer.
const HOT = {
  brust: [[/^(spine_03|clavicle)/, 1]], brust_o: [[/^clavicle/, 1]], schulter_v: [[/^upperarm/, 1, 0.14]], schulter_s: [[/^clavicle/, 0], [/^upperarm/, 0, 0.12]], schulter_h: [[/^upperarm/, -1, 0.14]],
  rotatoren: [[/^clavicle/, -1], [/^upperarm/, 0, 0.08]], serratus: [[/^spine_03/, 1, 0.12]], nacken: [[/^(neck|head)/, -1]], trapez: [[/^(neck|clavicle)/, -1]], ruecken_m: [[/^spine_03/, -1]],
  lat: [[/^spine_0[23]/, -1]], ruecken_u: [[/^spine_0[12]/, -1]], bizeps: [[/^upperarm/, 1]], trizeps: [[/^upperarm/, -1]], unterarm: [[/^(lowerarm|hand)/, 0]],
  bauch: [[/^(spine_0[12]|pelvis)/, 1]], bauch_s: [[/^spine_0[12]/, 1]], hueftb: [[/^pelvis/, 1], [/^thigh/, 1, 0.16]],
  po: [[/^pelvis/, -1], [/^thigh/, -1, 0.16]], po_s: [[/^pelvis/, -1], [/^thigh/, 0, 0.1]], adduktoren: [[/^thigh/, 0, 0.3]], quad: [[/^thigh/, 1]], beinb: [[/^thigh/, -1]],
  waden: [[/^calf/, -1]], schienbein: [[/^calf/, 1]],
};

function basis(d, n, out) {
  const nn = n.clone().addScaledVector(d, -n.dot(d));
  if (nn.lengthSq() < 1e-8) nn.copy(Math.abs(d.y) < 0.9 ? Y : Z).addScaledVector(d, -(Math.abs(d.y) < 0.9 ? d.y : d.z));
  nn.normalize();
  return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, nn, new V3().crossVectors(d, nn)));
}

async function load(look) { if (look && look.hot) COL.hot = look.hot;
  const sex = look.sex;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  // iOS wirft den WebGL-Zugang bei Speichermangel oder nach dem Wechsel in eine andere App gern weg. Dann stünde die Figur still –
  // stattdessen die Figur mit einem frischen Renderer neu aufbauen.
  renderer.domElement.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); if (B && B.renderer === renderer) revive(); });
  renderer.setSize(W, H, false); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 40);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x565b70, 1.75));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -1.2, near: 0.5, far: 12 }); sun.shadow.bias = -0.002; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xffb070, 1.1); scene.add(rim, rim.target);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.ShadowMaterial({ opacity: 0.38 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // Bühne: weicher Lichtkreis statt harter Scheibe
  const gc = document.createElement('canvas'); gc.width = gc.height = 256; { const x = gc.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.55, 'rgba(255,255,255,.07)'); g.addColorStop(0.8, 'rgba(255,170,110,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = -0.002; scene.add(disc);

  const GL = new GLTFLoader(), url = (n) => new URL(`../models/${n}.gltf`, import.meta.url).href, fem = sex === 'f';
  const hs = HAIRS[fem ? 'f' : 'm'], hair = look.hair in hs ? look.hair : Object.keys(hs)[0], hcol = (HCOLS[look.hcol] || HCOLS.braun)[0], studio = look.style !== 'sport', T = TONES[look.tone] || TONES[studio ? 'studio' : 'gebraeunt'], tone = T[2] || TONES.gebraeunt[2], mono = new THREE.Color(T[0]), dim = mono.clone().multiplyScalar(0.8);
  const opt = (n) => GL.loadAsync(url(n)).catch(() => null);
  const [gltf, hg0, bg] = await Promise.all([GL.loadAsync(url(fem ? 'frau' : 'mann')), hair === 'ohne' ? null : opt('haar_' + hair), look.beard && !fem ? opt('haar_bart') : null]);
  const model = gltf.scene; scene.add(model); model.updateMatrixWorld(true);
  // Körpergröße: Figur als Ganzes skalieren, bevor irgendetwas vermessen wird
  if (look.cm > 0) { const bb = new THREE.Box3().setFromObject(model), h0 = bb.max.y - bb.min.y; if (h0 > 0.5) model.scale.multiplyScalar(Math.max(0.86, Math.min(1.16, look.cm / 100 / h0))); model.updateMatrixWorld(true); }
  const bones = {}, rest = {}, meshes = [];
  model.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) { meshes.push(o); o.frustumCulled = false; o.castShadow = true; } });
  for (const k in bones) rest[k] = { p: bones[k].getWorldPosition(new V3()), q: bones[k].getWorldQuaternion(new Qn()), l: bones[k].quaternion.clone(), lp: bones[k].position.clone() };
  // Materialien: Sport = Haut mit Textur, Sportkleidung und Muskel-Markierung malt der Shader (dress), Haare/Brauen werden eingefärbt.
  // Studio = ganz einfarbig im gewählten Hautton (Haare, Brauen und Augen etwas dunkler), nur die Muskel-Markierung färbt.
  const plain = (mt, c) => { mt.map = null; mt.color.copy(c); mt.roughness = 0.78; mt.metalness = 0; mt.needsUpdate = true; };
  meshes.forEach((m) => {
    const nm = m.material.name || '';
    if (/Hair/i.test(nm)) { if (studio) m.material.color.copy(dim); else m.material.color.set(hcol); }
    if (/Eyes/i.test(nm) && studio) plain(m.material, dim);
    if (!/Superhero/i.test(nm)) return;
    m.geometry.setAttribute('hot', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count), 1)); m.userData.body = 1;
    if (studio) plain(m.material, mono); else m.material.color.setRGB(tone[0], tone[1], tone[2]);
    dress(m, rest, fem, look.fat || 0, studio, !!look.bare);
  });
  // Frisur: hängt starr am Kopf
  for (const hg of [hg0, bg]) if (hg) {
    hg.scene.updateMatrixWorld(true); let hm = null, hb = null; hg.scene.traverse((o) => { if (o.isSkinnedMesh) hm = o; if (o.isBone && o.name === 'Head') hb = o; });
    if (hm && hb) { const h = new THREE.Mesh(hm.geometry, hm.material); if (studio) h.material.color.copy(dim); else h.material.color.set(hcol); h.castShadow = true; h.matrix.copy(hb.matrixWorld).invert().multiply(hm.matrixWorld); h.matrix.decompose(h.position, h.quaternion, h.scale); bones.Head.add(h); }
  }
  const near = rest.upperarm_l.p.x > 0 ? 'l' : 'r', far = near === 'l' ? 'r' : 'l';
  const fz = Math.sign(rest.ball_l.p.z - rest.foot_l.p.z) || 1;
  const mid = (a, b) => rest[a].p.clone().add(rest[b].p).multiplyScalar(0.5);
  const hipC = mid('thigh_l', 'thigh_r'), shC = mid('upperarm_l', 'upperarm_r');
  const len = { torso: shC.distanceTo(hipC), a1: rest.upperarm_l.p.distanceTo(rest.lowerarm_l.p), a2: rest.lowerarm_l.p.distanceTo(rest.hand_l.p), l1: rest.thigh_l.p.distanceTo(rest.calf_l.p), l2: rest.calf_l.p.distanceTo(rest.foot_l.p) };
  const U = (len.l1 + len.l2) / (L.leg * 2);
  const base = {};
  const mk = (bone, child, pole) => { const d0 = rest[child].p.clone().sub(rest[bone].p).normalize(), n0 = new V3().crossVectors(pole, d0); base[bone] = basis(d0, n0, new Qn()).invert().multiply(rest[bone].q); };
  for (const s of ['l', 'r']) {
    mk('upperarm_' + s, 'lowerarm_' + s, Z.clone().multiplyScalar(-fz)); mk('lowerarm_' + s, 'hand_' + s, Z.clone().multiplyScalar(-fz));
    mk('thigh_' + s, 'calf_' + s, Z.clone().multiplyScalar(fz)); mk('calf_' + s, 'foot_' + s, Z.clone().multiplyScalar(fz));
    const d0 = rest['middle_01_' + s].p.clone().sub(rest['hand_' + s].p).normalize();
    base['hand_' + s] = basis(d0, new V3(0, -1, 0), new Qn()).invert().multiply(rest['hand_' + s].q);
  }
  // Rücken/Vorderseite je Vertex für die Muskel-Markierung merken
  meshes.filter((m) => m.userData.body).forEach((m) => {
    const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, nr = g.attributes.normal, ps = g.attributes.position, n = ps.count;
    const dom = new Array(n), front = new Float32Array(n), dist = new Float32Array(n), v = new V3();
    for (let i = 0; i < n; i++) {
      let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > w) w = x, b = si.getComponent(i, k); }
      const bone = m.skeleton.bones[b]; dom[i] = bone.name;
      v.fromBufferAttribute(ps, i).applyMatrix4(m.matrixWorld); dist[i] = v.distanceTo(rest[bone.name].p);
      front[i] = new V3().fromBufferAttribute(nr, i).transformDirection(m.matrixWorld).z * fz;
    }
    // Statur: je Vertex, wie weit er entlang der Normalen wandert (x beim Zunehmen, y beim Abnehmen)
    const fat = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (!w) continue; const nm = m.skeleton.bones[si.getComponent(i, k)].name, f = FAT.find((x) => x[0].test(nm)); if (f) { a += w * f[1] * (1 + f[2] * Math.max(0, front[i])); c += w * f[1]; } } fat[i * 2] = a; fat[i * 2 + 1] = c * 0.6; }
    g.setAttribute('fat', new THREE.BufferAttribute(fat, 2));
    m.userData.v = { dom, front, dist };
  });
  // Weichere Gelenke: Knochen-Gewichte über die Nachbarn im Netz verteilen (erst hier, damit die Muskel-Markierung oben unverändert bleibt)
  meshes.filter((m) => m.userData.body).forEach((m) => smoothSkin(m, SKIN_IT));
  const props = new THREE.Group(); scene.add(props);
  B = { renderer, scene, cam, sun, rim, floor, disc, model, bones, rest, meshes, near, far, fz, len, U, base, hipC, shC, props, cur: null, hot: null, grip: -1, sex, key: JSON.stringify(look) };
  curl(0.45);
}

function setWorldQuat(bone, q) { const p = bone.parent.getWorldQuaternion(new Qn()).invert(); bone.quaternion.copy(p.multiply(q)); }
/** Finger beugen: g = 0 locker … 1 Faust/Griff */
function curl(g) {
  if (B.grip === g) return; B.grip = g;
  for (const s of ['l', 'r']) for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (const k of ['01', '02', '03']) {
    const n = `${f}_${k}_${s}`, bone = B.bones[n], r = B.rest[n]; if (!bone) continue;
    const sgn = Math.sign(r.p.x) || 1, ang = (f === 'thumb' ? 0.25 : 1) * g * 1.15 * -sgn;
    const w = new Qn().setFromAxisAngle(Z, ang), loc = r.q.clone().invert().multiply(w).multiply(r.q);
    bone.quaternion.copy(r.l).multiply(loc);
  }
}

// ---------- 2D-Haltung mit echten Körpermaßen neu aufbauen ----------
function meta(m) {
  if (m._m) return m._m;
  const a = m.a, b = { ...a, ...m.b }, has = (k) => m.p.some((p) => p[0] === k), same = (k) => a[k][0] === b[k][0] && a[k][1] === b[k][1];
  const floor = has('floor'), grip = has('bar') || has('bars') || has('grip') || has('ring');
  let an = m.an, c2 = null;
  if (!an) an = grip && same('ha') ? 'ha' : floor && a.f[1] >= 88 && b.f[1] >= 88 ? 'f' : floor && a.ha[1] >= 88 && same('ha') ? 'ha' : 'h';
  if (an === 'f' && same('ha') && (a.ha[1] >= 88 || has('box') || has('bar'))) c2 = 'ha';
  if (an === 'ha' && floor && a.f[1] >= 88 && b.f[1] >= 88) c2 = 'f';
  if (m.c2 !== undefined) c2 = m.c2;
  return m._m = { an, c2, floor, grip: grip || has('db') || has('bb') || has('kb') || has('cable') || has('band') || has('wheel') };
}
// Baukasten-Animationen (m.ed): Punkte sind echte Positionen (Seitenebene + seitlicher Abstand in m), keine Richtungen.
// Kein Verschieben an einen Kontaktpunkt, kein Kürzen: die 3D-Figur steht genau dort, wo der Baukasten sie zeigt.
function edBuild(m, t) {
  const J = joints(m, t), M = meta(m), u = B.U, ank = B.rest.foot_l.p.y / u, wr = 0.045 / u;
  const fl = (r, foot) => (M.floor && r[1] >= 88 ? [r[0], 90 - (foot ? ank : wr)] : [r[0], r[1]]);
  const P = { h: J.h, s: J.s, arm: fl(J.raw.ha), arm2: fl(J.raw.ha2), leg: fl(J.raw.f, 1), leg2: fl(J.raw.f2, 1), armj: J.hint.ha || J.arm[0], arm2j: J.hint.ha2 || J.arm2[0], legj: J.hint.f || J.leg[0], leg2j: J.hint.f2 || J.leg2[0] };
  return { P, J, stand: true, M, ed: 1 };
}
function rebuild(m, t) {
  if (m.ed) return edBuild(m, t);
  const J = joints(m, t), M = meta(m), u = B.U, k = { t: B.len.torso / u, a1: B.len.a1 / u, a2: B.len.a2 / u, l1: B.len.l1 / u, l2: B.len.l2 / u };
  const dir = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
  const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
  const td = dir(J.h, J.s), P = { h: [0, 0] };
  P.s = add(P.h, td, k.t);
  for (const [n, l] of [['arm', J.arm], ['arm2', J.arm2]]) { P[n + 'j'] = add(P.s, dir(J.s, l[0]), k.a1); P[n] = add(P[n + 'j'], dir(l[0], l[1]), k.a2); }
  for (const [n, l] of [['leg', J.leg], ['leg2', J.leg2]]) { P[n + 'j'] = add(P.h, dir(J.h, l[0]), k.l1); P[n] = add(P[n + 'j'], dir(l[0], l[1]), k.l2); }
  // Kontakt-Höhen: Knöchel bzw. Handgelenk liegen etwas über dem Boden
  const shin = dir(J.leg[0], J.leg[1]), stand = shin[1] > 0.62, ank = (stand ? B.rest.foot_l.p.y : 0.1) / u, wr = 0.045 / u;
  const fore = dir(J.arm[0], J.arm[1]);
  const tgt = (key) => { const r = J.raw[key].slice(); if (M.floor && r[1] >= 88) r[1] = 90 - (key[0] === 'f' ? ank : wr); else if (key[0] === 'h' && M.grip && key !== 'h') { r[0] -= fore[0] * 0.075 / u; r[1] -= fore[1] * 0.075 / u; } return r; };
  const A = M.an === 'f' ? 'leg' : M.an === 'ha' ? 'arm' : null;
  let off = A ? (() => { const T = tgt(M.an); return [T[0] - P[A][0], T[1] - P[A][1]]; })() : J.h.slice();
  for (const n in P) P[n] = [P[n][0] + off[0], P[n][1] + off[1]];
  if (A && M.c2) {
    const C = M.c2 === 'ha' ? 'arm' : 'leg', c = P[A], v = [P[C][0] - c[0], P[C][1] - c[1]], r = Math.hypot(v[0], v[1]), dy = tgt(M.c2)[1] - c[1];
    if (r > 1) {
      const th = Math.asin(Math.max(-1, Math.min(1, dy / r))), ph = Math.atan2(v[1], v[0]);
      let rot = th - ph; const alt = Math.PI - th - ph, nrm = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      rot = Math.abs(nrm(alt)) < Math.abs(nrm(rot)) ? nrm(alt) : nrm(rot);
      const cs = Math.cos(rot), sn = Math.sin(rot);
      for (const n in P) { const x = P[n][0] - c[0], y = P[n][1] - c[1]; P[n] = [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs]; }
    }
  }
  return { P, J, stand, M };
}
const to3 = (p, x = 0) => new V3(x, (90 - p[1]) * B.U, (p[0] - 50) * B.U * B.fz);

const DEG = Math.PI / 180;
/** Gelenkgrenzen (Neutral-Null-Methode, großzügig für Sportler): so weit darf die Beugerichtung von Ellbogen bzw. Knie
 *  von der natürlichen abweichen. Entspricht der Drehung im Schulter- bzw. Hüftgelenk. Das Prüfwerkzeug tools/gelenke.html
 *  meldet ab 110° (Arm) und 75° (Knie); der Löser bleibt mit etwas Abstand darunter. */
export { ROM };
const neutralDir = (down, dir, n0) => n0.clone().applyQuaternion(new Qn().setFromUnitVectors(down, dir));
/** Rahmen des Rumpfs und des Beckens aus der aktuellen Haltung – daraus ergibt sich die natürliche Beugerichtung. */
function romFrames() {
  const b = B.bones, wp = (n) => b[n].getWorldPosition(new V3());
  const up = wp('spine_03').sub(wp('pelvis')).normalize(), lat = wp('upperarm_l').sub(wp('upperarm_r')).normalize(), fwd = new V3().crossVectors(lat, up).normalize();
  const hl = wp('thigh_l').sub(wp('thigh_r')).normalize(), pu = up.clone().addScaledVector(hl, -up.dot(hl)).normalize(), pf = new V3().crossVectors(hl, pu).normalize(), dn = up.clone().negate();
  return {
    // über Kopf (ab 110°) führt auch der Weg über die Seite dorthin – dann zählt die günstigere Richtung; ab 120° ist alles frei
    arm: (sd) => ({ max: ROM.armRot * DEG, reach: (u) => (reachOver(u.dot(fwd), u.dot(up), u.dot(lat) * (sd === 'l' ? 1 : -1)) - GIRDLE + 2) * DEG, nat: (u) => { const el = dn.angleTo(u); if (el > (ROM.overhead + 10) * DEG) return null; const c = [neutralDir(dn, u, fwd)];
      if (el > ROM.overhead * DEG) { const side = dn.clone().applyAxisAngle(fwd, (sd === 'l' ? 1 : -1) * Math.PI / 2); c.push(neutralDir(side, u, neutralDir(dn, side, fwd))); } return c; } }),
    leg: { max: ROM.kneeRot * DEG, nat: (u) => { const th = Math.atan2(-u.dot(pf), -u.dot(pu)); const c = [th, -th].map((a) => { const r = new Qn().setFromAxisAngle(hl, a); return neutralDir(pu.clone().negate().applyQuaternion(r), u, pf.clone().negate().applyQuaternion(r)); });
      // tiefe seitliche Hocke (Kosaken-Kniebeuge, Sumo): Hüfte erst 90° beugen, dann nach außen führen – das Knie zeigt zur Seite, der Unterschenkel nach unten
      c.push(neutralDir(pf, u, pu.clone().negate())); return c; } },
  };
}
function limb(side, upper, lower, end, root, target, pole, l1, l2, defPole, rot, lim) {
  // weiter als ROM.flex lassen sich Ellbogen und Knie nicht beugen: Hand/Fuß bleibt dann etwas weiter weg
  const b = B.bones, to = target.clone().sub(root), dmin = lim ? Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(ROM.flex * DEG)) : 0.02, d = Math.max(0.02, dmin, Math.min(to.length(), l1 + l2 - 0.002)); to.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pp = pole.clone().sub(root); pp.addScaledVector(to, -pp.dot(to));
  if (pp.lengthSq() < 1e-5) { pp.copy(defPole).addScaledVector(to, -defPole.dot(to)); if (pp.lengthSq() < 1e-5) pp.copy(Y).addScaledVector(to, -to.y); }
  pp.normalize(); if (rot) pp.applyAxisAngle(to, rot); // Arm um die eigene Achse drehen (Physio: Außen-/Innenrotation)
  if (lim && h > 1e-4) {
    // Anatomie: liegt das Gelenk außerhalb dessen, was Schulter bzw. Hüfte drehen können, schwenkt es um die Achse Schulter–Hand
    // (Hüfte–Fuß) bis an die Grenze zurück. Hand und Fuß bleiben dabei, wo sie sind. Fast gestreckt gilt die Grenze nicht.
    const over = (pv) => {
      const jj = to.clone().multiplyScalar(a).addScaledVector(pv, h), u = jj.clone().normalize(), f = to.clone().multiplyScalar(d).sub(jj).normalize(), bend = u.angleTo(f);
      if (bend < 28 * DEG) return 0;
      // Schulter-Reichweite (JOINT_ROM): der Oberarm kommt nur begrenzt hinter und vor den Körper
      const rc = lim.reach ? lim.reach(u) : -1;
      const c = lim.nat(u); if (!c) return rc;
      const fd = f.addScaledVector(u, -f.dot(u)).normalize(); let best = Math.PI;
      for (const n of c) { n.addScaledVector(u, -n.dot(u)); if (n.lengthSq() > 1e-8) best = Math.min(best, fd.angleTo(n.normalize())); }
      return Math.max(best - lim.max, rc);
    };
    const v0 = over(pp);
    if (v0 > 0) { let bv = v0, bp = null; for (let k = 1; k <= 36; k++) { const p1 = pp.clone().applyAxisAngle(to, k * 5 * DEG), p2 = pp.clone().applyAxisAngle(to, -k * 5 * DEG), v1 = over(p1), v2 = over(p2);
      if (v1 <= 0 || v2 <= 0) { bp = v1 <= v2 ? p1 : p2; break; } if (lim.reach && Math.min(v1, v2) < bv - 0.05) { bv = Math.min(v1, v2); bp = v1 <= v2 ? p1 : p2; } }
      if (bp) pp.copy(bp); }
  }
  const j = root.clone().addScaledVector(to, a).addScaledVector(pp, h), e = root.clone().addScaledVector(to, d);
  const d1 = j.clone().sub(root).normalize(), d2 = e.clone().sub(j).normalize(), n = new V3().crossVectors(pp, d1);
  setWorldQuat(b[upper + side], basis(d1, n, new Qn()).multiply(B.base[upper + side])); b[upper + side].updateMatrixWorld(true);
  setWorldQuat(b[lower + side], basis(d2, n, new Qn()).multiply(B.base[lower + side])); b[lower + side].updateMatrixWorld(true);
  b[end + side].quaternion.copy(B.rest[end + side].l);
  return { j, e, d2 };
}

/** Zehen nicht im Boden: liegt der Fußballen unter dem Boden (Liegestütz, Ausfallschritt, Knien, Wadenheben),
 *  dreht der Fuß im Sprunggelenk um die Querachse, bis der Ballen aufliegt (höchstens 80°). */
function toesUp(side) {
  const f = B.bones['foot_' + side], bl = B.bones['ball_' + side]; if (!bl) return;
  f.updateMatrixWorld(true);
  const a = f.getWorldPosition(new V3()), p = bl.getWorldPosition(new V3()), fy = 0.012;
  if (p.y >= fy || a.y < fy) return;
  const v = p.clone().sub(a), r = Math.hypot(v.y, v.z), k = (fy - a.y) / r; if (r < 1e-3 || k < -1) return;
  const ph = Math.atan2(v.y, v.z), ps = Math.asin(Math.max(-1, Math.min(1, k))), nrm = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const th = [nrm(ph - ps), nrm(ph - (Math.PI - ps))].sort((x, y) => Math.abs(x) - Math.abs(y))[0];
  if (Math.abs(th) > 1.4) return;
  setWorldQuat(f, new Qn().setFromAxisAngle(X, th).multiply(f.getWorldQuaternion(new Qn()))); f.updateMatrixWorld(true);
}
function pose(m, t) {
  const tAll = t; t = Math.min(1, t); // über 1: Flugabschnitt einer Bewegungsart (m.art) – die Haltung bleibt die Endhaltung
  const { P, J, stand, M, ed } = rebuild(m, tAll), b = B.bones, r = B.rest, fz = B.fz;
  for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r']) b[n].quaternion.copy(r[n].l);
  b.spine_02.scale.setScalar(1 + 0.014 * breath); // Atmen (nur bewegte Figuren)
  // Rumpf: Drehung um die Querachse
  const ut = to3(P.s).sub(to3(P.h)).normalize(), d0 = B.shC.clone().sub(B.hipC).normalize(), ang = (v) => Math.atan2(v.z, v.y);
  const Q = new Qn().setFromAxisAngle(X, ang(ut) - ang(d0));
  const A = m.a, Bp = { ...A, ...m.b };
  // Wert je Haltung über alle Zwischenhaltungen k (fehlt er, gilt der vorige) – Grad → Bogenmaß
  const kv = (k) => { const seq = [A, ...(m.k || []), Bp]; let last = A[k] || 0; const v = seq.map((p) => (last = p[k] ?? last)); const x = Math.min(0.9999, Math.max(0, t)) * (v.length - 1), i = Math.floor(x); return (v[i] + (v[i + 1] - v[i]) * (x - i)) * DEG; };
  // Drehen/Rundrücken/Kopf: alte Bewegungen wie bisher geradlinig von a nach b, Baukasten-Bewegungen (m.ed, ab v2.33) Haltung für Haltung
  const lin = (k) => (m.ed ? kv(k) : ((A[k] || 0) + ((Bp[k] ?? A[k] ?? 0) - (A[k] || 0)) * t) * Math.PI / 180);
  const tw = lin('tw');
  if (tw) Q.multiply(new Qn().setFromAxisAngle(d0, tw));
  const pel = b.pelvis; setWorldQuat(pel, Q.clone().multiply(r.pelvis.q));
  const hp = to3(P.h).sub(B.hipC.clone().sub(r.pelvis.p).applyQuaternion(Q)); pel.position.copy(pel.parent.worldToLocal(hp)); pel.updateMatrixWorld(true);
  const cu = clampRom('ws', 'flex', 'ext', lin('c') / DEG) * DEG;
  if (cu) for (const n of ['spine_01', 'spine_02', 'spine_03']) { const loc = r[n].q.clone().invert().multiply(new Qn().setFromAxisAngle(X, cu / 3)).multiply(r[n].q); b[n].quaternion.copy(r[n].l).multiply(loc); }
  const shr = ((A.shr || 0) + ((Bp.shr ?? A.shr ?? 0) - (A.shr || 0)) * t) * Math.PI / 180;
  if (shr) for (const sd of ['l', 'r']) { const n = 'clavicle_' + sd, loc = r[n].q.clone().invert().multiply(new Qn().setFromAxisAngle(Z, shr * Math.sign(r[n].p.x || (sd === 'l' ? 1 : -1)))).multiply(r[n].q); b[n].quaternion.copy(r[n].l).multiply(loc); }
  const hdA = lin('hd');
  if (hdA) { const loc = r.neck_01.q.clone().invert().multiply(new Qn().setFromAxisAngle(X, hdA)).multiply(r.neck_01.q); b.neck_01.quaternion.copy(r.neck_01.l).multiply(loc); }
  // Physio-Bewegungen: Kopf seitlich neigen (hs) / drehen (hr), Oberkörper gegen das Becken drehen (rt) – Grad
  const iv = (k) => ((A[k] || 0) + ((Bp[k] ?? A[k] ?? 0) - (A[k] || 0)) * t) * Math.PI / 180, hsA = lin('hs'), hrA = lin('hr'), rtA = clampRom('ws', 'rot', 'rot', lin('rt') / DEG) * DEG, arA = iv('ar');
  // Handgelenk beugen (wf) / seitlich kippen (wd) – folgt auch den Zwischenhaltungen k (Handgelenke kreisen)
  // Baukasten 3D (optional je Haltung, Grad): sb = zur Seite neigen, wr = Handgelenk beugen, pr = Hand drehen, fr = Fuß drehen
  const sbA = clampRom('ws', 'seit', 'seit', kv('sb') / DEG) * DEG, wrA = clampRom('hand', 'flex', 'ext', kv('wr') / DEG) * DEG, prA = clampRom('ellbogen', 'sup', 'pro', kv('pr') / DEG) * DEG, frA = clampRom('huefte', 'aussen', 'innen', kv('fr') / DEG) * DEG;
  if (sbA) { for (const n of ['spine_01', 'spine_02', 'spine_03']) { const loc = r[n].q.clone().invert().multiply(new Qn().setFromAxisAngle(Z, sbA / 3 * fz)).multiply(r[n].q); b[n].quaternion.multiply(loc); } pel.updateMatrixWorld(true); }
  const wfA = wrA || Math.max(-ROM.wrist * DEG, Math.min(ROM.wrist * DEG, kv('wf'))), wdA = Math.max(-ROM.wrist * DEG, Math.min(ROM.wrist * DEG, kv('wd')));
  if (hsA || hrA) { const w = new Qn().setFromAxisAngle(Z, hsA * fz).multiply(new Qn().setFromAxisAngle(Y, hrA)), loc = r.neck_01.q.clone().invert().multiply(w).multiply(r.neck_01.q); b.neck_01.quaternion.multiply(loc); }
  if (rtA) for (const n of ['spine_01', 'spine_02', 'spine_03']) { const loc = r[n].q.clone().invert().multiply(new Qn().setFromAxisAngle(Y, rtA / 3)).multiply(r[n].q); b[n].quaternion.multiply(loc); }
  pel.updateMatrixWorld(true);
  const out = {};
  const RF = NOROM ? {} : romFrames();
  for (const [side, key, raw] of [[B.near, '', 'ha'], [B.far, '2', 'ha2']]) {
    const root = b['upperarm_' + side].getWorldPosition(new V3()), sg = Math.sign(r['upperarm_' + side].p.x), lat = J.lat[raw];
    const x = lat == null ? root.x : sg * lat, tg = to3(P['arm' + key], x), sh = to3(P.s, root.x);
    // seitliche Auslenkung: Reichweite in der Ebene entsprechend kürzen
    const dx = x - root.x; if (!ed && Math.abs(dx) > 0.01) { const v = tg.clone().sub(sh); v.x = 0; const rr = v.length(), nr = Math.sqrt(Math.max(0, rr * rr - dx * dx)); tg.copy(sh).addScaledVector(v.normalize(), nr); tg.x = x; }
    if (!ed) tg.add(root.clone().sub(sh).setX(0));
    if (M.floor && J.raw[raw][1] >= 88 && tg.y < 0.035) tg.y = 0.035; // Hand nicht im Boden
    const jl = J.jlat && J.jlat[raw], pole = ed ? to3(P['arm' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5) : to3(P['arm' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5 + sg * (m.el || 0)).add(root.clone().sub(sh).setX(0));
    const o = limb(side, 'upperarm_', 'lowerarm_', 'hand_', root, tg, pole, B.len.a1, B.len.a2, new V3(sg * 0.3, -0.2, -fz), -arA * sg, RF.arm && RF.arm(side));
    const flat = M.floor && J.raw[raw][1] >= 88 && o.d2.y < -0.35;
    if (flat) { setWorldQuat(b['hand_' + side], basis(new V3(0, 0, fz), new V3(0, -1, 0), new Qn()).multiply(B.base['hand_' + side])); }
    if (prA) { const hb = b['hand_' + side]; setWorldQuat(hb, new Qn().setFromAxisAngle(o.d2, prA * sg).multiply(hb.getWorldQuaternion(new Qn()))); }
    if (wfA || wdA) { const hb = b['hand_' + side], ax = new V3().crossVectors(o.d2, Math.abs(o.d2.y) < 0.9 ? Y : X).normalize(), ay = new V3().crossVectors(o.d2, ax);
      setWorldQuat(hb, new Qn().setFromAxisAngle(ax, wfA).multiply(new Qn().setFromAxisAngle(ay, wdA * sg)).multiply(hb.getWorldQuaternion(new Qn()))); }
    out['hand' + key] = o.e; out['fore' + key] = o.d2;
  }
  for (const [side, key, raw] of [[B.near, '', 'f'], [B.far, '2', 'f2']]) {
    const root = b['thigh_' + side].getWorldPosition(new V3()), sg = Math.sign(r['thigh_' + side].p.x), lat = J.lat[raw];
    const x = lat == null ? root.x : sg * lat, tg = to3(P['leg' + key], x), hc = to3(P.h, root.x), dx = x - root.x;
    if (!ed && Math.abs(dx) > 0.01) { const v = tg.clone().sub(hc); v.x = 0; const rr = v.length(), nr = Math.sqrt(Math.max(0, rr * rr - dx * dx)); tg.copy(hc).addScaledVector(v.normalize(), nr); tg.x = x; }
    if (!ed) tg.add(root.clone().sub(hc).setX(0));
    // Fuß soll auf dem Boden stehen: liegt das Ziel darunter (Körper hängt an Hüfte oder Händen), auf Knöchelhöhe anheben
    if (M.floor && J.raw[raw][1] >= 88 && tg.y < (stand ? r['foot_' + side].p.y * 0.9 : 0.06)) tg.y = stand ? r['foot_' + side].p.y * 0.9 : 0.06;
    const jl = J.jlat && J.jlat[raw], pole = ed ? to3(P['leg' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5) : to3(P['leg' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5 + sg * Math.abs(dx) * 0.4).add(root.clone().sub(hc).setX(0));
    const o = limb(side, 'thigh_', 'calf_', 'foot_', root, tg, pole, B.len.l1, B.len.l2, new V3(0, 0.2, fz), 0, RF.leg);
    if (M.floor && J.raw[raw][1] >= 88 && o.d2.y < -0.62) setWorldQuat(b['foot_' + side], r['foot_' + side].q);
    if (frA) { const fb = b['foot_' + side]; setWorldQuat(fb, new Qn().setFromAxisAngle(Y, frA * sg * fz).multiply(fb.getWorldQuaternion(new Qn()))); fb.updateMatrixWorld(true); }
    if (M.floor) toesUp(side);
    out['foot' + key] = o.e;
  }
  B.model.updateMatrixWorld(true);
  return out;
}

// ---------- Geräte ----------
const NOROM = typeof location !== 'undefined' && /[?&]rom=0/.test(location.search);
const SKIN_IT = +(new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('skin') ?? 4);
/** Verteilt die Knochen-Gewichte über benachbarte Punkte. Dadurch knicken Schulter, Ellbogen, Hüfte und Knie rund statt kantig.
 *  Hände, Füße und Kopf bleiben unberührt. Punkte an Textur-Nähten (gleiche Lage) zählen als ein Punkt. */
function smoothSkin(m, it) {
  const g = m.geometry, ps = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index && g.index.array, n = ps.count;
  if (!ix || it <= 0) return;
  const ids = new Map(), wd = new Int32Array(n); let nw = 0;
  for (let i = 0; i < n; i++) { const k = ps.getX(i).toFixed(4) + ',' + ps.getY(i).toFixed(4) + ',' + ps.getZ(i).toFixed(4); let v = ids.get(k); if (v == null) ids.set(k, v = nw++); wd[i] = v; }
  const nb = Array.from({ length: nw }, () => new Set()), W = new Array(nw), keep = new Uint8Array(nw);
  for (let i = 0; i < ix.length; i += 3) for (let a = 0; a < 3; a++) { const p = wd[ix[i + a]], q = wd[ix[i + (a + 1) % 3]]; if (p !== q) { nb[p].add(q); nb[q].add(p); } }
  for (let i = 0; i < n; i++) { if (W[wd[i]]) continue; const o = {}; let top = 0, tb = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > 0) { const b = si.getComponent(i, k); o[b] = (o[b] || 0) + w; if (w > top) { top = w; tb = b; } } } W[wd[i]] = o; keep[wd[i]] = /hand|index|middle|ring|pinky|thumb|head|neck|ball|toe|foot|eye|jaw/i.test(m.skeleton.bones[tb].name) ? 1 : 0; }
  let cur = W;
  for (let r = 0; r < it; r++) {
    cur = cur.map((o, v) => {
      if (keep[v] || !nb[v].size) return o;
      const out = {}, c = 0.5 / nb[v].size; for (const b in o) out[b] = o[b] * 0.5;
      for (const q of nb[v]) { const p = cur[q]; for (const b in p) out[b] = (out[b] || 0) + p[b] * c; }
      return out;
    });
  }
  for (let i = 0; i < n; i++) {
    const e = Object.entries(cur[wd[i]]).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = e.reduce((x, y) => x + y[1], 0) || 1;
    for (let k = 0; k < 4; k++) { si.setComponent(i, k, e[k] ? +e[k][0] : 0); sw.setComponent(i, k, e[k] ? e[k][1] / sum : 0); }
  }
  si.needsUpdate = true; sw.needsUpdate = true;
}
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.35, ...o });
function cyl(r, l, c, axis = 'x') { const g = new THREE.CylinderGeometry(r, r, l, 16); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); const o = new THREE.Mesh(g, mat(c)); o.castShadow = true; return o; }
function box(w, h, d, c) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, { metalness: 0.05, roughness: 0.8 })); o.castShadow = true; o.receiveShadow = true; return o; }
function between(o, a, b) { o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(1, a.distanceTo(b), 1); o.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); }
function buildProps(m) {
  const g = new THREE.Group(), dyn = [], u = B.U, sw = Math.abs(B.rest.upperarm_l.p.x), z = (x) => (x - 50) * u * B.fz, y = (v) => (90 - v) * u;
  for (const p of m.p) {
    if (p[0] === 'bar') { const o = cyl(0.017, 1.5, COL.steel); o.position.set(0, y(p[2]), z(p[1])); g.add(o); if (m.p.some((q) => q[0] === 'floor') && y(p[2]) < 1.3) for (const s of [-1, 1]) { const st = cyl(0.02, y(p[2]), COL.dark, 'y'); st.position.set(s * 0.72, y(p[2]) / 2, z(p[1])); g.add(st); } }
    if (p[0] === 'bars') for (const s of [-1, 1]) { const o = cyl(0.02, 0.9, COL.steel, 'z'); o.position.set(s * (sw + 0.03), y(p[2]), z(p[1])); g.add(o); for (const e of [-0.4, 0.4]) { const st = cyl(0.02, y(p[2]), COL.dark, 'y'); st.position.set(s * (sw + 0.03), y(p[2]) / 2, z(p[1]) + e); g.add(st); } }
    if (p[0] === 'grip') for (const s of [-1, 1]) { const hgt = Math.max(0.02, y(p[2]) - 0.05); const o = cyl(0.018, 0.3, COL.steel, 'z'); o.position.set(s * sw, hgt, z(p[1])); g.add(o); }
    if (p[0] === 'slab') { const a = new V3(0, y(p[2]), z(p[1])), b2 = new V3(0, y(p[4]), z(p[3])), o = box(p[5] || 0.36, 1, 0.06, COL.wood); between(o, a, b2); const bk = new V3(0, 0, -B.fz * 0.075).applyQuaternion(o.quaternion); o.position.add(bk); g.add(o); }
    if (p[0] === 'bandh') { const o = cyl(0.008, 1, COL.hot, 'y'); g.add(o); dyn.push((h) => between(o, h.hand.clone().addScaledVector(h.fore, 0.08), h.hand2.clone().addScaledVector(h.fore2, 0.08))); }
    // Faszienrolle quer auf dem Boden: ['roll', x (nur 2D), Körperteil] – liegt unter der Mitte des Körperteils, der Körper rollt darüber
    if (p[0] === 'roll') { const o = cyl(0.075, 0.6, COL.hot), seg = ROLLSEG[p[2]] || ROLLSEG.thigh; o.position.set(0, 0.075, z(p[1])); g.add(o);
      dyn.push((h, t) => { if (o.userData.at || Math.abs(t - 0.5) > 1e-6) return; const a = B.bones[seg[0]].getWorldPosition(new V3()), c = B.bones[seg[1]].getWorldPosition(new V3()); o.position.z = a.lerp(c, seg[2]).z; o.userData.at = 1; }); }
    if (p[0] === 'box') { const hh = Math.max(0.04, y(p[2]) - 0.035), o = box(p[4] || 0.46, hh, Math.abs(p[3] * u), COL.wood); o.position.set(0, hh / 2, z(p[1] + p[3] / 2)); g.add(o); }
    if (p[0] === 'pad') { const o = box(p[5] || 0.4, p[4] * u, p[3] * u, COL.wood); o.position.set(0, y(p[2]), z(p[1])); g.add(o); }
    if (p[0] === 'wall') { const o = box(1.8, 2.3, 0.05, COL.dark); o.position.set(0, 1.15, z(p[1] - 5.5)); g.add(o); }
    if (p[0] === 'water') { const o = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ color: 0x3aa0ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide })); o.rotation.x = -Math.PI / 2; o.position.y = y(p[1]); g.add(o); }
    if (p[0] === 'band') for (const k of ['', '2']) { const o = cyl(0.008, 1, COL.hot, 'y'); g.add(o); dyn.push((h) => between(o, h['hand' + k], h['foot' + k])); }
    if (p[0] === 'cable') { const o = cyl(0.006, 1, COL.dark, 'y'), hb = cyl(0.014, 0.5, COL.steel); g.add(o, hb); const fx = new V3(0, y(p[2]), z(p[1])); dyn.push((h) => { const c = h.hand.clone().add(h.hand2).multiplyScalar(0.5); c.addScaledVector(h.fore, 0.08); hb.position.copy(c); hb.scale.x = Math.max(0.3, Math.abs(h.hand.x - h.hand2.x) / 0.5 + 0.3); between(o, c, fx); }); }
    if (p[0] === 'bb') { const o = new THREE.Group(), bar = cyl(0.014, 2.0, COL.steel); o.add(bar); for (const s of [-1, 1]) for (const [i, rr] of [[0, 0.21], [1, 0.21]]) { const pl = cyl(p[1] === 'k' ? 0.09 : rr, 0.035, i ? COL.dark : COL.hot); pl.position.x = s * (0.78 + i * 0.045); o.add(pl); } g.add(o); dyn.push((h) => { o.position.copy(h.hand).add(h.hand2).multiplyScalar(0.5).addScaledVector(h.fore.clone().add(h.fore2).normalize(), 0.085); }); }
    if (p[0] === 'db') for (const k of p[2] === 1 ? [''] : ['', '2']) { const o = new THREE.Group(); o.userData.thr = 1; const ax = p[1] === 'z' ? 'z' : 'x'; o.add(cyl(0.013, 0.2, COL.steel, ax)); for (const s of [-1, 1]) { const w = cyl(0.05, 0.06, COL.hot, ax); w.position[ax] = s * 0.1; o.add(w); } g.add(o); dyn.push((h) => o.position.copy(h['hand' + k]).addScaledVector(h['fore' + k], 0.085)); }
    if (p[0] === 'kb') for (const k of p[1] === 2 ? ['', '2'] : ['']) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), mat(COL.hot)); o.userData.thr = 1; o.castShadow = true; g.add(o); dyn.push((h) => o.position.copy(h['hand' + k]).addScaledVector(h['fore' + k], 0.19)); }
    if (p[0] === 'ring') for (const k of ['', '2']) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 28), mat(COL.wood)), st = cyl(0.006, 1, COL.dark, 'y'); o.rotation.y = Math.PI / 2; g.add(o, st); dyn.push((h) => { const c = h['hand' + k].clone().addScaledVector(h['fore' + k], 0.07); o.position.copy(c).add(new V3(0, 0.1, 0)); between(st, o.position.clone().add(new V3(0, 0.1, 0)), new V3(c.x, 3, c.z)); }); }
    if (p[0] === 'wheel') { const o = cyl(0.09, 0.05, COL.hot), ax = cyl(0.012, 0.5, COL.steel); const w = new THREE.Group(); w.add(o, ax); g.add(w); dyn.push((h) => { w.position.copy(h.hand).add(h.hand2).multiplyScalar(0.5); w.position.y = 0.09; w.position.z += 0.02 * B.fz; }); }
    // Miniband um beide Knöchel; Band von der Hand zu einem festen Punkt (Tür/Sprossenwand): ['bandx', x, y, seitlich in m] – 5. Wert 'f' = am Boden befestigt (flacher Anker statt Pfosten)
    // Band vorn über Kopfhöhe befestigt, zu beiden Händen (V-Form): ['bandv', x, y]
    if (p[0] === 'bandv') { const fx = new V3(0, y(p[2]), z(p[1])), hk = cyl(0.03, 0.2, COL.dark, 'x'), post = cyl(0.025, fx.y + 0.15, COL.dark, 'y'); hk.position.copy(fx); post.position.set(0, (fx.y + 0.15) / 2, fx.z + 0.03 * B.fz); g.add(hk, post); for (const k of ['', '2']) { const o = cyl(0.008, 1, COL.hot, 'y'); g.add(o); dyn.push((h) => between(o, h['hand' + k].clone().addScaledVector(h['fore' + k], 0.07), fx)); } }
    // Gymnastikball zwischen Hand und Wand: ['ball', Radius in m] – liegt waagerecht vor der Hand
    // Ball: in den Händen (Standard), unter Po/Rücken (p[2] = 'hip') oder unter den Füßen ('feet')
    if (p[0] === 'ball') { const o = new THREE.Mesh(new THREE.SphereGeometry(p[1], 28, 18), mat(COL.hot)); o.userData.thr = !p[2]; o.castShadow = true; g.add(o);
      dyn.push(p[2] === 'hip' ? () => { B.bones.pelvis.getWorldPosition(o.position); o.position.y = Math.max(p[1], o.position.y - p[1] - 0.09); o.position.x = 0; }
        : p[2] === 'feet' ? (h) => { o.position.copy(h.foot).add(h.foot2).multiplyScalar(0.5); o.position.y = Math.max(p[1], o.position.y - p[1] - 0.06); o.position.x = 0; }
          : p[2] === 'floor' ? (h) => { o.position.copy(h.hand); o.position.y = p[1]; } // liegt am Boden, die Hand ruht obenauf
            : (h) => o.position.copy(h.hand).addScaledVector(h.fore, 0.05).add(new V3(0, 0, B.fz * p[1]))); }
    if (p[0] === 'loop') { const o = cyl(0.01, 1, COL.hot, 'y'); g.add(o); dyn.push((h) => between(o, h.foot.clone().add(new V3(0, 0.1, 0)), h.foot2.clone().add(new V3(0, 0.1, 0)))); }
    if (p[0] === 'bandx') { const o = cyl(0.008, 1, COL.hot, 'y'), post = cyl(0.025, 2.1, COL.dark, 'y'), fx = new V3(Math.sign(B.rest['upperarm_' + B.near].p.x) * p[3], y(p[2]), z(p[1])); post.position.set(fx.x, 1.05, fx.z); if (p[4] === 'f') { post.scale.set(2.4, 0.03, 2.4); post.position.y = 0.03; } g.add(o, post); dyn.push((h) => between(o, h.hand.clone().addScaledVector(h.fore, 0.07), fx)); }
    if (p[0] === 'rope') { const o = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.007, 6, 40, Math.PI * 1.55), mat(COL.hot)); o.rotation.y = Math.PI / 2; g.add(o); dyn.push((h, t) => { o.position.set(0, h.hand.y, h.hand.z); o.rotation.set(0, Math.PI / 2, 0); o.rotateZ(t * Math.PI * 2 + 0.7); }); }
  }
  // Werfen (m.art 'wurf'): im Flugabschnitt (t > 1) verlässt das Gerät die Hand und fliegt auf einer Wurfparabel in Richtung der Handbewegung
  if (m.art === 'wurf') { const T = g.children.filter((o) => o.userData.thr), A = m.a, Bp = { ...A, ...m.b }, dv = new V3(0, -((Bp.ha || A.ha)[1] - A.ha[1]), ((Bp.ha || A.ha)[0] - A.ha[0]) * B.fz);
    if (dv.length() < 1) dv.set(0, 0.5, B.fz); dv.normalize(); dv.y = Math.max(dv.y, 0.3); dv.normalize();
    dyn.push((h, t) => { if (!(t > 1)) return; const tau = (t - 1) * 0.75; for (const o of T) { o.position.addScaledVector(dv, 5 * tau); o.position.y = Math.max(0.09, o.position.y - 4.905 * tau * tau); } }); }
  return { g, dyn };
}

function setMove(m) {
  if (B.cur === m) return; B.cur = m;
  if (!m._p) m._p = buildProps(m);
  B.props.clear(); B.props.add(m._p.g);
  const M = meta(m); B.floor.visible = B.disc.visible = M.floor; curl(M.grip ? 0.95 : 0.42);
  if (!m._fit) {
    const bb = new THREE.Box3(), v = new V3();
    for (const t of [...keyTimes(m), ...(m.art === 'sprung' ? [1.5] : [])]) { const h = pose(m, t); m._p.dyn.forEach((f) => f(h, t)); for (const n of ['Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r', 'pelvis', 'lowerarm_l', 'calf_l', 'calf_r']) bb.expandByPoint(B.bones[n].getWorldPosition(v)); const hd = B.bones.Head.getWorldPosition(v).clone(), up = new V3(0, 0.2, 0).applyQuaternion(B.bones.Head.getWorldQuaternion(new Qn())); bb.expandByPoint(hd.add(up)); }
    m._p.g.children.forEach((o) => { if (!o.geometry || (o.geometry.type !== 'PlaneGeometry' && !(o.geometry.parameters && o.geometry.parameters.height > 2))) bb.expandByPoint(o.position); });
    if (M.floor) bb.min.y = Math.min(bb.min.y, 0);
    bb.min.x = Math.min(bb.min.x, -0.35); bb.max.x = Math.max(bb.max.x, 0.35);
    const c = bb.getCenter(new V3()), s = bb.getSize(new V3());
    m._fit = { c, r: Math.max(s.y * 0.5, Math.hypot(s.z, s.x * 0.6) * 0.5, 0.55) * 1.12 };
  }
}
/** Sportkleidung und Muskel-Markierung im Shader: gerechnet wird in der Ruhehaltung (vRest), dadurch sind die Kanten glatt und wandern mit. */
function dress(m, rest, fem, fat, plain, bare) {
  const y = (n) => rest[n].p.y, hip = y('thigh_l'), l1 = hip - y('calf_l'), shx = Math.abs(rest.upperarm_l.p.x), nk = rest.neck_01.p;
  const U = { uPlain: { value: plain ? 1 : 0 }, uFat: { value: fat }, uRest: { value: m.matrixWorld.clone() }, uHot: { value: new THREE.Color(COL.hot) }, uCloth: { value: plain ? m.material.color.clone().multiplyScalar(0.46) : new THREE.Color(COL.cloth) }, uBare: { value: bare ? 1 : 0 },
    uShort: { value: new THREE.Vector2(hip - l1 * (fem ? 0.34 : 0.5), hip + l1 * 0.36) }, uTop: { value: new THREE.Vector4(y('spine_03') - 0.035, fem ? y('clavicle_l') + 0.045 : -1, shx * 0.86, 0.118) }, uNeck: { value: new V3(0, nk.y + 0.03, nk.z + 0.05 * Math.sign(rest.ball_l.p.z - rest.foot_l.p.z)) } };
  m.material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float hot; attribute vec2 fat; uniform float uFat; varying float vHot; varying vec3 vRest; uniform mat4 uRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHot = hot; vRest = (uRest * vec4(position, 1.0)).xyz; transformed += normalize(normal) * (uFat > 0.0 ? fat.x : fat.y) * uFat;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHot; varying vec3 vRest; uniform float uPlain; uniform float uBare; uniform vec3 uHot; uniform vec3 uCloth; uniform vec2 uShort; uniform vec4 uTop; uniform vec3 uNeck;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      float ce = 0.005;
      float cs = smoothstep(uShort.x - ce, uShort.x + ce, vRest.y) * (1.0 - smoothstep(uShort.y - ce, uShort.y + ce, vRest.y));
      float cb = cs * (1.0 - smoothstep(uShort.x + 0.016, uShort.x + 0.022, vRest.y)) + cs * smoothstep(uShort.y - 0.03, uShort.y - 0.024, vRest.y);
      float ct = uTop.y < 0.0 ? 0.0 : smoothstep(uTop.x - ce, uTop.x + ce, vRest.y) * (1.0 - smoothstep(uTop.y - ce, uTop.y + ce, vRest.y)) * (1.0 - smoothstep(uTop.z - ce, uTop.z + ce, abs(vRest.x))) * smoothstep(uTop.w - ce, uTop.w + ce, distance(vRest, uNeck));
      cb += ct * (1.0 - smoothstep(uTop.x + 0.016, uTop.x + 0.022, vRest.y));
      float cl = max(cs, ct) * (1.0 - uBare); cb *= (1.0 - uBare) * mix(1.0, 0.45, uPlain);
      diffuseColor.rgb = mix(diffuseColor.rgb, uCloth, cl);
      diffuseColor.rgb = mix(diffuseColor.rgb, uHot * 0.9, min(1.0, cb) * 0.9);
      diffuseColor.rgb = mix(diffuseColor.rgb, uHot, vHot * mix(0.74, 0.4, cl));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, cl);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHot * vHot * 0.16;');
  };
}
/** Vorübergehende Einfärbung für eine Übung (Baukasten: Muskel-Aktivierung der gewählten Haltung). Verfällt nach 4 s von selbst. */
let HEAT = null;
export function setHeat(id, map) { HEAT = map && id ? { id, map, t: performance.now() } : null; }
function paint(e) {
  const mp = e.map || (HEAT && HEAT.id === e.id && performance.now() - HEAT.t < 4000 ? HEAT.map : null), ms = mp ? null : musclesOf(e), key = mp ? JSON.stringify(mp) : ms.p.join() + '|' + ms.s.join();
  if (B.hot === key) return; B.hot = key;
  const rl = (l, w) => l.flatMap((k) => (HOT[k] || []).map(([re, side, near]) => [re, side, near || 0, w]));
  const rules = mp ? Object.entries(mp).flatMap(([g, w]) => rl(HOT[g] ? [g] : Object.keys(MUSF).filter((k) => MUSF[k][1] === g), w * 0.9)) : [...rl(ms.p, 0.9), ...rl(ms.s, 0.4)];
  B.meshes.filter((m) => m.userData.body).forEach((m) => {
    const { dom, front, dist } = m.userData.v, col = m.geometry.attributes.hot;
    for (let i = 0; i < dom.length; i++) {
      let k = 0;
      for (const [re, side, near, w] of rules) if (re.test(dom[i]) && (near ? dist[i] < near : true)) k = Math.max(k, w * (side ? Math.max(0, Math.min(1, front[i] * side * 2.2 + 0.35)) : 1));
      col.setX(i, k);
    }
    col.needsUpdate = true;
  });
}
function shoot(e, t, w, h, turn, zoom = 1) {
  const m = moveOf(e); setMove(m); paint(e);
  const hands = pose(m, t); m._p.dyn.forEach((f) => f(hands, t));
  const f = m._fit, a = ((m.cam ?? (m.view === 'front' ? 62 : m.view === 'back' ? -40 : 30)) + turn) * Math.PI / 180, el = 0.16, nx = Math.sign(B.rest['upperarm_' + B.near].p.x);
  const asp = w / h, fov = B.cam.fov * Math.PI / 360, dist = f.r / Math.sin(fov) / Math.min(1, asp * 0.9) * (zoom === 'full' ? 1.4 : (w === TH ? 0.74 : 1) * zoom);
  B.cam.aspect = asp; B.cam.updateProjectionMatrix();
  B.cam.clearViewOffset();
  B.cam.position.set(f.c.x + nx * Math.cos(el) * Math.cos(a) * dist, f.c.y + Math.sin(el) * dist, f.c.z + B.fz * Math.cos(el) * Math.sin(a) * dist); B.cam.lookAt(f.c);
  B.sun.position.set(f.c.x + nx * 2.2, f.c.y + 4.5, f.c.z + B.fz * 2.6); B.sun.target.position.copy(f.c);
  B.rim.position.set(f.c.x - nx * 3, f.c.y + 2, f.c.z - B.fz * 3); B.rim.target.position.copy(f.c);
  B.disc.scale.setScalar(Math.max(0.9, f.r * 1.05)); B.disc.position.set(f.c.x, -0.002, f.c.z);
  B.renderer.setViewport(0, H - h, w, h); B.renderer.setScissor(0, H - h, w, h); B.renderer.setScissorTest(true);
  if (zoom === 'full') centerIn(w, h);
  B.renderer.render(B.scene, B.cam);
}
/** Rundes Vorschaubild: erst weit gefasst und ohne Boden malen, die Pixel von Figur und Gerät suchen, dann den Bildausschnitt
 *  so legen, dass ihre Mitte in der Bildmitte liegt und alles in den Kreis passt (Radius 0.88 des Rahmens). */
let scratch = null;
function centerIn(w, h) {
  const fl = B.floor.visible, dc = B.disc.visible; B.floor.visible = B.disc.visible = false;
  B.renderer.render(B.scene, B.cam); B.floor.visible = fl; B.disc.visible = dc;
  if (!scratch) scratch = document.createElement('canvas'); scratch.width = w; scratch.height = h;
  const x = scratch.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, w, h); x.drawImage(B.renderer.domElement, 0, 0, w, h, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, pts = [];
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; pts.push(i, j); }
  if (x1 < 0) return;
  const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2; let r = 4;
  for (let k = 0; k < pts.length; k += 2) r = Math.max(r, Math.hypot(pts[k] + 0.5 - cx, pts[k + 1] + 0.5 - cy));
  const s = r / (Math.min(w, h) / 2) / 0.88, sw = w * s, sh = h * s;
  B.cam.setViewOffset(w, h, cx - sw / 2, cy - sh / 2, sw, sh);
}
function blit(cv, w, h) { const x = cv.getContext('2d'); if (!x) return false; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(B.renderer.domElement, 0, 0, w, h, 0, 0, cv.width, cv.height); return true; }

function frame(ts) {
  requestAnimationFrame(frame);
  paintAll(ts);
}
/** Sofort malen, direkt nach dem Neuaufbau der Seite: sonst sind neue Leinwände bis zum nächsten Bild leer und die Figur blitzt dunkel. */
export function paintNow() { paintAll(performance.now()); }
function paintAll(ts) {
  if (!B || document.hidden) return;
  if (B.renderer.getContext().isContextLost()) { revive(); return; }
  const t0 = performance.now(), sheet = document.querySelector('#sheet.on'), vh = innerHeight;
  for (const cv of document.querySelectorAll('canvas.b3[data-live]')) {
    if (sheet && !sheet.contains(cv)) continue;
    const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || !r.width) continue;
    // Ein Fehler bei einer Figur darf die übrigen nicht anhalten.
    try {
      const e = find(cv.dataset.ex); if (!e) continue;
      const ds = cv.dataset, w = ds.tall ? 400 : W;
      if (cv.width !== w) { cv.width = w; cv.height = H; }
      const m = moveOf(e), pt = pace ? pace(e, m) : null; breath = ds.still || ds.t != null ? 0 : Math.sin(ts / 1000 * 1.9); shoot(e, ds.still ? 0.5 : ds.t != null ? +ds.t : pt != null ? pt : phase(m, ts / 1000), w, H, az + (+ds.turn || 0), +ds.zoom || 1);
      // data-pick: Lage der Gelenke im Bild merken (0…1), damit der Baukasten erkennt, welches Körperteil angetippt wurde
      if (ds.pick != null) { const v = new V3(), M = new THREE.Matrix4().multiplyMatrices(B.cam.projectionMatrix, B.cam.matrixWorldInverse), U = B.U, fz = B.fz;
        cv._pts = { near: B.near, proj: (q, h, l) => { v.set(q, h, (l - 50 * U) * fz).applyMatrix4(M); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, p: Object.fromEntries(PICK.map((n) => { B.bones[n].getWorldPosition(v).project(B.cam); return [n, [(v.x + 1) / 2, (1 - v.y) / 2]]; })) }; }
      if (blit(cv, w, H)) done(cv);
    } catch (err) { warnOnce(err); }
  }
  let n = 0;
  for (const cv of document.querySelectorAll('canvas.b3:not([data-live]):not(.ok)')) {
    const r = cv.getBoundingClientRect(); if (r.bottom < -300 || r.top > vh + 300 || !r.width) continue;
    try {
      const id = cv.dataset.ex, e = find(id); if (!e) { cv.classList.add('ok'); continue; }
      // data-full: ganze Figur samt Gerät mit Rand (für runde Rahmen), sonst knapp eingepasst.
      const full = 'full' in cv.dataset, key = full ? id + '#full' : id;
      let c = cache.get(key);
      if (c) { cache.delete(key); cache.set(key, c); } // zuletzt benutzt nach hinten
      else {
        // Neue Standbilder kosten Zeit: höchstens ~12 ms je Bild, damit die laufende Figur und die Knöpfe nicht stocken.
        if (n++ && performance.now() - t0 > 12) break;
        const m = moveOf(e); breath = 0; shoot(e, m.th ?? (m.hold ? 0.5 : 0.7), TH, TH, 0, full ? 'full' : 1);
        c = document.createElement('canvas'); c.width = c.height = TH; c.getContext('2d').drawImage(B.renderer.domElement, 0, 0, TH, TH, 0, 0, TH, TH); cache.set(key, c);
        while (cache.size > CACHE_MAX) { const k = cache.keys().next().value, o = cache.get(k); cache.delete(k); o.width = o.height = 0; }
      }
      if (cv.width !== TH) { cv.width = TH; cv.height = TH; }
      const x = cv.getContext('2d'); if (!x) continue;
      x.drawImage(c, 0, 0); done(cv);
    } catch (err) { warnOnce(err); }
  }
}
function warnOnce(err) { if (!warnOnce.k) { warnOnce.k = 1; console.warn('3D-Figur:', err); } }
/** Leinwände, die nicht mehr auf der Seite sind, sofort klein machen. iOS gibt ihren Speicher sonst erst spät frei; ist das
 *  Leinwand-Budget (einige hundert MB) voll, liefert getContext nichts mehr und alle Figuren bleiben stehen. */
function freeRemoved(list) {
  for (const m of list) for (const n of m.removedNodes) {
    if (n.nodeType !== 1) continue;
    for (const cv of n.matches('canvas.b3') ? [n] : n.querySelectorAll('canvas.b3')) if (!cv.isConnected) cv.width = cv.height = 0;
  }
}
/** WebGL verloren: Figur mit frischem Renderer neu laden (Standbilder werden neu gemalt). */
async function revive() {
  if (reviving || !B) return; reviving = true;
  try { await setLook(JSON.parse(B.key), true); } catch (e) { failed = true; console.warn('3D-Figur nicht verfügbar:', e.message); } finally { reviving = false; }
}
function done(cv) { if (!cv.classList.contains('ok')) { cv.classList.add('ok'); const s = cv.parentNode.querySelector('svg:not(.ed3ov)'); if (s) s.remove(); } }

/** Startet die 3D-Figur. finder(id) liefert die Übung, sex 'm' oder 'f'. */
export function initBody(finder, look) {
  find = finder; if (typeof look === 'string') look = { sex: look }; want = JSON.stringify(look);
  load(look).catch((e) => { failed = true; console.warn('3D-Figur nicht verfügbar:', e.message); });
  requestAnimationFrame(frame);
  new MutationObserver(freeRemoved).observe(document.body, { childList: true, subtree: true });
  // Ziehen dreht die Figur
  let drag = null;
  document.addEventListener('pointerdown', (ev) => { if (ev.target.matches && ev.target.matches('canvas.b3[data-live]')) drag = { x: ev.clientX, a: az }; });
  document.addEventListener('pointermove', (ev) => { if (drag) az = drag.a - (ev.clientX - drag.x) * 0.6; });
  const end = () => { drag = null; }; document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
}
const ROLLSEG = { thigh: ['thigh_l', 'calf_l', 0.5], calf: ['calf_l', 'foot_l', 0.45], back: ['spine_02', 'spine_03', 0.8], pelvis: ['pelvis', 'thigh_l', 0.7] };
let want = null;
/** Aussehen der Figur ändern: { style, sex, hair, hcol, tone, beard, fat, cm, hot } – lädt nur neu, wenn sich etwas geändert hat. */
export async function setLook(look, force) { if (typeof look === 'string') look = { sex: look }; const key = JSON.stringify(look); if (key === want && !force) return; want = key;
  if (!B) { if (!failed) setTimeout(() => { if (want === key) { want = null; setLook(look); } }, 300); return; }
  if (B.key === key && !force) return; const old = B; B = null; cache.forEach((c) => { c.width = c.height = 0; }); cache.clear(); if (old) { old.renderer.dispose(); old.renderer.forceContextLoss(); } for (const k of Object.values(_test.MOVES)) { delete k._p; delete k._fit; delete k._m; } ownReset(); document.querySelectorAll('canvas.b3.ok:not([data-live])').forEach((c) => c.classList.remove('ok')); await load(look); }
export const setSex = setLook;
/** Standbild einer Übung neu zeichnen lassen (nach dem Bearbeiten ihrer Animation). */
export function forget(id) { cache.delete(id); cache.delete(id + '#full'); document.querySelectorAll(`canvas.b3[data-ex="${id}"]:not([data-live])`).forEach((c) => c.classList.remove('ok')); }
/** Körpermaße der geladenen Figur in Bild-Einheiten (für den Baukasten), sonst null. */
export function dims() { if (!B) return null; const u = B.U; return { U: u, torso: B.len.torso / u, a1: B.len.a1 / u, a2: B.len.a2 / u, l1: B.len.l1 / u, l2: B.len.l2 / u, sho: Math.abs(B.rest.upperarm_l.p.x), hip: Math.abs(B.rest.thigh_l.p.x), foot: B.rest.foot_l.p.y / u, tws: B.fz * Math.sign(B.rest['upperarm_' + B.near].p.x) || 1 }; }
/** Haltung einer Bibliotheks-Bewegung so, wie die 3D-Figur sie zeigt (2D, echte Maße) – Vorlage für den Baukasten. */
export function realPose(m, t) { if (!B) return null; const { P, J, M } = rebuild(m, t); return { P, J, M }; }
/** fn(e, m) → Bewegungsstand 0…1 oder null (dann läuft die normale Schleife) – für das Tempo im Training. */
export const setPace = (fn) => { pace = fn; };
export const bodyState = () => ({ ready: !!B, failed, cached: cache.size });
export const _dbg = { shoot: (e, t, w, h, turn = 0) => { shoot(e, t, w, h, turn); return B.renderer.domElement; }, B: () => B, rebuild, pose: (m, t) => { setMove(m); return pose(m, t); } };
