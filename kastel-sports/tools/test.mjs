// node --test formwerk/tools/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES } from '../js/exercises.js';
import { GOALS, SKILLS, EQ_SETS, EQ_EXTRA, eqOf, eqLabel, canDo, MUS, MUSF, EQ, generate, musclesOf, overlap, inGroup, defItem, restFor, REST, SKILL_X } from '../js/plans.js';
const STUDIO = EQ_SETS.find((s) => s.id === 'studio').eq;
import { kcal, metric, trend, bmr, tdee } from '../js/stats.js';

const by = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
test('Übungsdaten sind vollständig', () => {
  for (const e of EXERCISES) { assert.ok(MUS[e.m], e.id + ' Muskel'); assert.ok(EQ[e.e], e.id + ' Gerät'); assert.ok(e.n && e.h && e.l >= 1 && e.l <= 3, e.id); }
  for (const s of Object.values(SKILLS)) for (const id of s.chain) assert.ok(by[id], 'Skill-Stufe ' + id);
});
test('Jede Übung hat feine Muskeln (primär/sekundär), alte Daten fallen auf die Gruppe zurück', () => {
  for (const [k, [n, g]] of Object.entries(MUSF)) assert.ok(n && MUS[g], 'Muskel ' + k);
  for (const e of EXERCISES) {
    assert.ok(e.m1 && e.m1.length, e.id + ' ohne primäre Muskeln');
    for (const k of [...e.m1, ...(e.m2 || [])]) assert.ok(MUSF[k], e.id + ' unbekannter Muskel ' + k);
    assert.equal(new Set([...e.m1, ...(e.m2 || [])]).size, e.m1.length + (e.m2 || []).length, e.id + ' doppelt');
  }
  assert.deepEqual(musclesOf(by.seitheben).p, ['schulter_s']);
  assert.deepEqual(musclesOf({ m: 'brust' }), { p: ['brust'], s: ['trizeps', 'schulter_v'] });
  assert.deepEqual(musclesOf({ m: 'quad', m1: ['quad', 'gibtsnicht'] }).p, ['quad']);
  assert.equal(overlap(by.bankdruecken, by.dips), 2);
  assert.equal(overlap(by.bankdruecken, by.enge_liegestuetz), 1);
  assert.equal(overlap(by.bankdruecken, by.wadenheben), 0);
  assert.equal(overlap(by.klimmzug, by.kniebeuge), 0);
  assert.ok(inGroup(by.kreuzheben, 'po') && inGroup(by.kreuzheben, 'ruecken_u') && !inGroup(by.kreuzheben, 'brust'));
});
test('jede Kombination liefert einen brauchbaren Plan', () => {
  let n = 0;
  for (const g of GOALS) for (const f of g.focus) for (const lvl of [1, 2, 3]) for (const s of EQ_SETS) for (const days of [2, 3, 4, 5, 6]) {
    const p = generate({ goal: g.id, focus: f.id, lvl, eq: s.eq, days }, EXERCISES), tag = [g.id, f.id, lvl, s.id, days].join('/');
    assert.equal(p.days.length, days, tag);
    assert.equal(new Set(p.days.map((d) => d.name)).size, days, tag + ' Tagesnamen');
    for (const d of p.days) {
      assert.ok(d.items.length >= 2, tag + ' ' + d.name + ' hat nur ' + d.items.length);
      assert.equal(new Set(d.items.map((i) => i.ex)).size, d.items.length, tag + ' doppelte Übung');
      for (const it of d.items) { const e = by[it.ex]; assert.ok(e, tag); assert.ok(e.l <= lvl || (g.id === 'calis' && e.p.startsWith('skill')), tag + ' zu schwer: ' + e.id); assert.ok(e.e === 'none' || s.eq.includes(e.e), tag + ' Gerät fehlt: ' + e.id); assert.ok(it.sets > 0 && it.tgt > 0); assert.equal(it.t, e.t); }
    }
    n++;
  }
  assert.ok(n > 400);
});
test('Calisthenics bleibt beim Körpergewicht, Studio-Pläne nutzen Gewichte', () => {
  const c = generate({ goal: 'calis', focus: 'grund', lvl: 2, eq: STUDIO, days: 3 }, EXERCISES);
  assert.ok(c.days.every((d) => d.items.every((i) => by[i.ex].c === 'c')));
  const m = generate({ goal: 'muskel', focus: 'auto', lvl: 2, eq: STUDIO, days: 3 }, EXERCISES);
  assert.ok(m.days[0].items.filter((i) => by[i.ex].e !== 'none').length >= 4);
  const k = generate({ goal: 'kraft', focus: 'auto', lvl: 2, eq: STUDIO, days: 3 }, EXERCISES);
  assert.deepEqual([k.days[0].items[0].sets, k.days[0].items[0].tgt], [5, 5]);
});
test('Skill-Plan richtet sich nach abgehakten Stufen', () => {
  const o = { goal: 'calis', focus: 'pl', lvl: 3, eq: ['bar', 'dip'], days: 3 };
  const a = generate({ ...o, done: { pl_lean: 1, crow: 1, pseudo_planche_pu: 1 } }, EXERCISES);
  assert.ok(a.days[0].items.some((i) => i.ex === 'pl_tuck'));
});
test('Kalorien, Bestwert und Trend', () => {
  const s = { dur: 3600, rpe: 6, items: [{ ex: 'bankdruecken', sets: [{ v: 10, w: 60, done: 1 }, { v: 8, w: 70, done: 1 }] }] };
  const k = kcal(s, 80, by); assert.ok(k > 250 && k < 500, 'kcal ' + k);
  assert.ok(kcal({ ...s, items: [{ ex: 'laufen', sets: [{ v: 3600, done: 1 }] }] }, 80, by) > 600);
  assert.equal(Math.round(metric(s.items[0], by.bankdruecken).v), 89);
  assert.equal(metric({ sets: [{ v: 40, done: 1 }, { v: 55, done: 1 }] }, by.plank).v, 55);
  const pm = { kg: 80, cm: 180, age: 30, sex: 'm', act: 3 }, pf = { kg: 60, cm: 165, age: 30, sex: 'f', act: 1 };
  assert.equal(bmr(pm), 1780); assert.equal(bmr(pf), 1320); assert.equal(tdee(pm), 2759); assert.equal(tdee(pf), 1584);
  assert.ok(kcal(s, pf, by) < kcal(s, pm, by), 'leichter + kleiner = weniger kcal');
  assert.equal(kcal(s, 80, by), kcal(s, { kg: 80 }, by));
  assert.equal(trend([10, 10, 10, 12, 12, 13]), 1); assert.equal(trend([12, 12, 10, 10]), -1); assert.equal(trend([10]), 0);
});

