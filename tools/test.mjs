// node --test formwerk/tools/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES } from '../js/exercises.js';
import { GOALS, SKILLS, EQ_SETS, EQ_EXTRA, eqOf, eqLabel, canDo, MUS, MUSF, EQ, generate, musclesOf, overlap, inGroup, defItem, restFor, REST, SKILL_X, loadOf, LOAD } from '../js/plans.js';
const STUDIO = EQ_SETS.find((s) => s.id === 'studio').eq;
import { kcal, metric, trend, bmr, tdee, chalVal } from '../js/stats.js';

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

test('Abzeichen und Serie', async () => {
  const ST = await import('../js/stats.js'), W = 7 * 864e5, t0 = new Date(2026, 0, 5, 18).getTime();
  const log = [0, 1, 2].map((i) => ({ date: t0 + i * W, dur: 1800, rpe: 6, kcal: 200, items: [] }));
  const b = Object.fromEntries(ST.badges(log).map((x) => [x.id, x.got]));
  const bc = Object.fromEntries(ST.badges(log, { d: 1, w: 0 }).map((x) => [x.id, x.got])); assert.ok(bc.c1 && !bc.cw && !b.c1);
  assert.ok(b.n1 && b.w3 && !b.n5 && !b.w8 && !b.long);
  assert.equal(ST.streak(log, t0 + 2 * W + 864e5), 3);
});

test('Vergleichs-Karte für Trainingspartner', async () => {
  const ST = await import('../js/stats.js'), now = Date.UTC(2026, 5, 10);
  const by = { a: { id: 'a', p: 'push' }, c: { id: 'c', own: 1 } }, it = (ex, v) => ({ ex, sets: [{ v, w: 0, done: 1 }] });
  const log = [{ date: now - 40 * 864e5, dur: 600, kcal: 50, items: [it('a', 12)] }, { date: now - 864e5, dur: 1800, kcal: 200, items: [it('a', 8), it('c', 5)] }];
  const c = ST.card(log, now, by);
  assert.equal(c.w, 1); assert.equal(c.m, 30); assert.equal(c.k, 200); assert.equal(c.t, 2);
  assert.ok(c.b.a && !c.b.c); assert.equal(c.b.a[0], 12);
  const ch = (k) => ST.chalVal(log, { k, a: now - 7 * 864e5, e: now });
  assert.deepEqual([ch('w'), ch('m'), ch('k'), ch('s')], [1, 30, 200, 2]);
  assert.equal(ST.chalVal(log, { k: 'x', x: 'a', a: now - 7 * 864e5, e: now }), 8);
});

test('Ernährung: Bedarf, Tagesplan, Barcode', async () => {
  const F = await import('../js/food.js');
  const base = { sex: 'm', age: 30, cm: 180, act: 1.55 };
  const n = Object.fromEntries(Object.keys(F.NGOALS).map((g) => [g, F.needs({ ...base, goal: g }, 80)]));
  assert.ok(n.cut.kcal < n.hold.kcal && n.hold.kcal < n.lean.kcal && n.lean.kcal < n.bulk.kcal);
  assert.equal(n.hold.bmr, Math.round(10 * 80 + 6.25 * 180 - 5 * 30 + 5));
  assert.ok(F.needs({ ...base, sex: 'f', age: 50, cm: 150, act: 1.3, goal: 'cut' }, 45).kcal >= 1200);
  for (const g of Object.keys(F.NGOALS)) for (let seed = 0; seed < 7; seed++) {
    const pl = F.dayPlan(n[g], g, seed);
    assert.equal(pl.meals.length, 4);
    assert.ok(Math.abs(pl.tot.k - n[g].kcal) / n[g].kcal < 0.12, `${g}/${seed}: ${pl.tot.k} statt ${n[g].kcal}`);
    assert.ok(Math.abs(pl.tot.p - n[g].p) / n[g].p < 0.15, `${g}/${seed}: Eiweiß ${pl.tot.p} statt ${n[g].p}`);
    // Ausschlüsse: nichts Verbotenes im Plan, Kalorien passen trotzdem
    for (const ex of [['fleisch', 'fisch'], ['fleisch', 'fisch', 'milch', 'ei'], ['nuss'], ['milch']]) {
      const banned = new Set(ex.flatMap((k) => F.EXCL[k][1])), v = F.dayPlan(n[g], g, seed, { ex });
      assert.ok(!v.meals.some((m) => m.items.some((it) => banned.has(it.id))), `${g}/${seed}/${ex}: verbotenes Lebensmittel`);
      assert.ok(Math.abs(v.tot.k - n[g].kcal) / n[g].kcal < 0.12, `${g}/${seed}/${ex}: ${v.tot.k} statt ${n[g].kcal}`);
      assert.ok(v.tot.p >= n[g].p * 0.7, `${g}/${seed}/${ex}: Eiweiß ${v.tot.p} < ${n[g].p}`);
    }
    assert.notEqual(F.dayPlan(n[g], g, seed, { sw: [1] }).meals[0].n, pl.meals[0].n);
  }
  assert.ok(F.eanOk('4006381333931') && !F.eanOk('4006381333932') && F.eanOk('96385074'));
  const p = F.fromOFF({ product_name: 'Skyr', brands: 'Test', nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, carbohydrates_100g: 4, fat_100g: 0.2 } }, '123');
  assert.equal(p.k, 63); assert.equal(p.p, 11);
  assert.equal(F.sum([{ k: 100, p: 10, c: 5, f: 1, g: 200 }]).k, 200);
  // Einkaufsliste: Summe der Woche = Summe der Tagespläne, jedes Lebensmittel nur einmal
  const sl = F.shopList(n.lean, 'lean', 0, { ex: ['fisch'] }), flat = sl.flatMap((c) => c.items);
  assert.equal(new Set(flat.map((x) => x.id)).size, flat.length);
  let gsum = 0; for (let d = 0; d < 7; d++) gsum += F.dayPlan(n.lean, 'lean', d, { ex: ['fisch'] }).meals.flatMap((m) => m.items).reduce((a, x) => a + x.g, 0);
  assert.equal(flat.reduce((a, x) => a + x.g, 0), gsum); assert.ok(!flat.some((x) => F.EXCL.fisch[1].includes(x.id)));
  assert.equal(F.buyAmount({ g: 1240 }), '1,3 kg'); assert.equal(F.buyAmount({ g: 121 }), '130 g'); assert.equal(F.buyAmount({ g: 130, u: 60 }), '3 Stück');
  // Wochenrückblick
  const mon = '2026-12-07', at = (k, h = 12) => new Date(k + 'T' + String(h).padStart(2, '0') + ':00').getTime();
  const wr = F.weekReview({ food: { '2026-12-07': [{ k: 200, p: 20, c: 0, f: 0, g: 1000 }], '2026-12-09': [{ k: 300, p: 10, c: 0, f: 0, g: 1000 }], '2026-12-14': [{ k: 999, p: 1, c: 0, f: 0, g: 100 }] }, health: { '2026-12-08': { w: 2000, sl: 7 }, '2026-12-10': { w: 3000, sl: 0 } },
    weights: [{ d: at('2026-12-05'), kg: 80 }, { d: at('2026-12-12'), kg: 79.4 }], log: [{ date: at('2026-12-08'), kcal: 300 }, { date: at('2026-12-13', 23), kcal: 200 }, { date: at('2026-12-14'), kcal: 500 }], need: { kcal: 2500, p: 150 }, goal: 'cut' }, mon);
  assert.equal(wr.nEat, 2); assert.equal(wr.kAvg, 2500); assert.equal(wr.pAvg, 150); assert.equal(wr.wAvg, 2500); assert.equal(wr.slAvg, 7); assert.equal(wr.train, 2); assert.equal(wr.burn, 500); assert.equal(wr.dkg, -0.6); assert.equal(wr.verdict.ok, true);
  assert.equal(F.weekReview({ weights: [{ d: at('2026-12-05'), kg: 80 }, { d: at('2026-12-12'), kg: 80.2 }], need: { kcal: 2500 }, goal: 'cut' }, mon).verdict.ok, false);
  assert.equal(F.weekReview({ need: { kcal: 2500 }, goal: 'lean' }, mon).verdict.ok, null); assert.equal(F.weekReview({}, mon).verdict, null);
  // Anpassung des Kalorienziels
  const NOW = at('2026-12-13'), DD = 864e5, fd = {}; for (let i = 0; i < 14; i++) fd[F.dayKey(NOW - i * DD)] = [{ k: 200, p: 15, c: 0, f: 0, g: 1000 }];
  const wt = (a, b) => [{ d: NOW - 14 * DD, kg: a }, { d: NOW - DD, kg: b }];
  assert.equal(F.suggest({ weights: wt(80, 80.1), food: fd, goal: 'cut' }, NOW).delta, -150);
  assert.equal(F.suggest({ weights: wt(80, 79.2), food: fd, goal: 'cut' }, NOW), null);
  assert.equal(F.suggest({ weights: wt(80, 80), food: fd, goal: 'lean' }, NOW).delta, 150);
  assert.equal(F.suggest({ weights: wt(80, 82), food: fd, goal: 'lean' }, NOW).delta, -150);
  assert.equal(F.suggest({ weights: wt(80, 80.1), food: fd, goal: 'cut', adjT: NOW - 3 * DD }, NOW), null);
  assert.equal(F.suggest({ weights: wt(80, 80.1), food: {}, goal: 'cut' }, NOW), null);
  assert.equal(F.suggest({ weights: [{ d: NOW - DD, kg: 80 }], food: fd, goal: 'cut' }, NOW), null);
  assert.equal(F.needs({ ...base, goal: 'hold', adj: -150 }, 80).kcal, n.hold.kcal - 150);
  // Ernährungs-Abzeichen
  const nb = (d) => Object.fromEntries(F.nbadges(d).map((b) => [b.id, b.got]));
  assert.ok(!Object.values(nb({})).some(Boolean)); assert.equal(F.nbadges({}).length, 10);
  const got = nb({ food: fd, health: Object.fromEntries(Object.keys(fd).map((k) => [k, { w: 3000, sl: 7.5 }])), need: { kcal: 2000, p: 150 }, wgoal: 2750, scans: 10, recipes: 1 });
  assert.ok(got.e1 && got.e7 && !got.e30 && got.p5 && !got.p25 && got.kz7 && got.wa7 && got.sl7 && got.sc10 && got.rz1);
  const rz = F.recipe('Chili', [{ k: 250, p: 26, c: 0, f: 16, g: 400 }, { k: 130, p: 2.7, c: 28, f: 0.3, g: 600 }], 4);
  assert.equal(rz.u, 250); assert.equal(rz.k, 178); assert.ok(Math.abs(rz.k * rz.u / 100 * 4 - (1000 + 780)) < 10); assert.equal(F.recipe('x', [], 2), null);
});

