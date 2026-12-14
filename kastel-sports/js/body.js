// 3D-Figur: stellt das Mannequin (CC0, Quaternius) für jede Bewegung aus anim.js in Pose und zeichnet es.
// Die Bewegungen bleiben als zwei Haltungen in der Seitenansicht beschrieben (MOVES); hier werden daraus
// Winkel gelesen, mit den echten Körpermaßen neu aufgebaut, am Kontaktpunkt verankert und per IK auf das Skelett gelegt.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { moveOf, joints, phase, L, _test, ownReset } from './anim.js';
import { musclesOf } from './plans.js';

const V3 = THREE.Vector3, Qn = THREE.Quaternion;
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const W = 900, H = 600, TH = 200;
const COL = { body: 0xdcd6cf, joint: 0x343947, hot: 0xff7a2f, steel: 0x8b94a8, dark: 0x3b4152, wood: 0x5a6074 };
let B0 = null, B = null, find = null, cache = new Map(), az = 0, failed = false, reviving = false;
// Aussehen der Figur. style: 'mensch' (Universal Base Characters, CC0, Quaternius) oder 'puppe' (bisheriges Mannequin).
// Alle Modelle haben dasselbe Skelett (Knochennamen wie beim UE-Mannequin), deshalb bleiben Bewegungen und Baukasten gleich.
// Später: Haut, Haare, Kleidung je Nutzer – kommen als weitere Felder hier hinein und werden in look() ausgewertet.
const FILES = { mensch: { m: 'mensch_m.glb', f: 'mensch_f.glb' }, puppe: { m: 'mann.glb', f: 'frau.glb' } };
/** Hauttöne für den Stil Sportlich, von sehr hell bis sehr dunkel (übliche sechs Stufen). */
export const SKINS = [['#efcdb4', 'Sehr hell'], ['#e2b592', 'Hell'], ['#d2a27a', 'Mittel'], ['#b07a50', 'Gebräunt'], ['#7f5134', 'Dunkel'], ['#4e3020', 'Sehr dunkel']];
// Stile: Haut (null = Textur, sonst Farbe), Haare, Oberteil, Hose, Schuhe. Jeder Wert lässt sich später einzeln überschreiben.
const STYLES = {
  sport: { skin: SKINS[2][0], hair: '#2a2019', top: '#1c2130', bottom: '#252a37', shoes: '#3b4150', sole: '#e9e6e1', cut: 'kurz' },
  // Studio: ganz einfarbig wie eine Skulptur (ohne Textur, auch Haare, Brauen, Augen), nur die Muskel-Markierung färbt.
  studio: { mono: '#d8d2ca', cut: 'kurz' },
};
let LOOK = { style: 'mensch', look: 'studio' };
const lookOf = () => ({ ...(STYLES[LOOK.look] || STYLES.studio), ...(LOOK.my || {}) });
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

async function load(sex) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  // iOS wirft den WebGL-Zugang bei Speichermangel oder nach dem Wechsel in eine andere App gern weg. Dann stünde die Figur still –
  // stattdessen die Figur mit einem frischen Renderer neu aufbauen.
  renderer.domElement.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); if (B && B.renderer === renderer) revive(); });
  renderer.setSize(W, H, false); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 40);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a4f63, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -1.2, near: 0.5, far: 12 }); sun.shadow.bias = -0.002; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xffb070, 1.1); scene.add(rim, rim.target);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.ShadowMaterial({ opacity: 0.38 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.045 })); disc.rotation.x = -Math.PI / 2; disc.position.y = -0.002; scene.add(disc);

  const files = FILES[LOOK.style] || FILES.mensch;
  const gltf = await new GLTFLoader().loadAsync(new URL(`../models/${files[sex === 'f' ? 'f' : 'm']}`, import.meta.url).href);
  const model = gltf.scene; scene.add(model); model.updateMatrixWorld(true);
  const bones = {}, rest = {}, meshes = [];
  model.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) { meshes.push(o); o.frustumCulled = false; o.castShadow = true; } });
  for (const k in bones) rest[k] = { p: bones[k].getWorldPosition(new V3()), q: bones[k].getWorldQuaternion(new Qn()), l: bones[k].quaternion.clone(), lp: bones[k].position.clone() };
  // Materialien: Körper behält seine Textur (Haut, Kleidung) bzw. die Grundfarbe; Vertex-Farbe r = Anteil der Muskel-Markierung.
  // Augen und Brauen behalten ihr Material, Gelenk-Kugeln der Puppe werden dunkel.
  meshes.forEach((m) => {
    const name = (m.material.name || '') + ' ' + m.name, joint = /joint/i.test(name);
    if (/eye|brow|hair/i.test(name)) { m.castShadow = false; m.userData[/brow|hair/i.test(name) ? 'brow' : 'eye'] = 1; return; }
    if (joint) { m.material = new THREE.MeshStandardMaterial({ color: COL.joint, roughness: 0.5, metalness: 0.3 }); return; }
    const o = m.material, mt = o.map ? o.clone() : new THREE.MeshStandardMaterial({ color: COL.body, roughness: 0.62, metalness: 0.02 });
    mt.vertexColors = true; mt.side = THREE.FrontSide; mt.onBeforeCompile = skinShader;
    m.material = mt;
    const n = m.geometry.attributes.position.count; m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); m.userData.body = 1;
  });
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
    m.userData.v = { dom, front, dist };
  });
  B0 = { bones };
  if (LOOK.style === 'mensch') dress(meshes, rest, fz, sex);
  else meshes.filter((m) => m.userData.body).forEach((m) => m.geometry.setAttribute('cl', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 4), 4)));
  const props = new THREE.Group(); scene.add(props);
  B = { renderer, scene, cam, sun, rim, floor, disc, model, bones, rest, meshes, near, far, fz, len, U, base, hipC, shC, props, cur: null, hot: null, grip: -1, sex };
  curl(0.45);
}