test('Jede Übung hat eine eigene 3D-Bewegung, Beschreibungen finden die passende', async () => {
  const A = await import('../js/anim.js'), { EXERCISES: E } = await import('../js/exercises.js'), M = A._test.MOVES;
  for (const e of E) assert.ok(M[A._test.BY_ID[e.id]] || M[A._test.BY_PAT[e.p]], 'keine Bewegung: ' + e.id);
  for (const k of Object.keys(A._test.WORDS)) assert.ok(M[k], 'Schlüsselwort ohne Bewegung: ' + k);
  assert.equal(A.guess('Sandsack vom Boden heben wie beim Kreuzheben')[0].k, 'deadlift');
  assert.equal(A.guess('Liegestütze mit engen Händen')[0].k, 'pushclose');
  // Mehrzahl, Umlaute, englische Namen und Calisthenics-Skills werden erkannt
  for (const [t, k] of [['Klimmzüge', 'pullup'], ['Pull ups', 'pullup'], ['Kniebeugen', 'squat'], ['Squats', 'squat'], ['Front Lever', 'fl'], ['Skin the Cat', 'skincat'], ['Toes to bar', 't2b'],
    ['Negative Klimmzüge', 'pullneg'], ['Archer Liegestütz', 'archer'], ['Hängendes Beinheben', 'hlegraise'], ['Australian Pull-ups', 'row'], ['Handstand', 'hs'], ['Pistol Squat', 'pistol'], ['Ausfallschritte', 'lunge']])
    assert.equal(A.guess(t)[0].k, k, t);
  assert.equal(A.guess('Blablub', { m: 'brust' })[0].score, 0);
  const names = Object.keys(A._test.WORDS).map(A.moveName); assert.ok(names.every((n) => n.length > 1));
  assert.equal(A.moveOf({ mv: 'squat' }), M.squat);
});