test('Einsteiger-Hilfe: Varianten, Einstufung, Technik', async () => {
  const C = await import('../js/coach.js');
  for (const L of C.LADDERS) for (const id of L) assert.ok(by[id], 'unbekannt: ' + id);
  const none = new Set(['none']), bar = new Set(['none', 'bar', 'dip', 'ring']);
  assert.equal(C.variant('liegestuetz', -1, none, by), 'knie_liegestuetz');
  assert.equal(C.variant('liegestuetz', 1, none, by), 'decline_liegestuetz');
  assert.equal(C.variant('erhoehte_liegestuetz', -1, none, by), null);
  assert.equal(C.variant('tisch_rudern', 1, none, by), null);
  assert.equal(C.variant('tisch_rudern', 1, bar, by), 'australian');
  assert.equal(C.variant('klimmzug', -1, bar, by), 'chinup');
  assert.equal(C.variant('bankdruecken', -1, bar, by), null);
  assert.equal(C.rate({ pu: 0, sq: 1, kz: 0, pl: 1 }), 1);
  assert.equal(C.rate({ pu: 2, sq: 2, kz: 1, pl: 2 }), 2);
  assert.equal(C.rate({ pu: 3, sq: 3, kz: 1, pl: 3 }), 2);
  assert.equal(C.rate({ pu: 3, sq: 3, kz: 2, pl: 2 }), 3);
  const p = generate({ goal: 'calis', focus: 'auto', lvl: 1, days: 3, eq: ['bar'], done: {} }, EXERCISES);
  C.adapt(p, { pu: 0, sq: 0, kz: 0, pl: 0 }, by);
  const ids = p.days.flatMap((d) => d.items.map((i) => i.ex));
  assert.ok(!ids.includes('liegestuetz') && !ids.includes('klimmzug') && !ids.includes('chinup'));
  for (const d of p.days) assert.equal(new Set(d.items.map((i) => i.ex)).size, d.items.length);
  for (const e of EXERCISES) { assert.ok(C.hasTips(e), 'kein Muster: ' + e.p); const t = C.tips(e); assert.ok(t.ok.length >= 2 && t.err.length >= 2 && t.br); }
  assert.ok(C.tips(by.bankdruecken).w && !C.tips(by.liegestuetz).w);
});

