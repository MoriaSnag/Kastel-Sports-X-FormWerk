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
  // ---------- 3D-Bearbeitung (v2.28): Körperteil antippen, Regler, Grenzen, andere Seite, Rückgängig, Umschalter 2D ----------
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  await p.click('[data-ed=qw][data-v="Kniebeuge"]'); await p.waitForTimeout(400); await p.click('[data-ed=tpl]'); await p.waitForTimeout(500);
  await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(2500);
  ok(await p.$('canvas.ed3'), '3D-Bühne fehlt'); ok(!(await p.$('.edstage')), '2D-Bühne steht neben der 3D-Bühne');
  const pts = await p.$eval('canvas.ed3', (c) => c._pts); ok(pts && pts.p.Head, 'Gelenk-Punkte fehlen');
  const slide = async (k, v) => { await p.$eval(`[data-ed-j="${k}"]`, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await p.waitForTimeout(250); };
  if (pts) {
    // Figur antippen: Unterarm der vorderen Seite → Arm gewählt
    const box = await (await p.$('canvas.ed3')).boundingBox(), q = pts.p['lowerarm_' + pts.near], h = pts.p['hand_' + pts.near];
    await p.mouse.click(box.x + (q[0] + h[0]) / 2 * box.width, box.y + (q[1] + h[1]) / 2 * box.height); await p.waitForTimeout(500);
    ok(await p.$('[data-ed=part][data-v=e].on'), 'Antippen des Arms wählt den Arm nicht: ' + (await p.$$eval('[data-ed=part].on', (L) => L.map((e) => e.dataset.v).join())));
    const c = pts.p['calf_' + pts.near], f = pts.p['foot_' + pts.near]; await p.mouse.click(box.x + (c[0] + f[0]) / 2 * box.width, box.y + (c[1] + f[1]) / 2 * box.height); await p.waitForTimeout(500);
    ok(await p.$('[data-ed=part][data-v=k].on'), 'Antippen des Beins wählt das Bein nicht');
  }
  await p.click('[data-ed=part][data-v=e]'); await p.waitForTimeout(400);
  ok((await p.$$('[data-ed-j]')).length === 6, 'Arm hat nicht sechs Regler');
  let m0 = await anim(); await slide('el', 90); await slide('dir', 90); await slide('bend', 0); m = await anim();
  ok(Math.abs(m.a.ha[1] - m.a.s[1]) < 4 && Math.abs(m.a.ha[2]) > 0.5, 'Arm zur Seite heben: Hand nicht auf Schulterhöhe außen ' + JSON.stringify(m.a.ha) + ' Schulter ' + JSON.stringify(m.a.s));
  ok(JSON.stringify(m.b) === JSON.stringify(m0.b), 'Regler ändert auch die andere Haltung');
  await slide('pr', 60); await slide('wr', 30); m = await anim(); ok(m.a.pr === 60 && m.a.wr === 30, 'Hand drehen/Handgelenk nicht gespeichert');
  const ok2 = await p.evaluate(async () => { const { validAnim } = await import('./js/anim.js'); return validAnim(FW.U().neu.anim); }); ok(ok2, 'Bewegung mit neuen Werten ist nicht gültig');
  if (out) { await p.waitForTimeout(700); await p.$eval('.ed3w', (e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(500); await p.screenshot({ path: out + '/b3-3d.png' }); }
  // Grenze: Arm nach hinten über die Schulter-Reichweite → wird zurückgenommen, Hinweis erscheint
  await slide('el', 150); await slide('dir', 200); m = await anim(); const lim = await p.evaluate(async () => { const { reachOver } = await import('./js/rom.js'); return typeof reachOver; });
  ok(lim === 'function', 'rom.js'); await p.click('[data-ed=part][data-v=torso]'); await p.waitForTimeout(300); await p.click('[data-ed=part][data-v=e]'); await p.waitForTimeout(300);
  // andere Seite übernehmen
  await p.click('[data-ed=mirror3]'); await p.waitForTimeout(400); m = await anim(); ok(m.a.ha2 && Math.abs(m.a.ha2[1] - m.a.ha[1]) < 0.2 && Math.abs(Math.abs(m.a.ha2[2]) - Math.abs(m.a.ha[2])) < 0.02, 'andere Seite nicht übernommen: ' + JSON.stringify([m.a.ha, m.a.ha2]));
  // Bein + Rumpf
  await p.click('[data-ed=part][data-v=k]'); await p.waitForTimeout(400); ok((await p.$$('[data-ed-j]')).length === 5, 'Bein hat nicht fünf Regler');
  await slide('bend', 200); m = await anim(); await slide('fr', 20); m = await anim(); ok(m.a.fr === 20, 'Fuß drehen nicht gespeichert');
  await p.click('[data-ed=part][data-v=torso]'); await p.waitForTimeout(400); await slide('lean', 40); await slide('sb', 15); m = await anim();
  ok(m.a.sb === 15 && m.a.s[0] - m.a.h[0] > 8, 'Rumpf vorbeugen/neigen: ' + JSON.stringify([m.a.h, m.a.s, m.a.sb]));
  // Rückgängig nimmt den letzten Regler zurück
  await p.click('[data-ed=undo]'); await p.waitForTimeout(400); m = await anim(); ok(!m.a.sb, 'Rückgängig nimmt die Seitneigung nicht zurück');
  // Umschalter: bisheriger Baukasten (2D) und zurück; die Wahl bleibt gespeichert
  await p.click('[data-ed=emode][data-v="2d"]'); await p.waitForTimeout(500); ok(await p.$('.edstage') && !(await p.$('canvas.ed3')), '2D-Baukasten erscheint nicht');
  ok(await p.evaluate(() => localStorage.getItem('ks.ed3d')) === '0', 'Wahl nicht gespeichert');
  await p.click('[data-ed=emode][data-v="3d"]'); await p.waitForTimeout(800); ok(await p.$('canvas.ed3'), 'zurück zur 3D-Bearbeitung');
  // ---------- Text → Übung (v2.29): Beschreibung eintippen, Baukasten ist vorbefüllt, Erkanntes und Nicht-Erkanntes stehen da ----------
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  const spec = async (t) => { await p.fill('[data-ed-spec]', t); await p.click('[data-ed=spec]'); await p.waitForTimeout(900); return anim(); };
  m = await spec('Band auf Brusthöhe befestigt, im Stehen mit dem rechten Arm rudern');
  ok(m.p.some((x) => x[0] === 'bandx' && x[2] === 'brust') || (m.gr || []).includes('bandx'), 'Band fehlt: ' + JSON.stringify(m.p)); ok(await p.$('.edspecr'), 'Zusammenfassung fehlt');
  ok((await p.$eval('.edspecr', (e) => e.textContent)).includes('rechts'), 'Seite nicht genannt');
  m = await spec('Kniebeuge, dann Liegestütz, dann Zauberstab');
  ok(m.k && m.k.length === 2 && m.loop === 1, 'Ablauf aus dem Text: ' + JSON.stringify([m.k && m.k.length, m.loop])); ok((await p.$eval('.edspecr .miss', (e) => e.textContent)).includes('zauberstab'), 'Nicht-Erkanntes wird nicht gezeigt');
  m = await spec('Plank halten'); ok(m.hold === 1 && !m.k, 'Halten aus dem Text');
  m = await spec('Sitzend auf dem Gymnastikball Schulterdrücken mit Kurzhanteln'); ok(m.p.some((x) => x[0] === 'ball' && x[2] === 'hip') && m.p.some((x) => x[0] === 'db'), 'Ball unter dem Po + Kurzhanteln: ' + JSON.stringify(m.p));
  if (out) { await p.$eval('.edspec', (e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(700); await p.screenshot({ path: out + '/b4-text.png' }); }
  await p.click('.edspecr [data-ed=step]'); await p.waitForTimeout(900); ok(await p.$('canvas.ed3'), 'Weiter führt nicht zur Haltung');
  console.log(`Antipper für den Burpee: ${taps} · Schritte ${a.k.length} · Dauer ${a.dur} s · Fehler:`, errs); if (errs.length) process.exitCode = 1;
  await b.close();
})();