test('Recovery-Plan bleibt locker: nur Physio, Mobility und leichte Ausdauer', () => {
  for (const focus of ['aktiv', 'mobil']) {
    const p = generate({ goal: 'recovery', focus, lvl: 2, eq: STUDIO, days: 4 }, EXERCISES);
    for (const d of p.days) for (const i of d.items) assert.ok(['mob', 'cardio', 'physio'].includes(by[i.ex].p), focus + ': ' + i.ex);
    for (const d of p.days) for (const i of d.items) if (by[i.ex].p === 'cardio') assert.ok(i.tgt <= 30 * 60 && by[i.ex].id !== 'laufen');
  }
  const a = generate({ goal: 'recovery', focus: 'aktiv', lvl: 1, eq: [], days: 3 }, EXERCISES);
  assert.ok(a.days.some((d) => d.items.some((i) => by[i.ex].p === 'cardio')));
});

test('Recovery nach Körperpartie: Physio-Übungen der gewählten Partie, jede mit eigener Bewegung', async () => {
  const A = await import('../js/anim.js'), { ZONE } = await import('../js/plans.js');
  const phys = EXERCISES.filter((e) => e.p === 'physio');
  for (const z of Object.keys(ZONE)) assert.ok(phys.filter((e) => e.z === z).length >= 3, 'zu wenig Übungen: ' + z);
  for (const e of phys) assert.ok(ZONE[e.z] && e.c === 'p', e.id);
  assert.equal(new Set(phys.map((e) => A._test.BY_ID[e.id])).size, phys.length, 'jede Physio-Übung hat eine eigene Bewegung');
  for (const z of Object.keys(ZONE)) {
    const p = generate({ goal: 'recovery', focus: z, lvl: 1, eq: [], days: 3 }, EXERCISES);
    for (const d of p.days) { assert.ok(d.items.every((i) => by[i.ex].p === 'physio'), z); assert.equal(by[d.items[0].ex].z, z, z); }
  }
  const s = generate({ goal: 'recovery', focus: 'schulter', lvl: 1, eq: ['band'], days: 2 }, EXERCISES);
  assert.ok(s.days.some((d) => d.items.some((i) => i.ex === 'aussenrot_band')));
});

