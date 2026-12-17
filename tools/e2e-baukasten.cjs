// node tools/e2e-baukasten.cjs [Bildordner] – Baukasten: aus drei Vorlagen einen Burpee als Ablauf bauen (höchstens 12 Antipper).
// Server: python3 -m http.server 8057 im Projektordner.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2], b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const ok = (c, t) => { if (!c) { console.log('FEHLER:', t); process.exitCode = 1; } };
  const anim = () => p.evaluate(() => FW.U().neu.anim);
  await p.goto('http://localhost:8057/'); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('formwerk.save') || '{}'); s.onb = 1; localStorage.setItem('formwerk.save', JSON.stringify(s)); }); await p.reload(); await p.waitForTimeout(1200);
  await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1500);
  let taps = 0; const tap = async (sel) => { taps++; await p.click(sel); await p.waitForTimeout(450); };
  await tap('[data-ed=step][data-v="3"]'); // Schritt „Ablauf“
  await tap('[data-ed=kind][data-v=ablauf]'); // Art: Ablauf
  await tap('[data-ed=kloop]'); // Kreis: Ende = Start
  for (const [word, key] of [['Kniebeuge', 'squat:b'], ['Liegestütz', 'pushup:a'], ['Kniebeuge', 'squat:b']]) {
    await tap('[data-ed=kadd]'); await tap(`[data-ed=qw][data-v="${word}"]`);
    ok(await p.$(`[data-ed=kpick][data-v="${key}"]`), `Vorlage ${key} nicht in der Liste: ` + (await p.$$eval('[data-ed=kpick]', (L) => L.map((e) => e.dataset.v).join(' '))));
    await tap(`[data-ed=kpick][data-v="${key}"]`);
  }
  const a = await anim();
  ok(taps <= 12, `zu viele Antipper: ${taps}`); ok(a.k && a.k.length === 3 && a.loop === 1, 'Ablauf hat nicht drei Schritte im Kreis');
  ok(a.k[0].h[1] > a.a.h[1] + 8, 'Schritt 1 ist keine Hocke'); ok(Math.abs(a.k[1].s[1] - a.k[1].h[1]) < 14, 'Schritt 2 ist kein Stütz'); ok(JSON.stringify(a.a) === JSON.stringify(a.b), 'Ende ist nicht der Start');
  ok((await p.$$('.edtile')).length === 5, 'Kacheln fehlen');
  if (out) { await p.waitForTimeout(800); await p.screenshot({ path: out + '/b1-ablauf.png', fullPage: true }); }
  // Kachel bearbeiten: Dauer, Kopie, Verschieben, Löschen, Spiegeln, Rückgängig
  await p.click('[data-ed=pose][data-v=k1]'); await p.waitForTimeout(300); await p.click('[data-ed=kdur][data-v="1.8"]'); await p.waitForTimeout(300);
  let m = await anim(); ok(m.kd && m.kd[1] === 1.8, 'Dauer nicht gespeichert');
  await p.click('[data-ed=kdup]'); await p.waitForTimeout(300); m = await anim(); ok(m.k.length === 4, 'Kopie fehlt');
  await p.click('[data-ed=kmv][data-v="-1"]'); await p.waitForTimeout(300); await p.click('[data-ed=kdel]'); await p.waitForTimeout(300); m = await anim(); ok(m.k.length === 3, 'Löschen');
  await p.click('[data-ed=kmir]'); await p.waitForTimeout(300); await p.click('[data-ed=undo]'); await p.waitForTimeout(300);
  // unter „Haltung“ stehen dieselben Kacheln; ein Schritt lässt sich dort ziehen
  await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(900); ok((await p.$$('.edtile')).length === 5, 'Kacheln unter Haltung fehlen');
  await p.click('[data-ed=pose][data-v=k1]'); await p.waitForTimeout(900);
  if (out) { await p.$eval('.edtl', (e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(600); await p.screenshot({ path: out + '/b2-haltung.png' }); }
  // Übung anhängen (ohne Kreis): das Ende wird ein Schritt, bei starkem Lagewechsel kommt eine Hocke dazwischen
  await p.click('[data-ed=step][data-v="3"]'); await p.waitForTimeout(400); await p.click('[data-ed=kloop]'); await p.waitForTimeout(300); const n0 = (await anim()).k.length;
  await p.click('[data-ed=kapp]'); await p.waitForTimeout(300); await p.click('[data-ed=qw][data-v="Plank"]'); await p.waitForTimeout(400);
  const first = await p.$('[data-ed=kpick]'); ok(first, 'keine Übung zum Anhängen');
  if (first) { await first.click(); await p.waitForTimeout(500); m = await anim(); ok(m.k.length >= n0 + 2, 'Anhängen ohne Zwischenhaltung: ' + m.k.length + ' statt mindestens ' + (n0 + 2)); }
  // Vorlagen mit Zwischenhaltungen behalten sie (fromMove), alte Übungen ohne k laufen unverändert
  const kk = await p.evaluate(async () => { const { fromMove } = await import('./js/editor.js'), { moveByKey, validAnim } = await import('./js/anim.js'); const i = fromMove(moveByKey('inch')), q = fromMove(moveByKey('squat')); return [i.k ? i.k.length : 0, !!i.k[0].h && !!i.k[0].f, q.k ? 1 : 0, validAnim(i)]; });
  ok(kk[0] === 2 && kk[1] && kk[2] === 0 && kk[3], 'fromMove behält die Zwischenhaltungen nicht: ' + JSON.stringify(kk));
  console.log(`Antipper für den Burpee: ${taps} · Schritte ${a.k.length} · Dauer ${a.dur} s · Fehler:`, errs); if (errs.length) process.exitCode = 1;
  await b.close();
})();