// ---------- Aussehen: Kleidung, Haut, Haare ----------
const HOTV = new THREE.Color(COL.hot).toArray().map((v) => v.toFixed(3)).join(',');
/** Shader des Körpers: Attribut cl (rgb Farbe, a Anteil) färbt Kleidung bzw. Haut über die Textur (Licht/Falten bleiben),
 *  Vertex-Farbe r = Muskel-Markierung (orange, leicht leuchtend). */
function skinShader(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', '#include <color_pars_vertex>\nattribute vec4 cl; varying vec4 vCl;').replace('#include <color_vertex>', '#include <color_vertex>\nvCl = cl;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <color_pars_fragment>', '#include <color_pars_fragment>\nvarying vec4 vCl;')
    .replace('#include <color_fragment>', `float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
      #ifdef USE_MAP
      diffuseColor.rgb = mix(diffuseColor.rgb, vCl.rgb * (0.62 + 0.7 * lum), vCl.a);
      #else
      diffuseColor.rgb = mix(diffuseColor.rgb, vCl.rgb, vCl.a);
      #endif
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${HOTV}), vColor.r);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(${HOTV}) * vColor.r * 0.22;`);
}
/** Teilt jeden Vertex einer Körperzone zu (in der Grundhaltung): top, bottom, shoes, scalp oder skin. */
function zones(m, rest, fz, sex) {
  const { dom } = m.userData.v, ps = m.geometry.attributes.position, n = ps.count, z = new Array(n), v = new V3();
  const hip = rest.thigh_l.p.y, knee = rest.calf_l.p.y, ank = rest.foot_l.p.y, chest = rest.spine_03.p.y, neck = rest.neck_01.p.y, head = rest.Head.p;
  const shx = Math.abs(rest.upperarm_l.p.x);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(ps, i).applyMatrix4(m.matrixWorld);
    const b = dom[i], arm = /arm|hand|thumb|index|middle|ring|pinky|clavicle/.test(b) && Math.abs(v.x) > shx * 0.82, fw = (v.z - head.z) * fz;
    let k = 'skin';
    if (/^(foot|ball)/.test(b) || (/^calf/.test(b) && v.y < ank + 0.05)) k = v.y < 0.022 ? 'sole' : 'shoes';
    else if (sex === 'f' && /^(clavicle|upperarm)/.test(b) && v.y > rest.upperarm_l.p.y - 0.03 && Math.abs(v.x) < shx * 1.15) k = 'top';
    else if (!arm && v.y < hip + 0.09 && v.y > (sex === 'f' ? ank + (knee - ank) * 0.3 : knee + (hip - knee) * 0.22)) k = 'bottom';
    else if (!arm && /^(spine|clavicle|pelvis)/.test(b) && v.y >= hip + 0.09 && v.y < neck - 0.04 && (sex !== 'f' || v.y > chest - 0.1)) k = 'top';
    else if (/^Head/.test(b) && v.y > head.y + (fw > 0.03 ? 0.13 : fw > -0.02 ? 0.09 : 0.02) - Math.max(0, -fw - 0.06) * 0.6) k = 'scalp';
    z[i] = k;
  }
  return z;
}
/** Kleidung, Hautfarbe und Haare nach lookOf() anlegen. Haare: Kopfhaut-Dreiecke etwas nach außen versetzt als eigene Hülle,
 *  bei der Frau dazu ein Dutt am Hinterkopf. */