test('Recovery im normalen Plan: Reha-Tage, Reha-Block, Schonen und Leicht für jeden Bereich', async () => {
  const { ZONE, zoneLoad } = await import('../js/plans.js');
  // Stichproben der Belastung
  assert.equal(zoneLoad(by.bankdruecken || by.liegestuetz, 'schulter'), 2);
  assert.equal(zoneLoad(by.liegestuetz, 'knie'), 0);
  assert.equal(zoneLoad(by.kniebeuge_kg, 'knie'), 2);
  assert.equal(zoneLoad(by.aussenrot_band, 'schulter'), 0, 'Physio ist immer frei');
  for (const z of Object.keys(ZONE)) for (const goal of ['muskel', 'kraft', 'calis', 'fett', 'fit', 'ausdauer']) for (const set of [0, 2]) for (const days of [2, 3, 4, 6]) {
    const tag = [z, goal, set, days].join('/'), G = GOALS.find((g) => g.id === goal), focus = G.focus[0].id;
    // eigene Reha-Tage + schonen: Tage bleiben gleich, Reha-Tage nur Physio, sonst keine Übung, die den Bereich belastet
    const p = generate({ goal, focus, lvl: 2, eq: EQ_SETS[set].eq, days, rz: z, rmode: 'tage', rload: 'schonen', rdays: 2 }, EXERCISES);
    assert.equal(p.days.length, days, tag);
    const rd = p.days.filter((d) => d.reha);
    assert.equal(rd.length, Math.min(2, days - 1), tag + ' Reha-Tage');
    for (const d of rd) { assert.ok(d.items.length >= 3 && d.items.every((i) => by[i.ex].p === 'physio'), tag); assert.equal(by[d.items[0].ex].z, z, tag); }
    for (const d of p.days.filter((x) => !x.reha)) { assert.ok(d.items.length >= 1, tag + ' leerer Tag ' + d.name); for (const i of d.items) assert.equal(zoneLoad(by[i.ex], z), 0, tag + ': ' + i.ex); }
    for (const d of p.days) for (const i of d.items) { assert.ok(by[i.ex], tag); if (i.statt) assert.ok(by[i.statt] && zoneLoad(by[i.statt], z) > 0, tag + ' statt ' + i.statt); }
    assert.ok(p.rz === z && p.name.includes(ZONE[z]), tag);
    // Reha-Block in jedem Training + leicht
    const b = generate({ goal, focus, lvl: 2, eq: EQ_SETS[set].eq, days, rz: z, rmode: 'block', rload: 'leicht' }, EXERCISES);
    assert.equal(b.days.length, days, tag);
    for (const d of b.days) { assert.ok(d.items[0].reha && by[d.items[0].ex].z === z, tag + ' Block'); for (const i of d.items) if (!i.reha) assert.ok(zoneLoad(by[i.ex], z) < 2 || by[i.ex].l === 1, tag + ' leicht: ' + i.ex); }
  }
  // Nur Recovery = bisheriger Recovery-Plan
  const n = generate({ goal: 'muskel', focus: 'auto', lvl: 2, eq: [], days: 3, rz: 'knie', rmode: 'nur' }, EXERCISES);
  assert.equal(n.goal, 'recovery'); assert.ok(n.days.every((d) => d.items.every((i) => by[i.ex].p === 'physio')));
  // Schulter schonen im Studio: Muskelaufbau mit Beintagen statt Oberkörper
  const s = generate({ goal: 'muskel', focus: 'auto', lvl: 2, eq: STUDIO, days: 4, rz: 'schulter', rmode: 'tage', rload: 'schonen', rdays: 1 }, EXERCISES);
  assert.ok(s.days.filter((d) => !d.reha).every((d) => d.items.filter((i) => ['knee', 'hinge', 'lunge', 'glute'].includes(by[i.ex].p)).length >= 3));
  // ohne Recovery unverändert
  const o = { goal: 'muskel', focus: 'auto', lvl: 2, eq: STUDIO, days: 3 };
  assert.deepEqual(generate(o, EXERCISES).days, generate({ ...o, rz: null }, EXERCISES).days);
});

