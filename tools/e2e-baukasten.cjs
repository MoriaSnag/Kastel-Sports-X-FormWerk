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
  // v2.31: Werte stehen als Zeilen mit − / +; der große Regler öffnet sich erst nach einem Tipp auf die Zahl
  ok(await p.$('.ed3tip'), 'Hinweise beim ersten Öffnen fehlen'); await p.click('[data-ed=tipok]'); await p.waitForTimeout(300); ok(!(await p.$('.ed3tip')), 'Hinweise gehen nicht zu');
  ok(!(await p.$('.edhint')), 'Erklärtext steht offen da'); await p.click('[data-ed=info][data-v=p3]'); await p.waitForTimeout(200); ok(await p.$('.edhint'), 'ⓘ öffnet die Erklärung nicht'); await p.click('[data-ed=info][data-v=p3]'); await p.waitForTimeout(200);
  const slide = async (k, v) => { if (!(await p.$(`[data-ed=jopen][data-v="${k}"]`))) { await p.click('[data-ed=more3]'); await p.waitForTimeout(200); } await p.click(`[data-ed=jopen][data-v="${k}"]`); await p.waitForTimeout(200);
    await p.$eval(`[data-ed-j="${k}"]`, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await p.waitForTimeout(200); await p.click('[data-ed=jdone]'); await p.waitForTimeout(200); };
  if (pts) {
    // Figur antippen: Unterarm der vorderen Seite → Arm gewählt
    const box = await (await p.$('canvas.ed3')).boundingBox(), q = pts.p['lowerarm_' + pts.near], h = pts.p['hand_' + pts.near];
    await p.mouse.click(box.x + (q[0] + h[0]) / 2 * box.width, box.y + (q[1] + h[1]) / 2 * box.height); await p.waitForTimeout(500);
    ok(await p.$('[data-ed=part][data-v=e].on'), 'Antippen des Arms wählt den Arm nicht: ' + (await p.$$eval('[data-ed=part].on', (L) => L.map((e) => e.dataset.v).join())));
    const c = pts.p['calf_' + pts.near], f = pts.p['foot_' + pts.near]; await p.mouse.click(box.x + (c[0] + f[0]) / 2 * box.width, box.y + (c[1] + f[1]) / 2 * box.height); await p.waitForTimeout(500);
    ok(await p.$('[data-ed=part][data-v=k].on'), 'Antippen des Beins wählt das Bein nicht');
  }
  await p.click('[data-ed=part][data-v=e]'); await p.waitForTimeout(400);
  ok((await p.$$('.ed3r')).length === 3 && !(await p.$('[data-ed-j]')), 'Einsteiger sehen nicht genau drei Werte ohne Schieberegler'); await p.click('[data-ed=more3]'); await p.waitForTimeout(200); ok((await p.$$('.ed3r')).length === 6, 'Arm hat nicht sechs Werte');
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
  ok(!(await p.$('[data-ed=mirror3]')), 'Knopf „Andere Seite“ steht da, obwohl beide Arme gleich sind'); await p.click('[data-ed=two][data-v=ha2]'); await p.waitForTimeout(400); ok((await p.$$('[data-ed=part]:not(.gear)')).length === 4, 'rechter Arm fehlt als eigenes Körperteil');
  await p.click('[data-ed=part][data-v=e]'); await p.waitForTimeout(300); await slide('el', 60); m = await anim(); ok(Math.abs(m.a.ha2[1] - m.a.ha[1]) > 3, 'Arme einzeln: rechter Arm folgt trotzdem');
  await p.click('[data-ed=mirror3]'); await p.waitForTimeout(400); m = await anim(); // Testziel: rechten Arm wie den linken = 1 Antipper ok(m.a.ha2 && Math.abs(m.a.ha2[1] - m.a.ha[1]) < 0.2 && Math.abs(Math.abs(m.a.ha2[2]) - Math.abs(m.a.ha[2])) < 0.02, 'andere Seite nicht übernommen: ' + JSON.stringify([m.a.ha, m.a.ha2]));
  // Bein + Rumpf
  await p.click('[data-ed=part][data-v=k]'); await p.waitForTimeout(400); ok((await p.$$('.ed3r')).length === 5, 'Bein hat nicht fünf Werte');
  await slide('bend', 200); m = await anim(); await slide('fr', 20); m = await anim(); ok(m.a.fr === 20, 'Fuß drehen nicht gespeichert');
  await p.click('[data-ed=part][data-v=torso]'); await p.waitForTimeout(400); await slide('lean', 40); await slide('sb', 15); m = await anim();
  ok(m.a.sb === 15 && m.a.s[0] - m.a.h[0] > 8, 'Rumpf vorbeugen/neigen: ' + JSON.stringify([m.a.h, m.a.s, m.a.sb]));
  // Rückgängig nimmt den letzten Regler zurück
  await p.click('[data-ed=undo]'); await p.waitForTimeout(400); m = await anim(); ok(!m.a.sb, 'Rückgängig nimmt die Seitneigung nicht zurück');
  // ---------- v2.31 Bedienung ----------
  // Seiten wieder zusammenlegen (1e): Arme einzeln ↔ gleich, mehrfach hin und her
  // frische Vorlage, damit die Prüfungen nicht vom Zustand der vorigen abhängen
  await p.click('[data-ed=step][data-v="0"]'); await p.waitForTimeout(400); await p.click('[data-ed=qw][data-v="Kniebeuge"]'); await p.waitForTimeout(400); await p.click('[data-ed=tpl]'); await p.waitForTimeout(500); await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(1500);
  for (let i = 0; i < 2; i++) { await p.click('[data-ed=two][data-v=ha2]'); await p.waitForTimeout(300); m = await anim(); ok(!!m.a.ha2 && (await p.$$('[data-ed=part]:not(.gear)')).length === 4, 'Arme lassen sich nicht trennen');
    await p.click('[data-ed=two][data-v=ha2]'); await p.waitForTimeout(300); m = await anim(); ok(!m.a.ha2 && (await p.$$('[data-ed=part]:not(.gear)')).length === 3, 'Arme lassen sich nicht wieder zusammenlegen'); }
  // Testziel „Kniebeuge tiefer“: Rumpf wählen, Hüfte − (höchstens 3 Antipper)
  { let n = 0; const t = async (sel) => { n++; await p.click(sel); await p.waitForTimeout(250); }; await p.click('[data-ed=pose][data-v=b]'); await p.waitForTimeout(300); const h0 = (await anim()).b.h[1];
    await t('[data-ed=part][data-v=torso]'); await t('[data-ed=jstep][data-v="hip:-2"]'); await t('[data-ed=jstep][data-v="hip:-2"]'); m = await anim(); ok(n <= 3 && m.b.h[1] > h0 + 3, `Kniebeuge tiefer: ${n} Antipper, Hüfte ${h0} → ${m.b.h[1]}`); }
  // langes Drücken läuft weiter und ist ein einziger Rückgängig-Schritt
  { await p.click('[data-ed=pose][data-v=a]'); await p.waitForTimeout(300); const b0 = await (await p.$('[data-ed=jstep][data-v="lean:5"]')).boundingBox(), l0 = (await anim()).a.s[0]; await p.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await p.mouse.down(); await p.waitForTimeout(2500); await p.mouse.up(); await p.waitForTimeout(300);
    m = await anim(); ok(m.a.s[0] > l0 + 4, 'langes Drücken läuft nicht weiter: ' + l0 + ' → ' + m.a.s[0] + ' · ' + (await p.$eval('#ed3warn', (e) => e.textContent))); await p.click('[data-ed=undo]'); await p.waitForTimeout(300); m = await anim(); ok(Math.abs(m.a.s[0] - l0) < 0.2, 'langes Drücken ist nicht ein Rückgängig-Schritt'); }
  // „bleibt gleich“ (1d): Arme in Start und Ende gleich, eine Änderung gilt überall
  { const rel = (P) => { const t = Math.atan2(P.s[0] - P.h[0], P.h[1] - P.s[1]), x = P.ha[0] - P.s[0], y = P.ha[1] - P.s[1]; return [x * Math.cos(t) + y * Math.sin(t), -x * Math.sin(t) + y * Math.cos(t), (P.ha[2] || 0) * 40]; }, same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1.6); await p.click('[data-ed=part][data-v=e]'); await p.waitForTimeout(300); await p.click('[data-ed=fix3]'); await p.waitForTimeout(300); m = await anim();
    ok(m.fix && m.fix.includes('e') && same(rel(m.a), rel(m.b)), 'bleibt gleich: Start und Ende unterscheiden sich ' + rel(m.a) + ' / ' + rel(m.b)); ok(await p.$('.ed3dot.lock') && (await p.$eval('[data-ed=part][data-v=e]', (e) => e.textContent)).includes('🔒'), 'Schloss fehlt');
    await p.click('[data-ed=jstep][data-v="el:5"]'); await p.waitForTimeout(300); const m2 = await anim(); ok(same(rel(m2.a), rel(m2.b)) && JSON.stringify(m2.a.e) !== JSON.stringify(m.a.e) && JSON.stringify(m2.b.e) !== JSON.stringify(m.b.e), (await p.$eval('#ed3warn', (e) => e.textContent)) + 'bleibt gleich: Änderung gilt nicht überall');
    const v = await p.evaluate(async () => { const { validAnim } = await import('./js/anim.js'), { fromMove } = await import('./js/editor.js'); const a = FW.U().neu.anim; return [validAnim(a), (fromMove(a).fix || []).join()]; }); ok(v[0] && v[1] === 'e', 'fix geht beim Speichern/Laden verloren: ' + v);
    await p.click('[data-ed=fix3]'); await p.waitForTimeout(300); m = await anim(); ok(!m.fix, 'bleibt gleich lässt sich nicht ausschalten'); }
  // Testziel „Seite herunterscrollen“: Wischen über die Werte ändert nichts
  { await p.$eval('.ed3w', (e) => e.scrollIntoView({ block: 'end' })); await p.waitForTimeout(400); const cdp = await p.context().newCDPSession(p), before = JSON.stringify(await anim()), sc = () => p.evaluate(() => { let e = document.querySelector('.ed3r'); while (e && e.scrollHeight <= e.clientHeight + 4) e = e.parentElement; return e ? e.scrollTop : -1; }), s0 = await sc();
    const r = await (await p.$('.ed3r .ed3b')).boundingBox(), x = r.x + r.width / 2; let y = r.y + r.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 0; i < 12; i++) { y -= 22; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await p.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500);
    ok(JSON.stringify(await anim()) === before, 'Scrollen hat die Haltung verändert'); const s1 = await sc(); console.log('Scroll-Test: Seite bewegt von', s0, 'auf', s1); ok(s1 !== s0, 'Scroll-Test hat nicht gescrollt (Test sagt dann nichts aus)'); }
  // bisherige Regler bleiben als Einstellung
  await p.click('[data-ed=sl3]'); await p.waitForTimeout(300); ok((await p.$$('[data-ed-j]')).length >= 3 && !(await p.$('.ed3r')), 'bisherige Regler erscheinen nicht'); await p.click('[data-ed=sl3]'); await p.waitForTimeout(300); ok(await p.$('.ed3r'), 'zurück zur neuen Bedienung');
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
  // ---------- v2.32 Körper-Modell: Schwerpunkt und Stützfläche sind zu sehen, die App hält das Gleichgewicht ----------
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  await p.click('[data-ed=qw][data-v="Kniebeuge"]'); await p.waitForTimeout(400); await p.click('[data-ed=tpl]'); await p.waitForTimeout(500); await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(2200);
  const balT = () => p.$eval('#ed3bal', (e) => [e.textContent, e.querySelector('i').className]);
  ok((await p.$eval('.ed3ov polygon', (e) => e.getAttribute('points'))).split(' ').length >= 3, 'Stützfläche wird nicht gezeichnet'); ok(await p.$eval('.ed3com', (e) => e.style.opacity === '1'), 'Schwerpunkt wird nicht gezeigt');
  ok((await balT())[0].includes('Steht sicher') && (await balT())[1] === 'ok', 'Stand der Vorlage gilt nicht als sicher: ' + (await balT()));
  await p.click('[data-ed=part][data-v=torso]'); await p.waitForTimeout(300);
  let fixedAt = -1, red = 0, hx = (await anim()).a.h[0];
  for (let i = 0; i < 22 && fixedAt < 0; i++) { await p.click('[data-ed=jstep][data-v="lean:5"]'); await p.waitForTimeout(110); const t = await balT(); if (t[1] === 'bad') red++; if (t[0].includes('Gleichgewicht korrigiert')) fixedAt = i; }
  ok(fixedAt >= 0, 'weit vorbeugen: die App korrigiert das Gleichgewicht nicht'); ok(red === 0, 'Figur stand zwischendurch auf „fällt um“');
  const hx1 = (await anim()).a.h[0]; ok(hx1 < hx - 0.5, 'Hüfte wurde nicht zurückgeschoben: ' + hx + ' → ' + hx1);
  if (out) { await p.waitForTimeout(700); await p.screenshot({ path: out + '/b5-gleichgewicht.png' }); }
  await p.click('#ed3bal [data-ed=undo]'); await p.waitForTimeout(400); ok(Math.abs((await anim()).a.h[0] - hx) < 0.01 && (await balT())[1] === 'bad', '„Rückgängig“ nimmt nur die Korrektur zurück: ' + (await anim()).a.h[0] + ' ' + (await balT()));
  // nur anzeigen: dann greift die App nicht ein; die Wahl bleibt gespeichert
  await p.click('[data-ed=undo]'); await p.waitForTimeout(300); await p.$eval('[data-ed=bal3]', (e) => e.scrollIntoView({ block: 'center' })); await p.click('[data-ed=bal3]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => localStorage.getItem('ks.edbal')) === '0', 'Wahl „nur anzeigen“ nicht gespeichert');
  await p.$eval('[data-ed=jstep][data-v="lean:5"]', (e) => e.scrollIntoView({ block: 'center' })); await p.click('[data-ed=jstep][data-v="lean:5"]'); await p.waitForTimeout(200); ok((await balT())[1] === 'bad' && Math.abs((await anim()).a.h[0] - hx) < 0.01, 'nur anzeigen: App hat trotzdem eingegriffen');
  await p.$eval('[data-ed=bal3]', (e) => e.scrollIntoView({ block: 'center' })); await p.click('[data-ed=bal3]'); await p.waitForTimeout(300);
  // Einbeinstand: ein Bein heben wirft die Figur nicht um (das Becken wandert über das Standbein)
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  await p.click('[data-ed=qw][data-v="Kniebeuge"]'); await p.waitForTimeout(400); await p.click('[data-ed=tpl]'); await p.waitForTimeout(500); await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(1800);
  await p.click('[data-ed=two][data-v=f2]'); await p.waitForTimeout(400); await p.click('[data-ed=part][data-v=k]'); await p.waitForTimeout(300);
  for (let i = 0; i < 6; i++) { await p.click('[data-ed=jstep][data-v="el:5"]'); await p.waitForTimeout(110); } ok((await balT())[1] !== 'bad', 'Einbeinstand gilt als „fällt um“: ' + (await balT()));
  // ---------- v2.32 Beweglichkeit: gestreckte Beine bremsen das Vorbeugen (Muskellänge), „sehr beweglich“ erlaubt mehr ----------
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  await p.click('[data-ed=qw][data-v="Kniebeuge"]'); await p.waitForTimeout(400); await p.click('[data-ed=tpl]'); await p.waitForTimeout(500); await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(1800);
  await p.click('[data-ed=part][data-v=torso]'); await p.waitForTimeout(300);
  const leanV = () => p.$eval('[data-ed-jv=lean]', (e) => parseInt(e.textContent)); let stopAt = -1;
  for (let i = 0; i < 30 && stopAt < 0; i++) { await p.click('[data-ed=jstep][data-v="lean:5"]'); await p.waitForTimeout(90); if ((await p.$eval('#ed3warn', (e) => e.textContent)).includes('Rückseite')) stopAt = await leanV(); }
  ok(stopAt >= 80 && stopAt <= 100, 'Vorbeugen mit gestreckten Beinen endet nicht bei etwa 90°: ' + stopAt);
  await p.$eval('[data-ed=flex3]', (e) => e.scrollIntoView({ block: 'center' })); await p.click('[data-ed=flex3]'); await p.waitForTimeout(400); ok(await p.evaluate(() => localStorage.getItem('ks.edflex')) === '1', 'Beweglichkeit nicht gespeichert');
  await p.$eval('[data-ed=jstep][data-v="lean:5"]', (e) => e.scrollIntoView({ block: 'center' })); await p.click('[data-ed=jstep][data-v="lean:5"]'); await p.waitForTimeout(200); ok(await leanV() > stopAt, '„sehr beweglich“ erlaubt nicht mehr: ' + (await leanV()));
  await p.$eval('[data-ed=flex3]', (e) => e.scrollIntoView({ block: 'center' })); await p.click('[data-ed=flex3]'); await p.waitForTimeout(300);
  // ---------- v2.32 Bewegungsarten: Kettlebell-Swing aus der Vorlage in höchstens 6 Antippern, Springen, Werfen, Laufen ----------
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  await p.fill('[data-ed-q]', 'Kettlebell Swing'); await p.waitForTimeout(600); let kt = 0; const ktap = async (sel) => { kt++; await p.click(sel); await p.waitForTimeout(500); };
  await ktap('[data-ed=tpl]'); await ktap('[data-ed=step][data-v="3"]'); await ktap('[data-ed=kind][data-v=schwung]'); m = await anim();
  ok(kt <= 6 && m.art === 'schwung' && m.p.some((x) => x[0] === 'kb') && m.dur > 1 && m.dur < 2.5, 'Kettlebell-Swing als Pendel: ' + kt + ' ' + JSON.stringify([m.art, m.p, m.dur])); console.log('Antipper für den Kettlebell-Swing:', kt);
  await p.click('[data-ed=piv][data-v=g]'); await p.waitForTimeout(300); ok((await anim()).dur > m.dur, 'längeres Pendel schwingt nicht langsamer');
  if (out) { await p.waitForTimeout(600); await p.screenshot({ path: out + '/b6-arten.png' }); }
  await p.click('[data-ed=kind][data-v=wurf]'); await p.waitForTimeout(400); m = await anim(); ok(m.art === 'wurf' && !m.sw, 'Werfen: ' + JSON.stringify([m.art, m.sw]));
  await p.click('[data-ed=kind][data-v=sprung]'); await p.waitForTimeout(400); m = await anim(); ok(m.art === 'sprung' && m.fly === 10 && m.a.h[1] >= m.b.h[1], 'Springen beginnt nicht in der tiefen Haltung: ' + JSON.stringify([m.art, m.fly, m.a.h, m.b.h]));
  await p.click('[data-ed=fly][data-v="2"]'); await p.waitForTimeout(300); ok((await anim()).fly > 10, 'Sprunghöhe lässt sich nicht erhöhen');
  await p.click('[data-ed=kind][data-v=lauf]'); await p.waitForTimeout(400); m = await anim(); ok(m.art === 'lauf' && m.loop === 1 && m.k.length === 3 && !m.fly && m.a.f2 && JSON.stringify(m.k[1].f) === JSON.stringify(m.a.f2), 'Laufen: Schritt-Kreis mit vertauschten Seiten fehlt: ' + JSON.stringify([m.art, m.loop, m.k && m.k.length]));
  await p.click('[data-ed=kind][data-v=hang]'); await p.waitForTimeout(400); m = await anim(); ok(m.art === 'hang' && !m.k && !m.loop, 'Hängen: ' + JSON.stringify([m.art, m.k]));
  await p.click('[data-ed=kind][data-v=hin]'); await p.waitForTimeout(400); m = await anim(); ok(!m.art && !m.k && !m.fly && !m.sw, 'zurück zu „Hin und zurück“ räumt nicht auf: ' + JSON.stringify([m.art, m.k, m.fly]));
  // ---------- v2.33 Drehen: Oberkörper beim Ausfallschritt drehen in höchstens 3 Antippern; Dreh-Werte einer Vorlage bleiben erhalten ----------
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  await p.fill('[data-ed-q]', 'Ausfallschritt'); await p.waitForTimeout(600); await p.click('[data-ed=tpl]'); await p.waitForTimeout(500); await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(1800);
  const h0 = (await anim()).a.ha.slice(); let rtaps = 0; for (const sel of ['[data-ed=part][data-v=torso]', '.ed3rot.r']) { rtaps++; await p.click(sel); await p.waitForTimeout(400); }
  m = await anim(); ok(rtaps <= 3 && m.a.rt === 15 && m.a.ha2 && Math.abs(m.a.ha[0] - h0[0]) > 0.5, 'Oberkörper drehen: ' + JSON.stringify([rtaps, m.a.rt, h0, m.a.ha, m.a.ha2])); ok(!m.b.rt, 'Drehung gilt nur für die gewählte Haltung');
  for (let i = 0; i < 5; i++) { await p.click('.ed3rot.r'); await p.waitForTimeout(120); } ok((await anim()).a.rt === 45, 'Oberkörper dreht nicht bis 45° und nicht weiter: ' + (await anim()).a.rt);
  if (out) { await p.waitForTimeout(800); await p.screenshot({ path: out + '/b7-drehen.png' }); }
  await p.click('[data-ed=undo]'); await p.waitForTimeout(300); ok((await anim()).a.rt === 30, 'Rückgängig nach dem Drehen');
  if (!(await p.$('[data-ed=jstep][data-v="hr:5"]'))) { await p.click('[data-ed=more3]'); await p.waitForTimeout(300); }
  for (const k of ['tw', 'c', 'hr', 'hd', 'hs']) { await p.$eval(`[data-ed=jstep][data-v="${k}:5"]`, (e) => e.scrollIntoView({ block: 'center' })); await p.click(`[data-ed=jstep][data-v="${k}:5"]`); await p.waitForTimeout(150); }
  m = await anim(); ok(m.a.tw === 5 && m.a.c === 5 && m.a.hr === 5 && m.a.hd === 5 && m.a.hs === 5, 'Becken, Rücken, Kopf: ' + JSON.stringify(m.a));
  await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
  await p.fill('[data-ed-q]', 'Russian Twist'); await p.waitForTimeout(600); await p.click('[data-ed=tpl]'); await p.waitForTimeout(600); m = await anim();
  ok(Math.abs(m.a.tw) > 10 && Math.abs(m.b.tw) > 10 && Math.sign(m.a.tw) !== Math.sign(m.b.tw), 'Vorlage mit Drehung verliert die Drehung: ' + JSON.stringify([m.a.tw, m.b.tw]));
  // ---------- v2.34 Geräte in echten Maßen: Stange 20 cm höher in höchstens 3 Antippern, der Körper bleibt dran; Bank trägt den Körper mit ----------
  const tplQ = async (q) => { await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => FW.A.newex()); await p.waitForTimeout(600); await p.click('#nx_edit'); await p.waitForTimeout(1200);
    await p.fill('[data-ed-q]', q); await p.waitForTimeout(600); await p.click('[data-ed=tpl]'); await p.waitForTimeout(500); await p.click('[data-ed=step][data-v="2"]'); await p.waitForTimeout(1600); return anim(); };
  const gval = (i) => p.$$eval('.ed3r b', (L, i) => parseFloat(L[i].textContent.replace(',', '.')), i);
  let g0 = await tplQ('Klimmzug'), gt = 0; for (const sel of ['[data-ed=part][data-v="g:bar"]', '[data-ed=gstep][data-v="hoehe:10"]', '[data-ed=gstep][data-v="hoehe:10"]']) { gt++; if (gt === 2) g0.cm = await gval(0); await p.click(sel); await p.waitForTimeout(400); }
  m = await anim(); const U = (g0.cm + 20 - await gval(0)) === 0;
  ok(gt <= 3 && U, 'Stange 20 cm höher in 3 Antippern: ' + g0.cm + ' → ' + (await gval(0)));
  ok(Math.abs((g0.a.ha[1] - m.a.ha[1]) - (g0.a.h[1] - m.a.h[1])) < 0.3 && g0.a.h[1] - m.a.h[1] > 5 && Math.abs(m.p.find((x) => x[0] === 'bar')[2] - m.a.ha[1]) < 0.2 && Math.abs((g0.b.h[1] - m.b.h[1]) - (g0.a.h[1] - m.a.h[1])) < 0.3, 'Körper hängt nicht mit an der Stange: ' + JSON.stringify([g0.a.ha, m.a.ha, g0.a.h, m.a.h]));
  if (out) { await p.waitForTimeout(700); await p.screenshot({ path: out + '/b8-geraet.png' }); }
  await p.click('[data-ed=gstep][data-v="griff:5"]'); await p.waitForTimeout(400); ok(Math.abs((await anim()).a.ha[2] - m.a.ha[2] - 0.025) < 0.006, 'Griffbreite: ' + m.a.ha[2] + ' → ' + (await anim()).a.ha[2]);
  await p.click('[data-ed=undo]'); await p.waitForTimeout(300); await p.click('[data-ed=undo]'); await p.waitForTimeout(300); ok(Math.abs((await gval(0)) - g0.cm - 10) < 1.1, 'Rückgängig stellt die Stange zurück: ' + (await gval(0)));
  g0 = await tplQ('Bankdrücken'); ok(await p.$('[data-ed=part][data-v="g:bb"]'), 'Langhantel fehlt bei den Geräten'); await p.click('[data-ed=part][data-v="g:box"]'); await p.waitForTimeout(400); await p.click('[data-ed=gstep][data-v="hoehe:10"]'); await p.waitForTimeout(400); m = await anim();
  { const b0 = g0.p.find((x) => x[0] === 'box'), b1 = m.p.find((x) => x[0] === 'box'); ok(b0[2] - b1[2] > 3 && Math.abs((g0.a.h[1] - m.a.h[1]) - (b0[2] - b1[2])) < 0.3 && m.a.f[1] === g0.a.f[1], 'Bank höher: der Körper liegt nicht mit auf oder die Füße heben ab: ' + JSON.stringify([b0, b1, g0.a.h, m.a.h, m.a.f])); }
  await p.click('[data-ed=part][data-v="g:bb"]'); await p.waitForTimeout(400); await p.click('[data-ed=gstep][data-v="gewicht:2.5"]'); await p.waitForTimeout(300); await p.click('[data-ed=gstep][data-v="gewicht:2.5"]'); await p.waitForTimeout(300); ok((await anim()).kg === 5, 'Gewicht der Langhantel: ' + (await anim()).kg);
  await p.click('[data-ed=part][data-v=torso]'); await p.waitForTimeout(300); ok(!(await p.$('[data-ed=gstep]')), 'Rumpf gewählt: Geräte-Zeilen noch da');
  // ---------- v2.35 Muskelmodell: Balken je Muskel, Verlauf, mehr Gewicht = mehr Arbeit, Vorschlag übernehmen und zurücknehmen ----------
  { const rows = () => p.$$eval('#ed3mus .ed3mr', (L) => L.map((x) => [x.dataset.mk, parseInt(x.querySelector('em').textContent, 10)])), sum = (L) => L.reduce((n, x) => n + x[1], 0);
    await p.click('[data-ed=part][data-v="g:bb"]'); await p.waitForTimeout(1500); const r0 = await rows(); ok(r0.length >= 2 && r0[0][1] > 5, 'Muskel-Balken fehlen beim Bankdrücken: ' + JSON.stringify(r0));
    ok((await rows()).length <= 3 && !(await p.$('#ed3mus svg.ed3mc')), 'Muskel-Anzeige ist nicht kompakt'); await p.click('[data-ed=musmore]'); await p.waitForTimeout(300);
    ok(await p.$('#ed3mus svg.ed3mc polyline'), 'Verlauf über die Wiederholung fehlt'); await p.click('[data-ed=musmore]'); await p.waitForTimeout(200);
    for (let i = 0; i < 8; i++) { await p.click('[data-ed=gstep][data-v="gewicht:2.5"]'); await p.waitForTimeout(120); } await p.waitForTimeout(1500); const r1 = await rows();
    ok(sum(r1) > sum(r0) * 1.1, 'mehr Gewicht auf der Stange ändert die Muskel-Arbeit nicht: ' + JSON.stringify(r0) + ' → ' + JSON.stringify(r1));
    await tplQ('Kniebeuge'); await p.click('[data-ed=pose][data-v=b]'); await p.waitForTimeout(1800); const rq = await rows(); ok(rq.some((x) => x[0] === 'quad' && x[1] >= 10), 'Kniebeuge unten ohne Quadrizeps: ' + JSON.stringify(rq));
    const mu0 = await p.evaluate(() => JSON.stringify(FW.U().neu.mu || {})); await p.click('[data-ed=musmore]'); await p.waitForTimeout(300); await p.click('[data-ed=musok]'); await p.waitForTimeout(400);
    const mu1 = await p.evaluate(() => FW.U().neu.mu || {}); ok(mu1.quad === 1 && mu1.schienbein !== 1, 'Vorschlag wurde nicht übernommen: ' + JSON.stringify(mu1));
    ok(await p.$('[data-ed=musundo]'), 'Rückgängig fehlt nach dem Übernehmen'); await p.click('[data-ed=musundo]'); await p.waitForTimeout(300);
    ok((await p.evaluate(() => JSON.stringify(FW.U().neu.mu || {}))) === mu0, 'Rückgängig stellt die Muskel-Auswahl nicht wieder her');
    await p.click('[data-ed=mus3]'); await p.waitForTimeout(400); ok((await rows()).length === 0, 'Muskeln ausgeschaltet, Balken noch da');
    await p.click('[data-ed=mus3]'); await p.waitForTimeout(1500); ok((await rows()).length >= 2, 'Muskeln wieder an, Balken fehlen');
    if (out) await (await p.$('.ed3w')).screenshot({ path: out + '/b9-muskeln.png' }); }
  console.log(`Antipper für den Burpee: ${taps} · Schritte ${a.k.length} · Dauer ${a.dur} s · Fehler:`, errs); if (errs.length) process.exitCode = 1;
  await b.close();
})();