function dress(meshes, rest, fz, sex) {
  const L = lookOf(), col = (h) => new THREE.Color(h);
  if (L.mono) {
    // einfarbig: Textur weg (Normal-Map bleibt für die Muskel-Form), alle Zonen, Haare, Brauen und Augen in einer Farbe
    for (const k of ['skin', 'hair', 'top', 'bottom', 'shoes', 'sole']) L[k] = L.mono;
    meshes.filter((x) => x.userData.body).forEach((x) => { x.material.map = null; x.material.needsUpdate = true; });
    meshes.filter((x) => x.userData.eye || x.userData.brow).forEach((x) => { x.material.map = null; x.material.color.set(L.mono); x.material.needsUpdate = true; });
  } else meshes.filter((x) => x.userData.brow).forEach((x) => x.material.color.set(L.hair || '#3a2c22').multiplyScalar(1.4)); // Brauen: graue Haar-Textur in Haarfarbe
  for (const m of meshes.filter((x) => x.userData.body)) {
    const z = m.userData.z || (m.userData.z = zones(m, rest, fz, sex)), n = z.length, a = new Float32Array(n * 4);
    const pick = { top: L.top, bottom: L.bottom, shoes: L.shoes, sole: L.sole || L.shoes, skin: L.skin, scalp: L.skin };
    for (let i = 0; i < n; i++) { const h = pick[z[i]]; if (h) { const c = col(h); a.set([c.r, c.g, c.b, 1], i * 4); } }
    m.geometry.setAttribute('cl', new THREE.BufferAttribute(a, 4));
    if (m.userData.hair) { m.userData.hair.removeFromParent(); m.userData.hair = null; }
    if (!L.hair || L.cut === 'glatze') continue;
    const g = m.geometry, idx = g.index.array, ps = g.attributes.position, nr = g.attributes.normal, tri = [];
    for (let i = 0; i < idx.length; i += 3) if (z[idx[i]] === 'scalp' && z[idx[i + 1]] === 'scalp' && z[idx[i + 2]] === 'scalp') tri.push(idx[i], idx[i + 1], idx[i + 2]);
    const used = [...new Set(tri)], map = new Map(used.map((v, k) => [v, k])), hp = new Float32Array(used.length * 3), si = new Uint16Array(used.length * 4), sw = new Float32Array(used.length * 4);
    used.forEach((v, k) => { for (let c = 0; c < 3; c++) hp[k * 3 + c] = ps.getComponent(v, c) + nr.getComponent(v, c) * 0.009; for (let c = 0; c < 4; c++) { si[k * 4 + c] = g.attributes.skinIndex.getComponent(v, c); sw[k * 4 + c] = g.attributes.skinWeight.getComponent(v, c); } });
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); hg.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    hg.setIndex(tri.map((v) => map.get(v))); hg.computeVertexNormals();
    const hm = new THREE.MeshStandardMaterial({ color: L.hair, roughness: 0.85, metalness: 0 }), hair = new THREE.SkinnedMesh(hg, hm);
    hair.bind(m.skeleton, m.bindMatrix); hair.frustumCulled = false; hair.castShadow = true; m.parent.add(hair); m.userData.hair = hair;
    if (sex === 'f' && L.cut !== 'kurz-f') {
      const hb = B0.bones.Head, w = rest.Head.p.clone().add(new V3(0, 0.1, -0.1 * fz)), bun = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 12), hm);
      bun.position.copy(hb.worldToLocal(w)); bun.castShadow = true; hb.add(bun); hair.userData.bun = bun;
      hair.addEventListener('removed', () => bun.removeFromParent());
    }
  }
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

function limb(side, upper, lower, end, root, target, pole, l1, l2, defPole) {
  const b = B.bones, to = target.clone().sub(root), d = Math.max(0.02, Math.min(to.length(), l1 + l2 - 0.002)); to.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pp = pole.clone().sub(root); pp.addScaledVector(to, -pp.dot(to));
  if (pp.lengthSq() < 1e-5) { pp.copy(defPole).addScaledVector(to, -defPole.dot(to)); if (pp.lengthSq() < 1e-5) pp.copy(Y).addScaledVector(to, -to.y); }
  pp.normalize();
  const j = root.clone().addScaledVector(to, a).addScaledVector(pp, h), e = root.clone().addScaledVector(to, d);
  const d1 = j.clone().sub(root).normalize(), d2 = e.clone().sub(j).normalize(), n = new V3().crossVectors(pp, d1);
  setWorldQuat(b[upper + side], basis(d1, n, new Qn()).multiply(B.base[upper + side])); b[upper + side].updateMatrixWorld(true);
  setWorldQuat(b[lower + side], basis(d2, n, new Qn()).multiply(B.base[lower + side])); b[lower + side].updateMatrixWorld(true);
  b[end + side].quaternion.copy(B.rest[end + side].l);
  return { j, e, d2 };
}