test('Handmaße passen zur Art des Lebensmittels', async () => {
  const F = await import('../js/food.js'), g = (id) => F.handMeasures(F.FBY[id]).map((x) => x[1] + ' ' + x[2]).join(', ');
  for (const f of F.FOODS) { const h = F.handMeasures(f); assert.ok(h.length === 3 && h.every((x) => x[2] > 0), f.id); }
  const all = Object.fromEntries(F.FOODS.map((f) => [f.id, g(f.id)]));
  const has = (re, word) => { const ids = F.FOODS.filter((f) => re.test(f.n)); assert.ok(ids.length, 'kein Treffer ' + re); for (const f of ids) assert.ok(all[f.id].includes(word), f.n + ' → ' + all[f.id]); };
  has(/Hähnchenbrust|Lachs|Tofu/, 'Handfläche'); has(/^Reis \(|Nudeln \(gekocht|Kartoffel/, 'Faust'); has(/Olivenöl|Butter$/, 'Esslöffel'); has(/Mandeln|Walnüsse/, 'Handvoll'); has(/Haferflocken/, 'Handvoll'); has(/Brokkoli|Apfel/, 'Faust');
  assert.equal(F.handMeasures({ rz: 1, k: 100, p: 5, c: 5, f: 5 }).length, 0);
});

test('Blutwerte: Einordnung, Erkennen aus Text, Hinweise', async () => {
  const H = await import('../js/health.js'), F = await import('../js/food.js');
  assert.equal(H.status('ferr', 20, 'm'), -1); assert.equal(H.status('ferr', 20, 'f'), 0); assert.equal(H.status('ldl', 160), 1); assert.equal(H.status('hdl', 80), 0); assert.equal(H.status('vitd', ''), null);
  const txt = `Laborbefund vom 02.12.2026   Patient: Test
Untersuchung Ergebnis Einheit Referenzbereich
Hämoglobin 14,8 g/dl 13,5 - 17,5
MCH (HbE) 29 pg 27 - 34
Ferritin 22 ng/ml 30 - 400
25-OH-Vitamin D3 41 nmol/l 50 - 175
Vitamin B12 310 pmol/l 145 - 569
Magnesium 0,71 mmol/l 0,75 - 1,05
Glukose nüchtern 5,1 mmol/l 3,9 - 5,5
HbA1c 5,2 % < 5,7
Cholesterin gesamt 212 mg/dl < 200
LDL-Cholesterin 141 mg/dl < 130
HDL-Cholesterin 52 mg/dl > 40
Triglyceride 96 mg/dl < 150
TSH basal 1,84 mU/l 0,4 - 4,0
CRP < 0,5 mg/l < 5
CK 412 U/l < 190
Kreatinin 0,9 mg/dl 0,7 - 1,2`;
  const v = H.parseLab(txt);
  assert.deepEqual(v, { hb: 14.8, ferr: 22, vitd: 16.4, b12: 420, mg: 0.71, glu: 91.8, hba1c: 5.2, chol: 212, ldl: 141, hdl: 52, tg: 96, tsh: 1.84, crp: 0.5, ck: 412 });
  const a = H.advice(v, 'm'), keys = a.map((x) => x.key);
  assert.deepEqual(keys.sort(), ['chol', 'ck', 'ferr', 'ldl', 'mg', 'vitd']);
  for (const x of a) { assert.ok(x.t && x.train); for (const id of x.foods) assert.ok(F.FBY[id], 'unbekannt: ' + id); }
  assert.deepEqual(H.parseLab('Vitamin B12 12 Uhr\nHb 9,1 mmol/l\nZink 11,5 µmol/l'), { hb: 14.7, zn: 75.2 });
  assert.equal(H.advice({}, 'm').length, 0); assert.ok(H.boostIds(v, 'm').includes('linsen'));
  assert.equal(H.bmi(80, 180).v, 24.7);
  // Tagesplan bevorzugt Lebensmittel für auffällige Werte, trifft die Ziele trotzdem
  const need = F.needs({ goal: 'hold', sex: 'm', age: 30, cm: 180, act: 1.45 }, 80), boost = H.boostIds({ ferr: 10 }, 'm');
  let hit = 0, base = 0; const cnt = (pl) => pl.meals.flatMap((m) => m.items).filter((it) => boost.includes(it.id)).length;
  for (let s = 0; s < 7; s++) { const p = F.dayPlan(need, 'hold', s, { boost }); hit += cnt(p); base += cnt(F.dayPlan(need, 'hold', s)); assert.ok(Math.abs(p.tot.k / need.kcal - 1) < 0.08, 'kcal ' + s); }
  assert.ok(hit > base, `${hit} > ${base}`);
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

test('Pausen nach Belastung: schwer 180 s, normal 90 s, leicht 45 s; Ausdauer/Mobility/Physio eigene Werte', () => {
  const ex = (p, l = 1, t = 0, e = 'none') => ({ id: 'x', p, l, t, c: 'c', e });
  const sq = ex('knee', 1);
  assert.deepEqual([LOAD[1][1], LOAD[2][1], LOAD[3][1]], [45, 90, 180]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(sq, l, 'acc', 'muskel')), [90, 90, 90]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(sq, l, 'main', 'kraft')), [180, 180, 180], 'Kraft-Hauptübung = schwer');
  assert.equal(restFor(ex('knee', 3), 1), 180, 'Profi-Übung immer schwer');
  assert.equal(restFor(ex('knee', 2), 1), 180, 'über der eigenen Stufe = schwer');
  assert.equal(restFor(ex('knee', 2, 0, 'lh'), 3), 180, 'Langhantel-Grundübung');
  assert.equal(restFor(ex('biceps', 1, 0, 'kh'), 2, 'iso'), 45);
  assert.equal(restFor(ex('biceps', 2, 0, 'kh'), 2, 'iso'), 90, 'schwerere Isolation = normal');
  assert.equal(restFor(ex('triceps', 2, 0, 'none'), 2), 90, 'enge Liegestütze sind keine Isolation');
  assert.deepEqual([1, 2, 3].map((l) => restFor(sq, l, 'acc', 'fett')), [45, 30, 30]);
  assert.equal(restFor(ex('knee', 3), 2, 'acc', 'fett'), 180, 'schwer bleibt auch im Zirkel 3 Minuten');
  assert.deepEqual([1, 2, 3].map((l) => restFor(ex('hiit', 1, 1), l)), [60, 30, 15]);
  assert.deepEqual([1, 2, 3].map((l) => restFor(ex('plyo'), l)), [60, 90, 120]);
  assert.equal(restFor(ex('plyo', 3), 2), 180);
  assert.deepEqual([1, 2, 3].map((l) => restFor(ex('physio', 1, 1), l)), [30, 30, 45]);
  assert.equal(restFor(ex('mob', 1, 1), 3), 10);
  assert.equal(restFor(ex('cardio', 1, 1), 2), 0);
  assert.equal(defItem(sq, 3, 'main', 'kraft').rest, 180);
  for (const g of GOALS) for (const f of g.focus) for (const lvl of [1, 2, 3]) {
    const p = generate({ goal: g.id, focus: f.id, lvl, eq: STUDIO, days: 3 }, EXERCISES);
    for (const d of p.days) for (const it of d.items) { assert.ok(it.rest >= 0 && it.rest <= 180, g.id + '/' + f.id + ' ' + it.ex + ' Pause ' + it.rest);
      const e = EXERCISES.find((x) => x.id === it.ex); if (e.l === 3 && !['hiit', 'animal', 'mob', 'physio', 'cardio'].includes(e.p)) assert.equal(it.rest, 180, it.ex); }
  }
  assert.ok(Object.values(REST).every((r) => r.length === 4));
});

test('Pause: nach Pistol Squats sind alle Beinübungen gesperrt, Oberkörper und Dehnen frei', () => {
  const by = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
  for (const id of ['beinbeuger', 'wadenheben', 'nordic', 'glute_bridge', 'ausfallschritt', 'kniebeuge_kg', 'adduktor', 'abduktor']) assert.ok(overlap(by.pistol, by[id]) > 0, id);
  for (const id of ['klimmzug', 'liegestuetz', 'kh_curl', 'quad_dehnen']) assert.equal(overlap(by.pistol, by[id]), 0, id);
  assert.ok(overlap(by.bankdruecken, by.seitheben) > 0, 'Drücken nach Drücken'); assert.equal(overlap(by.bankdruecken, by.klimmzug), 0, 'Drücken/Ziehen im Wechsel');
  for (const e of EXERCISES) assert.equal(overlap(e, e) > 0, e.p !== 'mob', e.id);
});

test('Technik-Check: zählt Wiederholungen und erkennt typische Fehler', async () => {
  const P = await import('../js/pose.js');
  const run = (kind, n, opt, per = 2.4) => { const T = new P.Tracker(kind); for (let i = 0; i < n * per * 30 + 20; i++) { const t = i / 30, ph = Math.min(n, t / per); T.push(P.fake(kind, ph >= n ? 0 : (1 - Math.cos(ph * 2 * Math.PI)) / 2, opt), t); } return T.summary(); };
  const bad = (s) => s.crit.filter((c) => !c.ok).map((c) => c.key).join();
  for (const k of ['squat', 'push']) { const s = run(k, 5, {}); assert.equal(s.reps, 5, k); assert.equal(s.score, 100, k + ': ' + bad(s)); assert.equal(s.tips.length, 0); }
  assert.equal(bad(run('squat', 5, { depth: 55 })), 'depth'); assert.equal(bad(run('squat', 4, { lean: 75 })), 'lean'); assert.equal(bad(run('squat', 6, {}, 0.8)), 'fast');
  assert.equal(bad(run('push', 5, { depth: 50 })), 'depth'); assert.equal(run('push', 5, { sag: 0.09 }).tips[0].key, 'sag'); assert.equal(run('push', 5, { sag: -0.1 }).tips[0].key, 'pike'); assert.equal(bad(run('push', 5, { top: 132 })), 'lock');
  // Toleranz: Füße nicht im Bild → zählt trotzdem; kurze Aussetzer werden überbrückt; kleines Wippen zählt nicht
  const cut = run('squat', 5, { cut: 1 }); assert.equal(cut.reps, 5); assert.equal(cut.rough, 1);
  // v2.6: Klimmzug, Ausfallschritt, Kreuzheben, Plank
  assert.equal(P.kindOf({ id: 'klimmzug' }), 'pull'); assert.equal(P.kindOf({ id: 'rdl' }), 'dead'); assert.equal(P.kindOf({ id: 'plank' }), 'plank'); assert.equal(P.kindOf({ id: 'ausfallschritt' }), 'lunge'); assert.equal(P.kindOf({ id: 'bizeps' }), '');
  { const s = run('pull', 5); assert.equal(s.reps, 5); assert.equal(s.score, 100); const h = run('pull', 5, { depth: 0.5 }); assert.equal(h.reps, 5); assert.equal(h.tips[0].key, 'high'); }
  { const s = run('lunge', 4); assert.equal(s.reps, 4); assert.equal(run('lunge', 4, { depth: 55 }).tips[0].key, 'depth'); }
  { const s = run('dead', 5); assert.equal(s.reps, 5); assert.equal(s.score, 100); assert.equal(run('dead', 5, { top: 150 }).tips[0].key, 'hipup'); assert.equal(run('dead', 5, { arm: 1 }).tips[0].key, 'arms');
    // vom Boden: beginnt unten, das erste Aufrichten zählt mit
    const T = new P.Tracker('dead'); for (let i = 0; i < 4 * 72 + 30; i++) { const t = i / 30, ph = Math.min(4, t / 2.4); T.push(P.fake('dead', ph >= 4 ? 1 : (1 + Math.cos(ph * 2 * Math.PI)) / 2), t); } assert.equal(T.summary().reps, 4); }
  // v2.7: Dips, Rudern, Schulterdrücken, Hip Thrust
  assert.equal(P.kindOf({ id: 'dips' }), 'dip'); assert.equal(P.kindOf({ id: 'lh_rudern' }), 'row'); assert.equal(P.kindOf({ id: 'kh_schulterdruecken' }), 'press'); assert.equal(P.kindOf({ id: 'hip_thrust' }), 'thrust');
  { assert.equal(run('dip', 5).reps, 5); assert.equal(run('dip', 5).score, 100); assert.equal(run('dip', 5, { depth: 45 }).tips[0].key, 'depth'); assert.equal(run('row', 4).reps, 4); assert.equal(run('row', 4, { depth: 50 }).tips[0].key, 'pullin'); }
  { const up = (kind, n, opt) => { const T = new P.Tracker(kind); for (let i = 0; i < n * 72 + 40; i++) { const t = i / 30, ph = Math.min(n, t / 2.4); T.push(P.fake(kind, ph >= n ? 0 : (1 - Math.cos(ph * 2 * Math.PI)) / 2, opt), t); } return T.summary(); };
    assert.equal(up('press', 5).reps, 5); assert.equal(up('press', 5).score, 100); assert.equal(up('press', 4, { low: 0.115 }).tips[0].key, 'low'); assert.equal(up('press', 4, { top: 0.1 }).reps, 0, 'Hanteln nur anheben zählt nicht');
    assert.equal(up('thrust', 5).reps, 5); assert.equal(up('thrust', 5, { top: 150 }).tips[0].key, 'thrust'); }
  { const hold = (opt, stand) => { const T = new P.Tracker('plank'); let st; for (let i = 0; i < 20 * 30; i++) st = T.push(P.fake('plank', 0, stand && i > 300 ? { stand: 1 } : opt), i / 30); return [T.summary(), st]; };
    const [s] = hold({}); assert.ok(s.secs && Math.abs(s.reps - 20) <= 1); assert.equal(s.score, 100);
    const [g] = hold({ sag: 0.07 }); assert.equal(g.tips[0].key, 'sag'); assert.ok(g.score < 20); assert.equal(hold({ sag: -0.09 })[0].tips[0].key, 'pike');
    const [u, st] = hold({}, 1); assert.ok(Math.abs(u.reps - 10) <= 1, 'Aufstehen hält die Uhr an'); assert.ok(st.hint); }
  { const T = new P.Tracker('squat'); let lost = 0; for (let i = 0; i < 5 * 2.4 * 30 + 20; i++) { const t = i / 30, ph = Math.min(5, t / 2.4), gap = i > 60 && i % 40 < 12; const st = T.push(gap ? null : P.fake('squat', ph >= 5 ? 0 : (1 - Math.cos(ph * 2 * Math.PI)) / 2), t); if (!st.ready) lost++; } assert.equal(lost, 0); assert.ok(T.summary().reps >= 4); }
  assert.equal(run('squat', 5, { depth: 25 }).reps, 0);
  // ohne sichtbaren Körper: nicht bereit, keine Wiederholung
  const T = new P.Tracker('squat'); assert.equal(T.push(null, 0).ready, false); assert.equal(T.push([...Array(33)].map(() => ({ x: 0.5, y: 0.5, visibility: 0.1 })), 0.1).ready, false); assert.equal(T.summary().reps, 0);
  assert.equal(P.kindOf(by.kniebeuge_kg), 'squat'); assert.equal(P.kindOf(by.liegestuetz), 'push'); assert.equal(P.kindOf(by.klimmzug), 'pull'); assert.equal(P.kindOf(by.bankdruecken), '');
  assert.ok(Math.abs(P.ang({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }) - 90) < 1e-6);
});

test('anspruchsvolle Skills bekommen Skill-Pausen', () => {
  const by = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
  for (const id of SKILL_X) assert.ok(by[id], 'Übung fehlt: ' + id);
  for (const id of SKILL_X) assert.equal(loadOf(by[id], 3), 3, id + ' ist schwer');
  assert.deepEqual([1, 2, 3].map((l) => restFor({ ...by.pistol, l: 1 }, l, 'acc', 'calis')), [180, 180, 180]);
  assert.equal(restFor(by.dragon_flag, 2, 'core', 'calis'), 180);
});

test('Nordic Squat (Reverse Nordic): kniend nach hinten lehnen, schwer, eigene Bewegung', async () => {
  const A = await import('../js/anim.js'), by = Object.fromEntries(EXERCISES.map((e) => [e.id, e])), e = by.nordic_squat;
  assert.ok(e && e.l === 3 && e.p === 'quad_iso' && e.m1.includes('quad'));
  assert.equal(A.moveKeyOf(e), 'revnordic');
  const m = A.moveByKey('revnordic'); assert.ok(m.ed && m.a.k[1] >= 88 && m.a.f[1] >= 88, 'Knie und Füße am Boden');
  assert.ok(m.b.h[0] < m.a.h[0] && m.b.s[0] < m.b.h[0], 'lehnt nach hinten');
  assert.equal(restFor(e, 2), 180); assert.ok(overlap(e, by.pistol) > 0);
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

// ---------- v2.11: Spielstände beider Apps (gleicher Schlüssel auf moriasnag.github.io) ----------
test('Speicher: Kastel-Sports-Stand wird übernommen, Formwerk-Stand bleibt unverändert', async () => {
  const { migrate } = await import('../js/store.js');
  const ks = { v: 1, profile: { kg: 82, cm: 184, age: 33, sex: 'f', act: 3, set: 'heim', skin: 4, look: 'sport', goal: 'calis' }, plans: [{ id: 1 }], log: [], wiz: { set: 'nix' } };
  migrate(ks);
  assert.deepEqual(ks.profile.extra, ['bar', 'kh', 'band']); assert.equal(ks.wiz.set, 'heim');
  assert.deepEqual([ks.nut.sex, ks.nut.age, ks.nut.cm, ks.nut.act], ['f', 33, 184, 1.75]); assert.equal(ks.profile.ftone, 'dunkel'); assert.equal(ks.profile.fstyle, 'sport'); assert.equal(ks.profile.fig, 'f');
  const before = JSON.stringify(ks.nut); ks.profile.cm = 150; migrate(ks); assert.equal(JSON.stringify(ks.nut), before, 'nur einmal umrechnen');
  const fw = { v: 1, profile: { kg: 70, fig: 'm', extra: [] }, plans: [], log: [{ d: 1 }], nut: { sex: 'm', age: 40, cm: 170, act: 1.6 } };
  const alt = JSON.stringify(fw); migrate(fw); assert.equal(JSON.stringify(fw), alt, 'Formwerk-Stand unverändert');
  const neu = { v: 1, profile: {}, plans: [], log: [] }; migrate(neu); assert.equal(neu.nut, undefined); assert.equal(neu.profile.fstyle, undefined);
});
test('Übungen: jede Übung hat Muskeln in tools/muskeln.txt (build.py bricht sonst ab)', async () => {
  const fs = await import('node:fs');
  const mu = new Set(fs.readFileSync(new URL('./muskeln.txt', import.meta.url), 'utf8').split('\n').filter(Boolean).map((l) => l.split('|')[0]));
  assert.deepEqual(EXERCISES.filter((e) => !mu.has(e.id)).map((e) => e.id), []);
});

// ---------- v2.14: Ballaststoffe und Mikronährstoffe fürs Dashboard ----------
test('Mikronährstoffe: Werte für jedes Lebensmittel, Tagessumme und Abdeckung', async () => {
  const { dayMicro, hasData, MICROS, FIBER } = await import('../js/micro.js');
  const { FOODS } = await import('../js/food.js');
  assert.deepEqual(FOODS.filter((f) => !hasData(f.id)).map((f) => f.id), [], 'jedes Lebensmittel braucht eine Zeile in micro.js');
  const r = dayMicro([{ id: 'hafer', g: 100 }, { id: 'brokkoli', g: 200 }, { id: 'ean123', g: 100 }], 'f');
  assert.equal(r.fb, 16); assert.equal(r.micros.find((m) => m.k === 'vc').v, 180); assert.equal(r.micros.find((m) => m.k === 'fe').ref, 15);
  assert.ok(Math.abs(r.known - 0.75) < 1e-9); assert.ok(r.score > 0 && r.score <= 1); assert.equal(MICROS.length, 5); assert.equal(FIBER, 30);
  assert.deepEqual(dayMicro([], 'm').score, 0);
});

// ---------- v2.16: Fortschritt aus der alten Kastel-Sports-App dazunehmen ----------
test('Übernahme: Kastel-Stand wird dazugemischt, nichts geht verloren, doppelt bleibt weg', async () => {
  const { mergeInto, migrate } = await import('../js/store.js');
  const day = 864e5, t0 = Date.UTC(2026, 10, 1);
  const ses = (i, name) => ({ id: 's' + (t0 + i * day).toString(36), date: t0 + i * day, plan: 'KS', name, dur: 1800, rpe: 7, kcal: 200, items: [{ ex: 'liegestuetz', sets: [{ v: 12, w: 0, done: 1 }, { v: 10, w: 0, done: 1 }] }, { ex: 'kniebeuge', sets: [{ v: 8, w: 40, done: 1 }] }] });
  const ks = { v: 1, profile: { kg: 82, cm: 184, age: 33, sex: 'f', act: 3, name: 'Moria', set: 'park', freq: 2, exp: 3, days: 3, goal: 'calis', lvl: 2 }, active: 'pk', plans: [{ id: 'pk', name: 'Kastel-Plan', next: 1, days: [{ name: 'A', items: [{ ex: 'liegestuetz', sets: 3, tgt: 10 }] }] }],
    log: [ses(0, 'A'), ses(2, 'B'), ses(4, 'A')], skills: { klimmzug: 1, dips: 1 }, checks: [{ date: t0, lvl: 2, score: 55 }], custom: [{ id: 'x_mein', n: 'Meine Übung' }], mods: {} };
  migrate(ks);
  const me = { v: 1, profile: { kg: 75, sound: 1, extra: [], name: '' }, plans: [{ id: 'p1', name: 'Neu', next: 0, days: [{ name: 'X', items: [] }] }], active: 'p1', log: [ses(4, 'A'), { id: 'eigen', date: t0 + 10 * day, name: 'Neu', items: [] }], skills: { dips: 1 }, checks: [], custom: [], mods: {}, weights: [] };
  const n = mergeInto(me, ks);
  assert.deepEqual(n, { log: 2, plans: 1, checks: 1, skills: 1, custom: 1 });
  assert.equal(me.log.length, 4); assert.deepEqual(me.log.map((s) => s.date), [...me.log.map((s) => s.date)].sort((a, b) => a - b));
  assert.equal(me.active, 'p1', 'eigener aktiver Plan bleibt'); assert.ok(me.plans.some((p) => p.id === 'pk'));
  assert.equal(me.log[0].items[1].sets[0].w, 40, 'Gewichte bleiben'); assert.equal(me.profile.name, 'Moria'); assert.equal(me.profile.kg, 82); assert.equal(me.profile.set, 'park');
  assert.equal(me.nut.cm, 184); assert.equal(me.onb, 1);
  assert.deepEqual(mergeInto(me, ks), { log: 0, plans: 0, checks: 0, skills: 0, custom: 0 }, 'zweimal übernehmen ändert nichts');
  // gleiche Plan-Id mit anderem Inhalt → als Kopie dazu
  const other = { ...ks, plans: [{ id: 'p1', name: 'Alt', next: 0, days: [{ name: 'Y', items: [{ ex: 'dips', sets: 3, tgt: 8 }] }] }], log: [], checks: [], skills: {}, custom: [] };
  mergeInto(me, other); assert.ok(me.plans.some((p) => p.id === 'p1k' && p.name === 'Alt (Kastel)'));
});

test('Aufnahme → Übung: aus einer vorgemachten Kniebeuge entstehen Start (stehend) und Ende (tief)', async () => {
  const { poseOf, derive } = await import('../js/capture.js'), { fake } = await import('../js/pose.js');
  const frames = [];
  for (let i = 0; i < 150; i++) { const t = i / 30, d = t < 0.7 ? 0 : (1 - Math.cos((t - 0.7) * 2 * Math.PI / 2.2)) / 2; frames.push({ t, J: poseOf(fake('squat', d), null, 0.75) }); }
  const r = derive(frames);
  assert.ok(r.ok && !r.hold, 'Bewegung erkannt');
  assert.ok(r.A.h[1] - r.B.h[1] > 0.4, 'Hüfte geht im Ende deutlich tiefer');
  assert.ok(Math.abs(r.A.f[0] - r.B.f[0]) < 0.05 && r.B.f[1] < 0.25, 'Füße bleiben am Boden stehen');
  assert.ok(r.reps >= 2 && Math.abs(r.dur - 2.2) < 0.4, 'Wiederholungen und Tempo');
  const still = derive(frames.slice(0, 20).map((f, i) => ({ t: i / 30, J: frames[0].J })));
  assert.ok(still.ok && still.hold, 'ohne Bewegung = Halteübung');
  assert.equal(derive([]).ok, false);
});

test('Gelenk-Tabelle: Schulter-Reichweite, Armkreis und Kreis-Bewegungen (loop)', async () => {
  const { JOINT_ROM, ROM, GIRDLE, reachOver, armCircle, clampRom } = await import('../js/rom.js'), { moveByKey, phase, joints } = await import('../js/anim.js');
  for (const j of ['schulter', 'ellbogen', 'hand', 'huefte', 'knie', 'fuss', 'ws']) assert.ok(JOINT_ROM[j], j);
  assert.ok(reachOver(1, 0, 0) <= 0 && reachOver(0, 1, 0) <= 0 && reachOver(0, 0, 1) <= 0 && reachOver(0, -1, 0) <= 0, 'vorn, oben, außen, unten sind frei');
  assert.ok(reachOver(-1, 0, 0) > GIRDLE, 'gerade nach hinten geht nicht');
  assert.ok(reachOver(0.3, 0, -0.95) > GIRDLE, 'weit über die Körpermitte geht nicht');
  assert.equal(clampRom('ws', 'flex', 'ext', 120), 85); assert.equal(clampRom('ws', 'flex', 'ext', -60), -30);
  assert.equal(ROM.flex, JOINT_ROM.ellbogen.flex + 5);
  const C = armCircle(12); assert.equal(C.length, 12);
  for (const [f, u, o] of C) { assert.ok(Math.abs(Math.hypot(f, u, o) - 1) < 1e-9, 'auf der Kugel'); assert.ok(reachOver(f, u, o) <= 0, 'innerhalb der Schulter-Reichweite'); }
  for (const k of ['armcirc', 'wrist', 'wallball']) { const m = moveByKey(k); assert.ok(m.loop && m.k.length >= 7, k + ': Kreis mit mindestens 8 Haltungen'); assert.deepEqual(joints(m, 0).raw.ha, joints(m, 0.99999).raw.ha.map((x, i) => +x.toFixed(1) === +joints(m, 0).raw.ha[i].toFixed(1) ? joints(m, 0).raw.ha[i] : x), k + ': endet am Anfang');
    const d = m.dur; assert.ok(phase(m, d * 0.25) < phase(m, d * 0.5) && phase(m, d * 0.5) < phase(m, d * 0.75), k + ': läuft ohne Umkehr'); }
});

test('Aufnahme: stehende Armübung bleibt stehend, Start und Ende von selbst, Hinein- und Hinausgehen zählt nicht', async () => {
  const { poseOf, derive, recorder, fullBody } = await import('../js/capture.js'), { fake } = await import('../js/pose.js');
  // (a) von vorn gefilmt, Arme seitlich heben; die geschätzte Tiefe rauscht stark (Schultern scheinbar weit vor der Hüfte)
  const front = (up, noise = -0.9) => { const lm = [...Array(33)].map(() => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 })), set = (i, x, y, z = 0) => { lm[i] = { x, y, z, visibility: 0.95 }; };
    const a = up * Math.PI / 2; for (const [sg, o] of [[-1, 0], [1, 1]]) { const sx = 0.5 + sg * 0.1; set(11 + o, sx, 0.3, noise); set(23 + o, 0.5 + sg * 0.06, 0.55); set(25 + o, 0.5 + sg * 0.06, 0.72); set(27 + o, 0.5 + sg * 0.06, 0.9); set(29 + o, 0.5 + sg * 0.06, 0.92); set(31 + o, 0.5 + sg * 0.07, 0.93, -0.1);
      set(13 + o, sx + sg * 0.11 * Math.sin(a), 0.3 + 0.11 * Math.cos(a), noise); set(15 + o, sx + sg * 0.22 * Math.sin(a), 0.3 + 0.22 * Math.cos(a), noise); } set(0, 0.5, 0.2, noise); return lm; };
  const J0 = poseOf(front(0)); assert.ok(J0 && J0.stand, 'als stehend erkannt');
  assert.ok(J0.s[1] - J0.h[1] > 0.9 && Math.abs(J0.s[0] - J0.h[0]) < 0.2, 'Rumpf steht senkrecht, nicht nach vorn gekippt');
  const fr = []; for (let i = 0; i < 150; i++) { const t = i / 30; fr.push({ t, J: poseOf(front(t < 0.6 ? 0 : (1 - Math.cos((t - 0.6) * 2 * Math.PI / 2)) / 2)) }); }
  const r = derive(fr); assert.ok(r.ok && !r.hold, 'Bewegung erkannt');
  for (const P of [r.A, r.B]) { assert.ok(P.s[1] - P.h[1] > 0.9 && Math.abs(P.s[0] - P.h[0]) < 0.2, 'Start und Ende stehen'); assert.ok(P.f[1] < 0.3 && P.h[1] > 1.2, 'Füße am Boden, Hüfte oben'); }
  assert.ok(r.B.ha[1] - r.A.ha[1] > 0.5, 'Hände gehen nach oben');
  // fehlende Füße: stehend annehmen
  const cut = front(0); for (const i of [27, 28, 29, 30, 31, 32]) cut[i].visibility = 0.1; const Jc = poseOf(cut); assert.ok(Jc && Jc.stand && Jc.h[1] > 1.2, 'ohne Füße: steht');
  // (b) Start von selbst, Ende nach 3 Wiederholungen
  const run = (o, feed, T = 30) => { const R = recorder(o), ev = []; for (let i = 0; i < T * 30 && R.st !== 'done'; i++) { const t = i / 30, lm = feed(t, R), e = R.push(t, lm, lm ? poseOf(lm) : null); if (e) ev.push([e, +t.toFixed(2)]); } return { R, ev }; };
  let t0 = null; const squat = (t, R) => { if (R.st !== 'rec') { t0 = null; return fake('squat', 0); } if (t0 == null) t0 = t; const s = t - t0 - 0.7; return fake('squat', s < 0 ? 0 : (1 - Math.cos(s * 2 * Math.PI / 2.4)) / 2); };
  assert.ok(fullBody(fake('squat', 0)));
  const b = run({ reps: 3, lead: 1 }, squat);
  assert.deepEqual(b.ev.map((e) => e[0]), ['seen', 'go', 'done']); assert.equal(b.R.why, 'reps'); assert.equal(b.R.reps, 3);
  assert.ok(b.ev[0][1] >= 0.8 && b.ev[1][1] - b.ev[0][1] >= 3.9, 'erst sicher erkannt, dann Ansage und Countdown');
  const rb = derive(b.R.frames); assert.ok(rb.ok && rb.reps === 3 && rb.B.h[1] < rb.A.h[1] - 0.4, 'drei Wiederholungen, Hüfte geht tiefer');
  // Halten: endet nach der eingestellten Zeit; Stillstand nach einer Wiederholung beendet auch
  const h = run({ hold: 5, lead: 0 }, () => fake('squat', 0)); assert.equal(h.R.why, 'hold'); assert.ok(derive(h.R.frames).hold);
  t0 = null; const one = run({ reps: 3, lead: 0 }, (t, R) => { if (R.st !== 'rec') { t0 = null; return fake('squat', 0); } if (t0 == null) t0 = t; const s = t - t0 - 0.7; return fake('squat', s < 0 || s > 2.4 ? 0 : (1 - Math.cos(s * 2 * Math.PI / 2.4)) / 2); });
  assert.equal(one.R.why, 'still'); assert.equal(one.R.reps, 1);
  // (c) Hineingehen (Füße noch nicht im Bild) startet nichts; Hinausgehen nach zwei Wiederholungen beendet und zählt nicht mit
  t0 = null; const walk = (t, R) => { if (t < 2) { const lm = fake('squat', 0); for (const p of lm) if (p.visibility > 0.5) p.x += 0.6 - t * 0.3; return lm; }
    if (R.st !== 'rec') { t0 = null; return fake('squat', 0); } if (t0 == null) t0 = t; const s = t - t0 - 0.7; if (s < 4.8) return fake('squat', s < 0 ? 0 : (1 - Math.cos(s * 2 * Math.PI / 2.4)) / 2);
    const lm = fake('squat', 0); for (const p of lm) if (p.visibility > 0.5) p.x += (s - 4.8) * 0.5; return lm; };
  const c = run({ reps: 5, lead: 0 }, walk);
  assert.ok(c.ev[0][0] === 'seen' && c.ev[0][1] >= 1.5, 'startet erst, wenn der ganze Körper eine Weile im Bild ist'); assert.equal(c.R.why, 'weg'); assert.equal(c.R.reps, 2);
  const rc = derive(c.R.frames); assert.ok(rc.ok && rc.reps === 2, 'nur die zwei Wiederholungen');
  const last = c.R.frames[c.R.frames.length - 1].J; assert.ok(Math.abs(last.h[1] - rc.A.h[1]) < 0.15, 'Ausschnitt endet in der Starthaltung');
});

test('Geräte-Verzeichnis: eine Quelle für Baukasten, 3D-Formen und Ausstattung', async () => {
  const { GEARS, GROUPS, RES, gearGroups, gearOf, gearOfProp, gearsOf, eqOf } = await import('../js/gear.js'), { EQ } = await import('../js/plans.js'), fs = await import('node:fs');
  const body = fs.readFileSync(new URL('../js/body.js', import.meta.url), 'utf8'), props = new Set([...body.matchAll(/p\[0\] === '([a-z0-9]+)'/g)].map((x) => x[1])); props.add('floor');
  assert.ok(props.size >= 20, '3D-Formen gefunden');
  for (const pr of props) assert.ok(gearOfProp(pr), `3D-Form ${pr} hat ein Gerät im Verzeichnis`);
  for (const e of Object.keys(EQ)) assert.ok(GEARS.some((g) => g.eq === e), `Ausstattung ${e} hat ein Gerät im Verzeichnis`);
  const ids = new Set();
  for (const g of GEARS) { assert.ok(!ids.has(g.id), g.id + ' doppelt'); ids.add(g.id); assert.ok(g.n && GROUPS[g.g] && EQ[g.eq] && props.has(g.prop) && RES[g.res] && g.con.length, g.id + ' vollständig'); for (const f of g.forms || []) assert.ok(props.has(f), g.id + ': Form ' + f); }
  // bisherige Geräte-Kennungen des Baukastens bleiben gültig und sind die erste Wahl für ihre 3D-Form
  for (const id of ['floor', 'wall', 'box', 'bar', 'bars', 'ring', 'db', 'bb', 'kb', 'bandx', 'bandh', 'band', 'loop', 'cable']) assert.equal(gearOfProp(id).id, id);
  const balls = gearGroups().find((x) => x[0] === 'Bälle & Rollen')[1]; assert.ok(balls.some((x) => x[0] === 'ball' && x[1] === 'Gymnastikball'));
  assert.ok(gearOf('ball').pos.length >= 3 && gearOf('bandx').pos.length === 5, 'Positionen');
  // ältere Übungen ohne m.gr: Geräte werden aus den 3D-Formen abgeleitet
  assert.deepEqual(gearsOf({ p: [['floor'], ['bandv', 100, 8], ['db']] }), ['floor', 'bandx', 'db']);
  assert.deepEqual(gearsOf({ gr: ['mat', 'plyo'], p: [['floor'], ['box', 40, 66, 22]] }), ['mat', 'plyo']);
  assert.deepEqual(eqOf({ gr: ['mat', 'ball'], p: [['floor'], ['ball', 0.3]] }), ['ball']);
});

test('Ablauf: Zwischenhaltungen mit eigener Dauer (kd) und Kreis (loop)', async () => {
  const { joints, keyTimes, phase, validAnim } = await import('../js/anim.js');
  const P = (x) => ({ h: [50, 56], s: [50, 30], ha: [x, 40], f: [50, 90] });
  const m = { ed: 1, a: P(50), k: [P(60), P(70)], b: P(80), p: [['floor']] };
  assert.ok(validAnim(m)); assert.deepEqual(keyTimes(m), [0, 1 / 3, 2 / 3, 1]);
  assert.ok(Math.abs(joints(m, 1 / 3).raw.ha[0] - 60) < 0.01 && Math.abs(joints(m, 2 / 3).raw.ha[0] - 70) < 0.01, 'gleich lange Abschnitte');
  const d = { ...m, kd: [1, 2, 1] }; assert.deepEqual(keyTimes(d), [0, 0.25, 0.75, 1]);
  assert.ok(Math.abs(joints(d, 0.25).raw.ha[0] - 60) < 0.01 && Math.abs(joints(d, 0.75).raw.ha[0] - 70) < 0.01, 'Abschnitt 2 dauert doppelt so lang');
  assert.ok(joints(d, 0.5).raw.ha[0] > 62 && joints(d, 0.5).raw.ha[0] < 68, 'in der Mitte zwischen Schritt 1 und 2');
  assert.ok(Math.abs(joints({ ...m, kd: [1, 2] }, 1 / 3).raw.ha[0] - 60) < 0.01, 'unpassende kd wird ignoriert');
  const l = { ...m, b: P(50), loop: 1, dur: 3 }; assert.ok(phase(l, 0.75) < phase(l, 1.5) && phase(l, 1.5) < phase(l, 2.9), 'Kreis läuft ohne Umkehr'); assert.equal(joints(l, 0).raw.ha[0], 50);
  assert.deepEqual(keyTimes({ a: P(50), b: P(60) }), [0, 0.5, 1]);
});

test('Text → Übung: parseSpec erkennt Art, Bewegung, Gerät, Lage, Kontakt, Seite, Starthaltung – und sagt, was es nicht versteht', async () => {
  const { parseSpec, START_MOVE } = await import('../js/spec.js'), { moveByKey } = await import('../js/anim.js'), { gearOf } = await import('../js/gear.js');
  // [Text, { erwartet }] – moves: Vorlagen in Reihenfolge, gear: 'id' oder 'id:lage', miss: Wort, das als nicht erkannt gemeldet werden muss
  const T = [
    ['Kniebeuge mit Kurzhanteln', { kind: 'hin', moves: ['squat'], gear: ['db'] }],
    ['Band auf Brusthöhe befestigt, im Stehen mit dem rechten Arm rudern', { kind: 'hin', moves: ['bandrow'], gear: ['bandx:brust'], start: 'stand', side: 'r' }],
    ['Auf dem Rücken liegen, Becken heben und 30 Sekunden halten', { kind: 'halten', moves: ['bridge_g'], start: 'rueckenlage', gear: [] }],
    ['Kniebeuge, dann Liegestütz, dann Strecksprung', { kind: 'ablauf', moves: ['squat', 'pushup'], miss: 'strecksprung' }],
    ['Kniebeuge und dann Liegestütz danach Plank', { kind: 'ablauf', moves: ['squat', 'pushup', 'plank'] }],
    ['Gymnastikball an der Wand, mit den Händen dagegen drücken', { moves: ['wallpush'], gear: ['ball:wall', 'wall'], con: 'Hände' }],
    ['Kettlebell um den Kopf kreisen', { moves: ['halo'], gear: ['kb'] }],
    ['Kettlebell jonglieren', { gear: ['kb'], miss: 'jonglieren' }],
    ['Plank halten', { kind: 'halten', moves: ['plank'] }],
    ['Einbeinige Kniebeuge auf der Box', { moves: ['squat'], gear: ['plyo'], side: 'ein', con: 'Füße' }],
    ['Miniband um die Knöchel, seitlich gehen', { kind: 'hin', gear: ['loop'], con: 'Knöchel' }],
    ['Klimmzug an der Stange', { moves: ['pullup'], gear: ['bar'] }],
    ['Kabelzug von oben, Trizepsdrücken', { moves: ['pushdown'], gear: ['cable:kopf'] }],
    ['Im Vierfüßler abwechselnd Arm und Bein strecken', { moves: ['birddog'], start: 'knie', side: 'wechsel' }],
    ['Sitzend auf dem Gymnastikball Schulterdrücken mit Kurzhanteln', { moves: ['ohpdb'], start: 'sitz', gear: ['ball:hip', 'db'] }],
    ['Band unter dem Fuß, Bizeps-Curl', { gear: ['band'], con: 'Füße' }],
    ['Faszienrolle unter der Wade rollen', { gear: ['roll'] }],
    ['Band von unten befestigt, mit links nach oben ziehen', { gear: ['bandx:boden'], side: 'l' }],
    ['Schmetterling flattern mit Zauberstab', { miss: 'zauberstab' }],
    ['Zauberstab verzaubern', { moves: [], miss: 'zauberstab' }],
    ['', { kind: 'hin', moves: [], gear: [] }],
  ];
  assert.ok(T.length >= 15);
  for (const [text, want] of T) {
    const r = parseSpec(text), g = r.gear.map((o) => o.id + (o.pos ? ':' + o.pos : ''));
    if (want.kind) assert.equal(r.kind, want.kind, text);
    if (want.moves) assert.deepEqual(r.moves, want.moves, text);
    if (want.gear) assert.deepEqual(g.sort(), want.gear.slice().sort(), text);
    if ('start' in want) assert.equal(r.start, want.start, text);
    if ('side' in want) assert.equal(r.side, want.side, text);
    if (want.con) assert.equal(r.gear[0].con, want.con, text);
    if (want.miss) assert.ok(r.miss.includes(want.miss), text + ' → nicht erkannt: ' + r.miss);
    for (const k of r.moves) assert.ok(moveByKey(k), k); for (const o of r.gear) assert.ok(gearOf(o.id).con.includes(o.con), text);
    assert.equal(r.found.length, 5);
  }
  for (const k of Object.values(START_MOVE)) assert.ok(moveByKey(k), 'Start-Vorlage ' + k);
});

test('Körper-Modell: Schwerpunkt, Stützfläche und Gleichgewicht (js/koerper.js)', async () => {
  const K = await import('../js/koerper.js');
  assert.ok(Math.abs(K.MASS.kopf[0] + K.MASS.rumpf[0] + 2 * (K.MASS.oberarm[0] + K.MASS.unterarm[0] + K.MASS.hand[0] + K.MASS.oberschenkel[0] + K.MASS.unterschenkel[0] + K.MASS.fuss[0]) - 1) < 1e-9, 'Massen ergeben zusammen den ganzen Körper');
  // Skelett aus Punkten [quer, hoch, längs]; Arme/Beine beidseitig gleich
  const mk = (o) => { const side = (L, x) => ({ root: [x, ...L[0]], j: [x, ...L[1]], e: [x, ...L[2]] }); return { head: [0, ...o.head], s: [0, ...o.s], h: [0, ...o.h], arms: [side(o.arm, 0.19), side(o.arm, -0.19)], legs: [side(o.leg, 0.1), side(o.leg, -0.1)] }; };
  const stand = mk({ head: [1.6, 0], s: [1.45, 0], h: [0.9, 0], arm: [[1.45, 0], [1.15, 0], [0.9, 0]], leg: [[0.9, 0], [0.5, 0], [0.08, 0]] });
  const c = K.com(stand); assert.ok(c[1] > 0.9 && c[1] < 1.1 && Math.abs(c[0]) < 1e-9, 'Schwerpunkt im Stand etwa auf Nabelhöhe: ' + c[1]);
  let b = K.balance(stand); assert.equal(b.state, 'ok'); assert.ok(b.margin > 0.03 && b.on.filter((x) => x === 'fuss').length === 2);
  // weit vorgelehnt mit gestreckten Beinen: Schwerpunkt vor den Zehen
  const lean = mk({ head: [1.2, 0.95], s: [1.15, 0.8], h: [0.85, 0.3], arm: [[1.15, 0.8], [1.2, 1.1], [1.25, 1.35]], leg: [[0.85, 0.3], [0.48, 0.15], [0.08, 0]] });
  b = K.balance(lean); assert.equal(b.state, 'faellt'); assert.ok(b.margin < 0);
  assert.equal(K.balance(lean, { pull: true }).state, 'kraft', 'mit Zug (Band, Kabel, Wand) hält es');
  // Liegestütz: Hände und Füße am Boden
  const plank = mk({ head: [0.5, 1.5], s: [0.45, 1.35], h: [0.3, 0.75], arm: [[0.45, 1.35], [0.25, 1.35], [0.05, 1.35]], leg: [[0.3, 0.75], [0.2, 0.4], [0.08, 0]] });
  b = K.balance(plank); assert.equal(b.state, 'ok'); assert.ok(b.on.includes('hand') && b.on.includes('fuss'));
  // Handstand: nur Hände
  const hs = mk({ head: [0.35, 0], s: [0.6, 0], h: [1.15, 0], arm: [[0.6, 0], [0.3, 0], [0.05, 0]], leg: [[1.15, 0], [1.55, 0], [1.95, 0]] });
  b = K.balance(hs); assert.equal(b.state, 'kraft'); assert.equal(b.why, 'nur auf den Händen');
  // in der Luft und im Hang
  const up = (sk, d) => JSON.parse(JSON.stringify(sk), (k, v) => (Array.isArray(v) && v.length === 3 && typeof v[0] === 'number' ? [v[0], v[1] + d, v[2]] : v));
  assert.equal(K.balance(up(stand, 0.5)).state, 'luft');
  const hang = mk({ head: [2.05, 0], s: [1.9, 0], h: [1.35, 0], arm: [[1.9, 0], [2.15, 0], [2.4, 0]], leg: [[1.35, 0], [0.95, 0], [0.5, 0]] });
  b = K.balance(hang, { grip: hang.arms.map((a) => ({ p: a.e })) }); assert.equal(b.state, 'hang');
  // auf der Bank sitzen
  const sit = mk({ head: [1.2, 0], s: [1.05, 0], h: [0.52, 0], arm: [[1.05, 0], [0.8, 0], [0.6, 0.1]], leg: [[0.52, 0], [0.5, 0.42], [0.08, 0.42]] });
  b = K.balance(sit, { tops: [{ y: 0.42, z0: -0.2, z1: 0.2 }] }); assert.equal(b.state, 'ok'); assert.ok(b.on.includes('po'));
  // Hülle und Abstand
  const H = K.hull([[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]]); assert.equal(H.length, 4); assert.ok(Math.abs(K.inside(H, [0.5, 0.5]) - 0.5) < 1e-9 && K.inside(H, [1.5, 0.5]) < 0);
  // Baukasten-Punkte → Skelett
  const P = { h: [50, 56], s: [50, 30] }, J = { e: { root: [50, 30, 7.8], j: [50, 42, 8], e: [52, 55, 8] }, k: { root: [50, 56, 4], j: [50, 73, 4], e: [50, 90, 4] } }, sk = K.skel(P, J, 0.0244);
  assert.ok(Math.abs(sk.legs[0].e[1]) < 1e-9 && sk.legs[1].e[0] === -sk.legs[0].e[0] && sk.s[1] > 1.4); assert.equal(K.balance(sk, K.envOf([['floor']], sk, 0.0244)).state, 'ok');
});

test('Bewegungsarten mit eigener Bahn: Sprung fliegt auf einer Parabel, Pendel und Wurf haben ihre Phasen', async () => {
  const A = await import('../js/anim.js');
  assert.ok(Math.abs(A.flyTime(0.3) - 0.4946) < 0.001, 'Flugzeit bei 30 cm'); assert.ok(Math.abs(A.swingTime(1) - 2.006) < 0.001, 'Pendel 1 m');
  const P = { a: { h: [50, 70], s: [56, 50], ha: [52, 70], f: [50, 90] }, b: { h: [50, 53], s: [50, 30], ha: [50, 12] }, p: [['floor']], ed: 1 };
  const m = { ...P, art: 'sprung', fly: 12 }; let top = 0, air = 0, n = 0;
  for (let t = 0; t < 3; t += 0.01) { const ph = A.phase(m, t), J = A.joints(m, ph); n++; assert.ok(ph >= 0 && ph < 2.0001); if (ph > 1) { air++; top = Math.max(top, 90 - J.raw.f[1]); assert.ok(Math.abs(J.h[1] - J.raw.f[1] + 37) < 0.01, 'im Flug bleibt die Haltung gestreckt'); } else assert.ok(Math.abs(J.raw.f[1] - 90) < 1e-9, 'am Boden stehen die Füße'); }
  assert.ok(Math.abs(top - 12) < 0.2, 'Scheitel = Sprunghöhe: ' + top); assert.ok(air / n > 0.2 && air / n < 0.5);
  assert.equal(A.joints(P, 1).h[1], 53); assert.equal(A.phase({ ...P, art: 'schwung', dur: 2 }, 1), 1); assert.equal(A.phase({ ...P, art: 'schwung', dur: 2 }, 0), 0);
  const w = { ...P, art: 'wurf', dur: 2 }; assert.ok(A.phase(w, 0.6) > 1 && A.phase(w, 1.9) < 0.2 && A.phase(w, 0.2) < 1);
});

test('Muskelmodell: Aktivierung aus Haltung und Last (js/muskel.js)', async () => {
  const MU = await import('../js/muskel.js');
  const arm = (x, sh, el, ha) => ({ root: [x, ...sh], j: [x, ...el], e: [x, ...ha] });
  const mk = (h, s, head, a, l) => ({ h: [0, ...h], s: [0, ...s], head: [0, ...head], arms: [1, -1].map((g) => arm(g * 0.19, ...a)), legs: [1, -1].map((g) => arm(g * 0.1, ...l)) });
  const A = (sk, o) => { const r = MU.analyse(sk, o), v = (k) => (r.keys[k] ? r.keys[k].a : 0); return { r, v, top: Object.entries(r.keys).sort((a, b) => b[1].a - a[1].a).map(([k]) => k) }; };
  assert.ok(MU.ANZAHL >= 60, 'rund 60 Muskeln je Seite: ' + MU.ANZAHL);
  const used = new Set([...MU.BEIN, ...MU.ARM, ...MU.RUMPF, ...MU.GURT].map((x) => x[1]));
  for (const k of used) assert.ok(MUSF[k], 'unbekannter Schlüssel ' + k);
  for (const k of Object.keys(MUSF)) assert.ok(used.has(k), 'kein Muskel für ' + k);
  assert.equal(MU.fl(1), 1); assert.equal(MU.fp(1), 0); assert.ok(MU.fl(1.4) < MU.fl(1.2) && MU.fp(1.4) > MU.fp(1.2) && MU.fp(1.2) > 0);
  const stand = mk([0.95, 0], [1.45, 0], [1.62, 0], [[1.45, 0], [1.15, 0], [0.9, 0.02]], [[0.93, 0], [0.5, 0.02], [0.08, 0]]);
  const st = A(stand); assert.equal(st.r.state, 'ok'); for (const [k, o] of Object.entries(st.r.keys)) assert.ok(o.a < 0.1, 'im Stand arbeitet kaum etwas: ' + k + ' ' + o.a);
  const sq = mk([0.5, -0.25], [0.95, 0.05], [1.1, 0.12], [[0.95, 0.05], [0.8, 0.3], [0.95, 0.5]], [[0.5, -0.25], [0.48, 0.2], [0.08, 0]]);
  const s0 = A(sq), s60 = A({ ...sq, arms: [1, -1].map((g) => arm(g * 0.3, [0.95, 0.05], [0.8, 0.1], [0.97, 0.02])) }, { kg: 60, rack: 1 });
  assert.ok(s0.v('quad') > 0.15 && s0.v('po') > 0.05 && s0.v('ruecken_u') > 0.1, 'Kniebeuge: Quadrizeps, Gesäß, Rückenstrecker');
  assert.ok(s0.v('hueftb') < 0.05 && s0.r.mom.knie0 > 40 && s0.r.mom.huefte0 > 20, 'Kniebeuge braucht Strecker, keine Beuger');
  assert.ok(s60.v('quad') > s0.v('quad') * 1.4 && s60.v('po') > s0.v('po') * 1.5, 'mit 60 kg auf den Schultern deutlich mehr');
  assert.ok(s60.v('bizeps') < 0.15, 'die Stange liegt auf den Schultern, nicht in den Armen');
  assert.ok(A(sq, { mass: 100 }).v('quad') > s0.v('quad'), 'schwerer Körper = mehr Arbeit');
  const hang = mk([1.3, 0], [1.8, 0], [1.97, 0.03], [[1.8, 0], [2.05, 0.02], [2.3, 0]], [[1.28, 0], [0.85, 0.02], [0.43, 0]]);
  const hg = A(hang, { env: { floor: false, grip: hang.arms.map((a) => ({ p: a.e })) } }); assert.equal(hg.top[0], 'unterarm', 'im Hang hält vor allem der Griff');
  assert.equal(A(hang, { env: { floor: false } }).r.state, 'luft');
  const pull = mk([1.5, 0], [2.0, -0.05], [2.17, 0], [[2.0, -0.05], [1.85, 0.0], [2.12, 0.05]], [[1.48, 0], [1.05, 0.05], [0.63, 0]]);
  pull.arms.forEach((a, i) => { a.j[0] = (i ? -1 : 1) * 0.42; a.e[0] = (i ? -1 : 1) * 0.35; });
  const pl = A(pull, { env: { floor: false, grip: pull.arms.map((a) => ({ p: a.e })) } }); assert.ok(pl.top.slice(0, 4).includes('lat') && pl.top.slice(0, 4).includes('bizeps'), 'Klimmzug: ' + pl.top.slice(0, 5));
  const curl = { ...stand, arms: [1, -1].map((g) => arm(g * 0.19, [1.45, 0], [1.15, 0], [1.15, 0.27])) }, cu = A(curl, { kg: 20 });
  assert.ok(cu.v('bizeps') > 0.15 && cu.v('bizeps') > cu.v('trizeps') * 3, 'Curl: Bizeps statt Trizeps'); assert.ok(cu.v('unterarm') > 0.05);
  const lat = { ...stand, arms: [1, -1].map((g) => ({ root: [g * 0.19, 1.45, 0], j: [g * 0.49, 1.45, 0], e: [g * 0.74, 1.45, 0] })) };
  assert.equal(A(lat, { kg: 10 }).top[0], 'schulter_s', 'Seitheben');
  assert.ok(A(lat, { kg: 40 }).v('schulter_s') > 1, '20 kg je Hand am gestreckten Arm sind zu viel → über 100 %');
  const eins = { ...lat, arms: [lat.arms[0], stand.arms[1]] }; assert.ok(A(eins, { kg: 0 }).v('schulter_s') > 0.1, 'einseitig zählt die arbeitende Seite');
  const V = MU.verlauf([{ sk: stand }, { sk: sq }]); assert.equal(V.frames.length, 2); assert.ok(V.peak.quad === s0.v('quad') && V.mean.quad < V.peak.quad);
  const tip = MU.vorschlag({ quad: 1, po: 0.5, schienbein: 0.9, bauch: 0.2, waden: 0.05 }); assert.deepEqual(tip.p, ['quad', 'po']); assert.deepEqual(tip.s, ['schienbein', 'bauch']);
  for (const r of [s0.r, s60.r, pl.r, cu.r]) assert.ok(r.rest < 5, 'die Muskeln decken die Momente: Rest ' + r.rest);
  const t0 = performance.now(); for (let i = 0; i < 100; i++) MU.analyse(sq, { kg: 40 }); assert.ok((performance.now() - t0) / 100 < 5, 'unter 5 ms je Haltung (hier am Rechner)');
});

test('Zählweise je Einheit: Zeit-Übung in Wiederholungen und umgekehrt (v2.36)', () => {
  const S = [{ v: 12, done: 1 }], hm = 'hampelmann';
  assert.equal(metric({ ex: hm, t: 0, sets: S }, by[hm]).unit, 'wdh');
  assert.equal(metric({ ex: hm, t: 1, sets: S }, by[hm]).unit, 's');
  assert.equal(metric({ ex: hm, sets: S }, by[hm]).unit, 's'); // alte Einträge ohne t
  const log = [{ date: 5, items: [{ ex: hm, t: 1, sets: [{ v: 30, done: 1 }] }, { ex: hm, t: 0, sets: S }] }], ch = { k: 'x', x: hm, a: 0, e: 10 };
  assert.equal(chalVal(log, ch, by), 30); // Sekunden und Wiederholungen nicht zusammenzählen
});