test('Baukasten: eigene Animation wird gespeichert und abgespielt', async () => {
  const { fromMove } = await import('../js/editor.js');
  const { moveOf, moveByKey, validAnim, _test } = await import('../js/anim.js');
  const a = fromMove(moveByKey('lunge'));
  assert.ok(validAnim(a) && a.a.f2 && a.b.f2, 'zweites Bein fehlt');
  assert.ok(a.ed === 1 && Math.abs(Math.hypot(a.a.s[0] - a.a.h[0], a.a.s[1] - a.a.h[1]) - 21.02) < 0.2, 'Rumpflänge');
  const e = { id: 'x1', m: 'quad', anim: JSON.parse(JSON.stringify(a)) }, m = moveOf(e);
  assert.notEqual(m, e.anim); m._fit = { x: 1 }; assert.ok(!JSON.stringify(e).includes('_fit'), 'Arbeitsdaten landen im Speicher');
  for (const t of [0, 0.5, 1]) { const J = _test.joints(m, t); assert.ok([J.h, J.s, ...J.leg, ...J.arm].every((p) => p.every(Number.isFinite))); }
  assert.equal(moveOf({ id: 'x2', m: 'quad', anim: { a: {} } }), _test.MOVES.squat, 'kaputte Animation fällt zurück');
  const { phase } = await import('../js/anim.js');
  assert.equal(phase({ hold: 1, stay: 1 }, 1.5), 1, 'Halten bleibt in der Endhaltung');
  const P = { h: [50, 56], s: [50, 30], ha: [50, 50], f: [50, 90] }, j = (e) => _test.joints({ a: { ...P, e }, b: {}, p: [] }, 0).arm[0][0];
  assert.ok(j([58, 40]) > 50 && j([42, 40]) < 50, 'Ellbogen-Punkt bestimmt die Knickrichtung');
});

test('Varianten: jede Gruppe zeigt auf echte Übungen, neue Varianten sind erreichbar', async () => {
  const { VARIANTS, variantsOf } = await import('../js/plans.js');
  for (const g of VARIANTS) for (const id of g) assert.ok(by[id], 'Variante fehlt: ' + id);
  for (const id of ['hip_thrust_kg', 'hip_thrust_1', 'hip_thrust_kh']) assert.ok(variantsOf('hip_thrust').includes(id), id);
  assert.ok(!variantsOf('hip_thrust').includes('hip_thrust'));
  assert.ok(variantsOf('pistol').includes('shrimp'), 'Skill-Pfad zählt als Gruppe');
  assert.deepEqual(variantsOf('gibtsnicht'), []);
});
test('Mobility → Animal Walks & Sprünge mischt Gänge und Sprünge', () => {
  const p = generate({ goal: 'beweglich', focus: 'animal', lvl: 1, eq: [], days: 3 }, EXERCISES);
  for (const d of p.days) {
    assert.ok(d.items.filter((i) => by[i.ex].p === 'animal' || i.ex === 'bear_crawl' || i.ex === 'inchworm').length >= 3, d.name);
    assert.ok(d.items.some((i) => by[i.ex].p === 'plyo'), d.name + ' ohne Sprung');
  }
  assert.ok(p.days.some((d) => d.items.some((i) => i.ex === 'froschsprung')));
});

test('Namen: englisch, deutscher Name als Suchbegriff, keine doppelten Namen', () => {
  const by = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
  assert.equal(by.entengang.n, 'Duck Walk'); assert.match(by.entengang.d, /Entengang/);
  assert.equal(by.liegestuetz.n, 'Push-ups'); assert.equal(by.liegestuetz.d, 'Liegestütze');
  assert.equal(new Set(EXERCISES.map((e) => e.n.toLowerCase())).size, EXERCISES.length);
  for (const e of EXERCISES) assert.ok(!/[äöüßÄÖÜ]/.test(e.n), 'deutscher Name: ' + e.n);
});