function pose(m, t) {
  const { P, J, stand, M, ed } = rebuild(m, t), b = B.bones, r = B.rest, fz = B.fz;
  for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r']) b[n].quaternion.copy(r[n].l);
  // Rumpf: Drehung um die Querachse
  const ut = to3(P.s).sub(to3(P.h)).normalize(), d0 = B.shC.clone().sub(B.hipC).normalize(), ang = (v) => Math.atan2(v.z, v.y);
  const Q = new Qn().setFromAxisAngle(X, ang(ut) - ang(d0));
  const A = m.a, Bp = { ...A, ...m.b }, tw = ((A.tw || 0) + ((Bp.tw ?? A.tw ?? 0) - (A.tw || 0)) * t) * Math.PI / 180;
  if (tw) Q.multiply(new Qn().setFromAxisAngle(d0, tw));
  const pel = b.pelvis; setWorldQuat(pel, Q.clone().multiply(r.pelvis.q));
  const hp = to3(P.h).sub(B.hipC.clone().sub(r.pelvis.p).applyQuaternion(Q)); pel.position.copy(pel.parent.worldToLocal(hp)); pel.updateMatrixWorld(true);
  const cu = ((A.c || 0) + ((Bp.c ?? A.c ?? 0) - (A.c || 0)) * t) * Math.PI / 180;
  if (cu) for (const n of ['spine_01', 'spine_02', 'spine_03']) { const loc = r[n].q.clone().invert().multiply(new Qn().setFromAxisAngle(X, cu / 3)).multiply(r[n].q); b[n].quaternion.copy(r[n].l).multiply(loc); }
  const shr = ((A.shr || 0) + ((Bp.shr ?? A.shr ?? 0) - (A.shr || 0)) * t) * Math.PI / 180;
  if (shr) for (const sd of ['l', 'r']) { const n = 'clavicle_' + sd, loc = r[n].q.clone().invert().multiply(new Qn().setFromAxisAngle(Z, shr * Math.sign(r[n].p.x || (sd === 'l' ? 1 : -1)))).multiply(r[n].q); b[n].quaternion.copy(r[n].l).multiply(loc); }
  const hdA = ((A.hd || 0) + ((Bp.hd ?? A.hd ?? 0) - (A.hd || 0)) * t) * Math.PI / 180;
  if (hdA) { const loc = r.neck_01.q.clone().invert().multiply(new Qn().setFromAxisAngle(X, hdA)).multiply(r.neck_01.q); b.neck_01.quaternion.copy(r.neck_01.l).multiply(loc); }
  // Physio-Bewegungen: Kopf seitlich neigen (hs) / drehen (hr), Oberkörper gegen das Becken drehen (rt) – Grad
  const iv = (k) => ((A[k] || 0) + ((Bp[k] ?? A[k] ?? 0) - (A[k] || 0)) * t) * Math.PI / 180, hsA = iv('hs'), hrA = iv('hr'), rtA = iv('rt');
  if (hsA || hrA) { const w = new Qn().setFromAxisAngle(Z, hsA * fz).multiply(new Qn().setFromAxisAngle(Y, hrA)), loc = r.neck_01.q.clone().invert().multiply(w).multiply(r.neck_01.q); b.neck_01.quaternion.multiply(loc); }
  if (rtA) for (const n of ['spine_01', 'spine_02', 'spine_03']) { const loc = r[n].q.clone().invert().multiply(new Qn().setFromAxisAngle(Y, rtA / 3)).multiply(r[n].q); b[n].quaternion.multiply(loc); }
  pel.updateMatrixWorld(true);
  const out = {};
  for (const [side, key, raw] of [[B.near, '', 'ha'], [B.far, '2', 'ha2']]) {
    const root = b['upperarm_' + side].getWorldPosition(new V3()), sg = Math.sign(r['upperarm_' + side].p.x), lat = J.lat[raw];
    const x = lat == null ? root.x : sg * lat, tg = to3(P['arm' + key], x), sh = to3(P.s, root.x);
    // seitliche Auslenkung: Reichweite in der Ebene entsprechend kürzen
    const dx = x - root.x; if (!ed && Math.abs(dx) > 0.01) { const v = tg.clone().sub(sh); v.x = 0; const rr = v.length(), nr = Math.sqrt(Math.max(0, rr * rr - dx * dx)); tg.copy(sh).addScaledVector(v.normalize(), nr); tg.x = x; }
    if (!ed) tg.add(root.clone().sub(sh).setX(0));
    const jl = J.jlat && J.jlat[raw], pole = ed ? to3(P['arm' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5) : to3(P['arm' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5 + sg * (m.el || 0)).add(root.clone().sub(sh).setX(0));
    const o = limb(side, 'upperarm_', 'lowerarm_', 'hand_', root, tg, pole, B.len.a1, B.len.a2, new V3(sg * 0.3, -0.2, -fz));
    const flat = M.floor && J.raw[raw][1] >= 88 && o.d2.y < -0.35;
    if (flat) { setWorldQuat(b['hand_' + side], basis(new V3(0, 0, fz), new V3(0, -1, 0), new Qn()).multiply(B.base['hand_' + side])); }
    out['hand' + key] = o.e; out['fore' + key] = o.d2;
  }
  for (const [side, key, raw] of [[B.near, '', 'f'], [B.far, '2', 'f2']]) {
    const root = b['thigh_' + side].getWorldPosition(new V3()), sg = Math.sign(r['thigh_' + side].p.x), lat = J.lat[raw];
    const x = lat == null ? root.x : sg * lat, tg = to3(P['leg' + key], x), hc = to3(P.h, root.x), dx = x - root.x;
    if (!ed && Math.abs(dx) > 0.01) { const v = tg.clone().sub(hc); v.x = 0; const rr = v.length(), nr = Math.sqrt(Math.max(0, rr * rr - dx * dx)); tg.copy(hc).addScaledVector(v.normalize(), nr); tg.x = x; }
    if (!ed) tg.add(root.clone().sub(hc).setX(0));
    const jl = J.jlat && J.jlat[raw], pole = ed ? to3(P['leg' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5) : to3(P['leg' + key + 'j'], jl != null ? sg * jl : root.x + dx * 0.5 + sg * Math.abs(dx) * 0.4).add(root.clone().sub(hc).setX(0));
    const o = limb(side, 'thigh_', 'calf_', 'foot_', root, tg, pole, B.len.l1, B.len.l2, new V3(0, 0.2, fz));
    if (M.floor && J.raw[raw][1] >= 88 && o.d2.y < -0.62) setWorldQuat(b['foot_' + side], r['foot_' + side].q);
    out['foot' + key] = o.e;
  }
  B.model.updateMatrixWorld(true);
  return out;
}

// ---------- Geräte ----------
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.35, ...o });
function cyl(r, l, c, axis = 'x') { const g = new THREE.CylinderGeometry(r, r, l, 16); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); const o = new THREE.Mesh(g, mat(c)); o.castShadow = true; return o; }
function box(w, h, d, c) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, { metalness: 0.05, roughness: 0.8 })); o.castShadow = true; o.receiveShadow = true; return o; }
function between(o, a, b) { o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(1, a.distanceTo(b), 1); o.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); }
const ROLLSEG = { thigh: ['thigh_l', 'calf_l', 0.5], calf: ['calf_l', 'foot_l', 0.45], back: ['spine_02', 'spine_03', 0.8], pelvis: ['pelvis', 'thigh_l', 0.7] };
function buildProps(m) {
  const g = new THREE.Group(), dyn = [], u = B.U, sw = Math.abs(B.rest.upperarm_l.p.x), z = (x) => (x - 50) * u * B.fz, y = (v) => (90 - v) * u;
  for (const p of m.p) {
    if (p[0] === 'bar') { const o = cyl(0.017, 1.5, COL.steel); o.position.set(0, y(p[2]), z(p[1])); g.add(o); if (m.p.some((q) => q[0] === 'floor') && y(p[2]) < 1.3) for (const s of [-1, 1]) { const st = cyl(0.02, y(p[2]), COL.dark, 'y'); st.position.set(s * 0.72, y(p[2]) / 2, z(p[1])); g.add(st); } }
    if (p[0] === 'bars') for (const s of [-1, 1]) { const o = cyl(0.02, 0.9, COL.steel, 'z'); o.position.set(s * (sw + 0.03), y(p[2]), z(p[1])); g.add(o); for (const e of [-0.4, 0.4]) { const st = cyl(0.02, y(p[2]), COL.dark, 'y'); st.position.set(s * (sw + 0.03), y(p[2]) / 2, z(p[1]) + e); g.add(st); } }
    if (p[0] === 'grip') for (const s of [-1, 1]) { const hgt = Math.max(0.02, y(p[2]) - 0.05); const o = cyl(0.018, 0.3, COL.steel, 'z'); o.position.set(s * sw, hgt, z(p[1])); g.add(o); }
    if (p[0] === 'slab') { const a = new V3(0, y(p[2]), z(p[1])), b2 = new V3(0, y(p[4]), z(p[3])), o = box(p[5] || 0.36, 1, 0.06, COL.wood); between(o, a, b2); const bk = new V3(0, 0, -B.fz * 0.075).applyQuaternion(o.quaternion); o.position.add(bk); g.add(o); }
    if (p[0] === 'bandh') { const o = cyl(0.008, 1, COL.hot, 'y'); g.add(o); dyn.push((h) => between(o, h.hand.clone().addScaledVector(h.fore, 0.08), h.hand2.clone().addScaledVector(h.fore2, 0.08))); }
    if (p[0] === 'box') { const hh = Math.max(0.04, y(p[2]) - 0.035), o = box(p[4] || 0.46, hh, Math.abs(p[3] * u), COL.wood); o.position.set(0, hh / 2, z(p[1] + p[3] / 2)); g.add(o); }
    // Faszienrolle quer auf dem Boden: ['roll', x (nur 2D), Körperteil]. Sie liegt unter der Mitte des Körperteils in der halben Bewegung und bleibt dort liegen, der Körper rollt darüber.
    if (p[0] === 'roll') { const o = cyl(0.075, 0.6, COL.hot), seg = ROLLSEG[p[2]] || ROLLSEG.thigh; o.position.set(0, 0.075, z(p[1])); g.add(o);
      dyn.push((h, t) => { if (o.userData.at || Math.abs(t - 0.5) > 1e-6) return; const a = B.bones[seg[0]].getWorldPosition(new V3()), c = B.bones[seg[1]].getWorldPosition(new V3()); o.position.z = a.lerp(c, seg[2]).z; o.userData.at = 1; }); }
    if (p[0] === 'pad') { const o = box(p[5] || 0.4, p[4] * u, p[3] * u, COL.wood); o.position.set(0, y(p[2]), z(p[1])); g.add(o); }
    if (p[0] === 'wall') { const o = box(1.8, 2.3, 0.05, COL.dark); o.position.set(0, 1.15, z(p[1] - 5.5)); g.add(o); }
    if (p[0] === 'water') { const o = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ color: 0x3aa0ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide })); o.rotation.x = -Math.PI / 2; o.position.y = y(p[1]); g.add(o); }
    if (p[0] === 'band') for (const k of ['', '2']) { const o = cyl(0.008, 1, COL.hot, 'y'); g.add(o); dyn.push((h) => between(o, h['hand' + k], h['foot' + k])); }
    if (p[0] === 'cable') { const o = cyl(0.006, 1, COL.dark, 'y'), hb = cyl(0.014, 0.5, COL.steel); g.add(o, hb); const fx = new V3(0, y(p[2]), z(p[1])); dyn.push((h) => { const c = h.hand.clone().add(h.hand2).multiplyScalar(0.5); c.addScaledVector(h.fore, 0.08); hb.position.copy(c); hb.scale.x = Math.max(0.3, Math.abs(h.hand.x - h.hand2.x) / 0.5 + 0.3); between(o, c, fx); }); }
    if (p[0] === 'bb') { const o = new THREE.Group(), bar = cyl(0.014, 2.0, COL.steel); o.add(bar); for (const s of [-1, 1]) for (const [i, rr] of [[0, 0.21], [1, 0.21]]) { const pl = cyl(p[1] === 'k' ? 0.09 : rr, 0.035, i ? COL.dark : COL.hot); pl.position.x = s * (0.78 + i * 0.045); o.add(pl); } g.add(o); dyn.push((h) => { o.position.copy(h.hand).add(h.hand2).multiplyScalar(0.5).addScaledVector(h.fore.clone().add(h.fore2).normalize(), 0.085); }); }
    if (p[0] === 'db') for (const k of p[2] === 1 ? [''] : ['', '2']) { const o = new THREE.Group(), ax = p[1] === 'z' ? 'z' : 'x'; o.add(cyl(0.013, 0.2, COL.steel, ax)); for (const s of [-1, 1]) { const w = cyl(0.05, 0.06, COL.hot, ax); w.position[ax] = s * 0.1; o.add(w); } g.add(o); dyn.push((h) => o.position.copy(h['hand' + k]).addScaledVector(h['fore' + k], 0.085)); }
    if (p[0] === 'kb') for (const k of p[1] === 2 ? ['', '2'] : ['']) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), mat(COL.hot)); o.castShadow = true; g.add(o); dyn.push((h) => o.position.copy(h['hand' + k]).addScaledVector(h['fore' + k], 0.19)); }
    if (p[0] === 'ring') for (const k of ['', '2']) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 28), mat(COL.wood)), st = cyl(0.006, 1, COL.dark, 'y'); o.rotation.y = Math.PI / 2; g.add(o, st); dyn.push((h) => { const c = h['hand' + k].clone().addScaledVector(h['fore' + k], 0.07); o.position.copy(c).add(new V3(0, 0.1, 0)); between(st, o.position.clone().add(new V3(0, 0.1, 0)), new V3(c.x, 3, c.z)); }); }
    if (p[0] === 'wheel') { const o = cyl(0.09, 0.05, COL.hot), ax = cyl(0.012, 0.5, COL.steel); const w = new THREE.Group(); w.add(o, ax); g.add(w); dyn.push((h) => { w.position.copy(h.hand).add(h.hand2).multiplyScalar(0.5); w.position.y = 0.09; w.position.z += 0.02 * B.fz; }); }
    // Miniband um beide Knöchel; Band von der Hand zu einem festen Punkt (Tür/Sprossenwand): ['bandx', x, y, seitlich in m]
    if (p[0] === 'loop') { const o = cyl(0.01, 1, COL.hot, 'y'); g.add(o); dyn.push((h) => between(o, h.foot.clone().add(new V3(0, 0.1, 0)), h.foot2.clone().add(new V3(0, 0.1, 0)))); }
    if (p[0] === 'bandx') { const o = cyl(0.008, 1, COL.hot, 'y'), post = cyl(0.025, 2.1, COL.dark, 'y'), fx = new V3(Math.sign(B.rest['upperarm_' + B.near].p.x) * p[3], y(p[2]), z(p[1])); post.position.set(fx.x, 1.05, fx.z); g.add(o, post); dyn.push((h) => between(o, h.hand.clone().addScaledVector(h.fore, 0.07), fx)); }
    if (p[0] === 'rope') { const o = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.007, 6, 40, Math.PI * 1.55), mat(COL.hot)); o.rotation.y = Math.PI / 2; g.add(o); dyn.push((h, t) => { o.position.set(0, h.hand.y, h.hand.z); o.rotation.set(0, Math.PI / 2, 0); o.rotateZ(t * Math.PI * 2 + 0.7); }); }
  }
  return { g, dyn };
}

function setMove(m) {
  if (B.cur === m) return; B.cur = m;
  if (!m._p) m._p = buildProps(m);
  B.props.clear(); B.props.add(m._p.g);
  const M = meta(m); B.floor.visible = B.disc.visible = M.floor; curl(M.grip ? 0.95 : 0.42);
  if (!m._fit) {
    const bb = new THREE.Box3(), v = new V3();
    for (const t of [0, 0.5, 1]) { const h = pose(m, t); m._p.dyn.forEach((f) => f(h, t)); for (const n of ['Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r', 'pelvis', 'lowerarm_l', 'calf_l', 'calf_r']) bb.expandByPoint(B.bones[n].getWorldPosition(v)); const hd = B.bones.Head.getWorldPosition(v).clone(), up = new V3(0, 0.2, 0).applyQuaternion(B.bones.Head.getWorldQuaternion(new Qn())); bb.expandByPoint(hd.add(up)); }
    m._p.g.children.forEach((o) => { if (!o.geometry || (o.geometry.type !== 'PlaneGeometry' && !(o.geometry.parameters && o.geometry.parameters.height > 2))) bb.expandByPoint(o.position); });
    if (M.floor) bb.min.y = Math.min(bb.min.y, 0);
    bb.min.x = Math.min(bb.min.x, -0.35); bb.max.x = Math.max(bb.max.x, 0.35);
    const c = bb.getCenter(new V3()), s = bb.getSize(new V3());
    m._fit = { c, r: Math.max(s.y * 0.5, Math.hypot(s.z, s.x * 0.6) * 0.5, 0.55) * 1.12 };
  }
}
function paint(e) {
  const { p, s: sec } = musclesOf(e), key = p.join() + '|' + sec.join();
  if (B.hot === key) return; B.hot = key;
  const rl = (l, w) => l.flatMap((k) => (HOT[k] || []).map(([re, side, near]) => [re, side, near || 0, w])), rules = [...rl(p, 0.9), ...rl(sec, 0.4)];
  B.meshes.filter((m) => m.userData.body).forEach((m) => {
    const { dom, front, dist } = m.userData.v, col = m.geometry.attributes.color;
    for (let i = 0; i < dom.length; i++) {
      let k = 0;
      for (const [re, side, near, w] of rules) if (re.test(dom[i]) && (near ? dist[i] < near : true)) k = Math.max(k, w * (side ? Math.max(0, Math.min(1, front[i] * side * 2.2 + 0.35)) : 1));
      col.setXYZ(i, k, k, k);
    }
    col.needsUpdate = true;
  });
}
function shoot(e, t, w, h, turn, zoom = w === TH ? 0.74 : 1) {
  const m = moveOf(e); setMove(m); paint(e);
  const hands = pose(m, t); m._p.dyn.forEach((f) => f(hands, t));
  const f = m._fit, a = ((m.cam ?? (m.view === 'front' ? 62 : m.view === 'back' ? -40 : 30)) + turn) * Math.PI / 180, el = 0.16, nx = Math.sign(B.rest['upperarm_' + B.near].p.x);
  const asp = w / h, fov = B.cam.fov * Math.PI / 360, dist = f.r / Math.sin(fov) / Math.min(1, asp * 0.9) * (zoom === 'full' ? 1.4 : zoom);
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
      if (cv.width !== W) { cv.width = W; cv.height = H; }
      const m = moveOf(e); shoot(e, phase(m, ts / 1000), W, H, az); if (blit(cv, W, H)) done(cv);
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
        const m = moveOf(e); shoot(e, m.th ?? (m.hold ? 0.5 : 0.7), TH, TH, 0, full ? 'full' : 0.74);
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
  try { await setSex(B.sex, true); } catch (e) { failed = true; console.warn('3D-Figur nicht verfügbar:', e.message); } finally { reviving = false; }
}
function done(cv) { if (!cv.classList.contains('ok')) { cv.classList.add('ok'); const s = cv.parentNode.querySelector('svg'); if (s) s.remove(); } }