test('Pausen richten sich nach Kategorie und Stufe', () => {
  const ex = (p, l = 1, t = 0) => ({ id: 'x', p, l, t, c: 'c' });
  const sq = ex('squat', 1);
  assert.deepEqual([1, 2, 3].map((l) => restFor(sq, l, 'main', 'kraft')), [120, 180, 210]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(sq, l, 'acc', 'muskel')), [90, 120, 150]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(sq, l, 'iso', 'muskel')), [60, 75, 90]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(sq, l, 'acc', 'fett')), [45, 30, 30]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(ex('hiit', 1, 1), l)), [60, 30, 15]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(ex('plyo'), l)), [60, 90, 120]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(ex('skill_hs', 1, 1), l)), [120, 150, 180]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(ex('physio', 1, 1), l)), [30, 30, 45]);
  assert.equal(restFor(ex('mob', 1, 1), 3), 10);
  assert.equal(restFor(ex('cardio', 1, 1), 2), 0);
  assert.equal(restFor(ex('squat', 3), 2, 'main', 'kraft'), 210, 'schwere Übung +30 s');
  assert.equal(defItem(sq, 3, 'main', 'kraft').rest, 210);
  for (const g of GOALS) for (const f of g.focus) for (const lvl of [1, 2, 3]) {
    const p = generate({ goal: g.id, focus: f.id, lvl, eq: STUDIO, days: 3 }, EXERCISES);
    for (const d of p.days) for (const it of d.items) assert.ok(it.rest >= 0 && it.rest <= 240, g.id + '/' + f.id + ' ' + it.ex + ' Pause ' + it.rest);
  }
  assert.ok(Object.values(REST).every((r) => r.length === 4));
});

test('anspruchsvolle Skills bekommen Skill-Pausen', () => {
  const by = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
  for (const id of SKILL_X) assert.ok(by[id], 'Übung fehlt: ' + id);
  const pistol = by.pistol;
  assert.deepEqual([1, 2, 3].map((l) => restFor({ ...pistol, l: 1 }, l, 'acc', 'calis')), [120, 150, 180]);
  assert.equal(restFor(pistol, 3, 'acc', 'calis'), 210, 'Profi + schwer');
  assert.equal(restFor(by.dragon_flag, 2, 'core', 'calis'), REST.skill[2] + 30);
});

// ---------- Fitness-Check (level.js) ----------
import * as LV from '../js/level.js';
test('Fitness-Check: Punkte, Level, Deckel für Neue, schwächster Bereich', () => {
  assert.equal(LV.points(0, [10, 30]), 0); assert.equal(LV.points(10, [10, 30]), 40); assert.equal(LV.points(30, [10, 30]), 75); assert.equal(LV.points(500, [10, 30]), 100);
  for (const a of LV.AREAS) for (const v of a.v) { assert.ok(by[v.ex], 'Test-Übung fehlt: ' + v.ex); assert.ok(LV.UNIT[v.u] && v.m[0] < v.m[1] && v.w[0] < v.w[1], v.ex); }
  const t = { push: { ex: 'liegestuetz', v: 18 }, pull: { ex: 'klimmzug', v: 6 }, legs: { ex: 'kniebeuge_kg', v: 38 }, core: { ex: 'plank', v: 75 } };
  const r = LV.evaluate(t, { sex: 'm', kg: 80, exp: 2, freq: 2 }); assert.equal(r.lvl, 2); assert.equal(r.tested, 4);
  const pro = { push: { ex: 'liegestuetz', v: 50 }, pull: { ex: 'klimmzug', v: 20 }, legs: { ex: 'kniebeuge_kg', v: 60 }, core: { ex: 'plank', v: 240 } };
  assert.equal(LV.evaluate(pro, { sex: 'm', exp: 3 }).lvl, 3);
  assert.equal(LV.evaluate(pro, { sex: 'm', exp: 0 }).lvl, 2, 'Neue höchstens Fortgeschritten');
  assert.ok(LV.evaluate(t, { sex: 'f' }).score > r.score, 'Frauen-Grenzen niedriger');
  // leichtere Variante zählt weniger, Studio-Test über 1RM / Körpergewicht
  assert.ok(LV.testPoints('push', { ex: 'knie_liegestuetz', v: 18 }, 'm') < LV.testPoints('push', { ex: 'liegestuetz', v: 18 }, 'm'));
  assert.equal(Math.round(LV.e1rm(100, 5)), 117); assert.equal(LV.e1rm(100, 1), 100);
  assert.equal(LV.testPoints('legs', { ex: 'kniebeuge', v: 1, kg: 120 }, 'm', 80), 75);
  assert.equal(LV.evaluate({ ...t, core: { ex: 'plank', v: 5 } }, { sex: 'm' }).weak, 'core');
  // ohne Test: Level aus Häufigkeit und Erfahrung
  assert.equal(LV.evaluate({}, { freq: 0, exp: 0 }).lvl, 1); assert.equal(LV.evaluate({}, { freq: 2, exp: 2 }).lvl, 2); assert.equal(LV.evaluate({}, { freq: 3, exp: 3 }).lvl, 3);
  assert.deepEqual(LV.skillsFrom({ pull: { ex: 'klimmzug', v: 6 } }), { australian: 1, klimmzug: 1 });
});
test('Plan mit schwächstem Bereich bekommt je Tag eine Übung mehr', () => {
  const o = { goal: 'calis', focus: 'grund', lvl: 2, days: 3, eq: ['bar', 'dip'] };
  const a = generate(o, EXERCISES), b = generate({ ...o, weak: 'pull' }, EXERCISES);
  a.days.forEach((d, i) => assert.equal(b.days[i].items.length, d.items.length + 1));
});

test('Geräte: Ort + Zusatzgeräte, Bänder austauschbar, Faszienrolle und Box im Plan', () => {
  assert.deepEqual(EQ_SETS.map((s) => s.id), ['heim', 'park', 'studio']);
  assert.deepEqual(eqOf('heim', []), []); assert.deepEqual(eqOf('park', ['band']).sort(), ['band', 'bar', 'dip']); assert.deepEqual(eqOf('nix', ['kh']), ['kh']);
  assert.equal(eqLabel('heim', []), 'Zuhause'); assert.equal(eqLabel('park', ['rolle']), 'Fitnesspark + Faszienrolle'); assert.equal(eqLabel('studio', ['bar', 'ring']), 'Fitnessstudio + Ringe');
  for (const k of EQ_EXTRA) assert.ok(EQ[k], k);
  for (const e of EXERCISES) assert.ok(EQ[e.e], e.id + ': unbekanntes Gerät ' + e.e);
  const by = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
  assert.ok(canDo(by.aussenrot_band, ['band']) && canDo(by.band_rudern, new Set(['thera'])) && canDo(by.liegestuetz, []) && !canDo(by.box_jump, []) && !canDo(by.klimmzug, ['band']));
  // Zuhause ohne Zusatzgeräte: keine Stange, keine Box, keine Rolle
  for (const g of GOALS) for (const f of g.focus) {
    const p = generate({ goal: g.id, focus: f.id, lvl: 3, set: 'heim', extra: [], days: 4 }, EXERCISES);
    for (const d of p.days) for (const it of d.items) assert.equal(by[it.ex].e, 'none', [g.id, f.id, it.ex].join('/'));
  }
  // mit Faszienrolle beginnen Mobility- und Recovery-Tage mit der Rolle
  for (const [goal, focus] of [['beweglich', 'unten'], ['beweglich', 'ganz'], ['recovery', 'mobil']]) {
    const p = generate({ goal, focus, lvl: 1, set: 'heim', extra: ['rolle'], days: 3 }, EXERCISES);
    for (const d of p.days) assert.equal(by[d.items[0].ex].e, 'rolle', goal + '/' + focus);
  }
  // Box bringt Box-Sprünge in HIIT, verdrängt aber nicht die Grundübungen
  const f = generate({ goal: 'fett', focus: 'zirkel', lvl: 2, set: 'heim', extra: ['box'], days: 3 }, EXERCISES);
  assert.ok(f.days.some((d) => d.items.some((it) => it.ex === 'box_jump')));
  assert.ok(f.info.endsWith('Zuhause + Plyo-Box'));
});