/** Startet die 3D-Figur. finder(id) liefert die Übung, sex 'm' oder 'f'. */
export function initBody(finder, sex) {
  find = finder;
  load(sex).catch((e) => { failed = true; console.warn('3D-Figur nicht verfügbar:', e.message); });
  requestAnimationFrame(frame);
  new MutationObserver(freeRemoved).observe(document.body, { childList: true, subtree: true });
  // Ziehen dreht die Figur
  let drag = null;
  document.addEventListener('pointerdown', (ev) => { if (ev.target.matches && ev.target.matches('canvas.b3[data-live]')) drag = { x: ev.clientX, a: az }; });
  document.addEventListener('pointermove', (ev) => { if (drag) az = drag.a - (ev.clientX - drag.x) * 0.6; });
  const end = () => { drag = null; }; document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
}
/** Aussehen setzen ({ style: 'mensch' | 'puppe' }); lädt die Figur neu, wenn sie schon da ist. */
export async function setLook(look) { const same = JSON.stringify({ ...LOOK, ...look }) === JSON.stringify(LOOK); LOOK = { ...LOOK, ...look }; if (B && !same) await setSex(B.sex, true); }
export async function setSex(sex, force) { if (B && B.sex === sex && !force) return; const old = B; B = null; cache.forEach((c) => { c.width = c.height = 0; }); cache.clear(); if (old) { old.renderer.dispose(); old.renderer.forceContextLoss(); } for (const k of Object.values(_test.MOVES)) { delete k._p; delete k._fit; delete k._m; } ownReset(); document.querySelectorAll('canvas.b3.ok:not([data-live])').forEach((c) => c.classList.remove('ok')); await load(sex); }
/** Standbild einer Übung neu zeichnen lassen (nach dem Bearbeiten ihrer Animation). */
export function forget(id) { cache.delete(id); cache.delete(id + '#full'); document.querySelectorAll(`canvas.b3[data-ex="${id}"]:not([data-live])`).forEach((c) => c.classList.remove('ok')); }
/** Körpermaße der geladenen Figur in Bild-Einheiten (für den Baukasten), sonst null. */
export function dims() { if (!B) return null; const u = B.U; return { U: u, torso: B.len.torso / u, a1: B.len.a1 / u, a2: B.len.a2 / u, l1: B.len.l1 / u, l2: B.len.l2 / u, sho: Math.abs(B.rest.upperarm_l.p.x), hip: Math.abs(B.rest.thigh_l.p.x), foot: B.rest.foot_l.p.y / u }; }
/** Haltung einer Bibliotheks-Bewegung so, wie die 3D-Figur sie zeigt (2D, echte Maße) – Vorlage für den Baukasten. */
export function realPose(m, t) { if (!B) return null; const { P, J, M } = rebuild(m, t); return { P, J, M }; }
export const bodyState = () => ({ ready: !!B, failed, cached: cache.size });
export const _dbg = { shoot: (e, t, w, h, turn = 0) => { shoot(e, t, w, h, turn); return B.renderer.domElement; }, B: () => B, rebuild };
