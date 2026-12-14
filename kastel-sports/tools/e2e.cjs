// node formwerk/tools/e2e.cjs [Bildordner] – Durchlauf: Ziel wählen → Plan → Training → Auswertung.
// Server: cd formwerk && python3 -m http.server 8057
const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: out ? 2 : 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const shot = async (n) => { if (out) { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${n}.png` }); } };
  const tap = (sel) => p.click(sel), txt = (s) => p.textContent(s), ok = (c, m) => { if (!c) throw new Error(m); };
  await p.goto('http://localhost:8057/'); await p.evaluate(() => localStorage.clear()); await p.reload();
  // Onboarding: Willkommen → Über dich → Ziel → Training bisher → Fitness-Check → Level → Plan
  ok(await p.$('[data-a=obstep][data-s="1"]'), 'Erstes Öffnen: kein Onboarding'); ok(await p.evaluate(() => getComputedStyle(document.querySelector('#tabs')).display === 'none'), 'Tabs im Onboarding sichtbar');
  await shot('01-willkommen'); await tap('[data-a=obstep][data-s="1"]');
  const fillc = async (sel, v) => { await p.fill(sel, String(v)); await p.dispatchEvent(sel, 'change'); };
  await fillc('[data-c=oname]', 'Moria'); await tap('[data-a=psex][data-v=m]');
  for (const [k, v] of [['age', 33], ['cm', 182], ['kg', 80]]) await fillc(`[data-c=pnum][data-k=${k}]`, v);
  await shot('02-ueber-dich'); await tap('.btn[data-a=obstep][data-s="2"]');
  await tap('[data-a=ogoal][data-id=calis]');
  ok(await p.$('.btn[data-a=obstep][data-s="4"][disabled]'), 'Weiter ohne Angaben möglich');
  await tap('[data-a=oset][data-k=freq][data-v="2"]'); await tap('[data-a=oset][data-k=exp][data-v="2"]'); await tap('[data-a=oset][data-k=set][data-v=park]');
  ok(!(await p.$('[data-a=oxtra][data-id=bar]')) && (await p.$('[data-a=oxtra][data-id=rolle]')), 'Zusatzgeräte: Stange doppelt oder Rolle fehlt');
  await tap('[data-a=oxtra][data-id=band]'); await tap('[data-a=oxtra][data-id=rolle]'); await tap('[data-a=oxtra][data-id=kh]'); await tap('[data-a=oxtra][data-id=kh]'); await shot('03-training-bisher');
  ok(await p.evaluate(() => FW.S().profile.extra.join() === 'band,rolle'), 'Zusatzgeräte nicht gespeichert');
  await tap('.btn[data-a=obstep][data-s="4"]');
  for (const [k, v] of [['push', 18], ['pull', 6], ['legs', 38], ['core', 75]]) await fillc(`[data-c=otv][data-k=${k}][data-f=v]`, v);
  await tap('[data-a=otvar][data-k=push][data-id=knie_liegestuetz]'); ok(await p.evaluate(() => FW.S().ob.tests.push.ex === 'knie_liegestuetz' && !FW.S().ob.tests.push.v), 'Variante nicht gewechselt');
  await tap('[data-a=otvar][data-k=push][data-id=liegestuetz]'); await fillc('[data-c=otv][data-k=push][data-f=v]', 18); await tap('[data-a=otstep][data-k=push][data-d="-1"]'); await tap('[data-a=otstep][data-k=push][data-d="1"]');
  await tap('.chip[data-a=otest][data-k=core]'); await tap('[data-a=ttgo]'); await p.waitForTimeout(1100); await tap('[data-a=ttstop]');
  ok(await p.evaluate(() => FW.S().ob.tests.core.v >= 1 && !document.querySelector('#sheet').className), 'Halte-Timer trägt nicht ein'); await fillc('[data-c=otv][data-k=core][data-f=v]', 75);
  await shot('04-fitness-check'); await tap('[data-a=obcalc]'); await shot('05-level');
  ok((await txt('.lvlring b')) === '2', 'Level falsch'); await tap('.btn[data-a=obdone][data-plan="1"]');
  ok(await p.evaluate(() => { const S = FW.S(); return S.onb === 1 && S.profile.lvl === 2 && S.checks.length === 1 && S.skills.klimmzug && S.wiz.pre && S.wiz.lvl === 2 && S.wiz.set === 'park' && S.wiz.extra.join() === 'band,rolle' && S.wiz.eq.includes('rolle') && S.wiz.step === 1; }), 'Onboarding nicht übernommen');
  await tap('[data-a=wfocus][data-id=grund]'); ok(await p.$('[data-a=wrec][data-k=rz]'), 'Kein Recovery-Schritt');
  // Recovery für die Schulter dazunehmen: 1 Reha-Tag, Schulter sonst schonen
  await tap('[data-a=wrec][data-k=rz][data-v=schulter]'); await tap('[data-a=wrec][data-k=rdays][data-v="1"]'); await shot('05a-recovery');
  await tap('.btn[data-a=wstep][data-s="3"]'); ok(await p.$('[data-a=wtake]'), 'Rahmen nicht übersprungen');
  ok(await p.evaluate(() => { const d = FW.S().wiz && document.querySelectorAll('h3.reha').length; return d === 1; }), 'Kein Reha-Tag im Vorschlag'); await shot('05a-recovery-plan');
  await tap('[data-a=wstep][data-s="4"]'); await tap('[data-a=wrec][data-k=rz][data-v=""]'); await tap('.btn[data-a=wstep][data-s="3"]');
  ok(!(await p.$('h3.reha')), 'Recovery nicht abgewählt'); await shot('05b-vorschlag');
  await tap('[data-a=wtake]'); await shot('06-heute');
  ok((await p.$$('#tabs button')).length === 4 && (await p.$$('.next .strip .media')).length === 5 && (await txt('.hello h1')) === 'Hallo Moria', 'Heute-Seite unvollständig');
  await tap('[data-a=days]'); await tap('[data-a=pickday][data-i="0"]'); ok(!(await p.$('#sheet.on')), 'Tag-Auswahl bleibt offen');
  ok((await txt('h2')).includes('Ganzkörper A'), 'Plan nicht aktiv');
  // Plan anpassen: Satz-Zahl ändern, Übung hinzufügen
  await tap('[data-a=go][data-p=plan]'); await p.fill('[data-c=item][data-k=sets][data-i="0"]', '2'); await p.dispatchEvent('[data-c=item][data-k=sets][data-i="0"]', 'change');
  await shot('07-plan');
  await tap('[data-a=addex]'); await p.fill('[data-c=q]', 'plank'); await shot('08-bibliothek'); await tap('.ex'); await shot('09-uebung'); await tap('[data-a=pickex]');
  const n = await p.evaluate(() => FW.S().plans[0].days[0].items.length); ok(n === 7, 'Übung nicht hinzugefügt: ' + n);
  await tap('[data-a=tab][data-p=home]'); await tap('[data-a=start]');
  // Übersicht im Kreis: Übung öffnen, Sätze ändern, überspringen, umsortieren
  ok(await p.$('.ring'), 'Start: nicht zuerst die Übersicht'); ok((await txt('.rc u')).startsWith('Start mit 1'), 'Start-Knopf fehlt');
  ok((await p.$$('.ring .rn')).length === 7, 'Kreis unvollständig'); ok((await p.$$('.ring .rn canvas[data-full]')).length === 7, 'Kreis: Figuren nicht ganz'); await shot('10a-uebersicht');
  await tap('.olist [data-a=wedit][data-i="2"]'); await tap('[data-a=wmod][data-k=sets][data-d="1"]'); await tap('[data-a=wmod][data-k=tgt][data-d="1"]'); await shot('10b-uebung-gross');
  const o0 = await p.evaluate(() => { const it = FW.S().cur.items[2]; return [it.sets.length, it.ex]; });
  await tap('[data-a=wsk]'); ok(await p.evaluate(() => FW.S().cur.items[2].skip === 1), 'nicht übersprungen'); await tap('[data-a=wsk]');
  await tap('.sh [data-a=wmv][data-d="-1"]'); ok(await p.evaluate((x) => FW.S().cur.items[1].ex === x, o0[1]), 'nicht umsortiert');
  await tap('[data-a=close]');
  // Supersatz: nach jedem Satz zurück in die Übersicht, dort frei die nächste Übung wählen
  await tap('[data-a=wovm][data-k=set]'); ok(await p.evaluate(() => FW.S().profile.ov === 'set'), 'Supersatz-Modus nicht gesetzt');
  await tap('.olist [data-a=wo][data-i="0"]'); ok(await p.$('.sh [data-a=wgo]'), 'Übung antippen: kein Menü'); await tap('.sh [data-a=wgo]'); if (await p.$('[data-a=setdone]')) await tap('[data-a=setdone]'); else await tap('[data-a=hskip]');
  ok(await p.$('.ring'), 'nach dem Satz nicht in der Übersicht'); ok(await p.$('.rc.rp #restc'), 'Pause nicht in der Mitte'); await shot('10c-pause-mitte'); await p.evaluate(() => scrollTo(0, 420)); await shot('10c2-pause-liste'); await p.evaluate(() => scrollTo(0, 0)); ok((await txt('.olist li:nth-child(1) small')).includes('1 von'), 'Satz-Hinweis fehlt'); await shot('10c-supersatz');
  // Während der Pause: gleiche Muskeln gesperrt, andere Muskeln dürfen starten
  const mx = await p.evaluate(async () => { const { overlap } = await import('./js/plans.js'), c = FW.S().cur; return { other: c.items.findIndex((x) => overlap(FW.X(x.ex), FW.X(c.restEx)) === 0) }; });
  await tap('.rn[data-i="0"]'); ok(await p.$('.sh #wgob[disabled]'), 'Start trotz Pause möglich (gleiche Übung)'); await shot('10d-pause-gesperrt'); await tap('[data-a=close]');
  ok(!(await p.$('[data-a=rskip]')), 'Pause lässt sich noch überspringen');
  if (mx.other >= 0) { ok(await p.$(`.rn.fr[data-i="${mx.other}"]`), 'freie Übung nicht hervorgehoben'); ok(!(await p.$('.rn.fr[data-i="0"]')), 'gesperrte Übung hervorgehoben'); await tap(`.rn[data-i="${mx.other}"]`); ok(await p.$('.sh [data-a=wgo]:not([disabled])'), 'andere Muskeln trotz Pause gesperrt'); await tap('[data-a=close]'); }
  await tap('.rn[data-i="1"]'); const free1 = await p.$('.sh [data-a=wgo]:not([disabled])'); if (!free1) { await p.evaluate(() => { FW.S().cur.rest = Date.now() + 200; }); await p.waitForTimeout(900); ok(await p.$('.sh [data-a=wgo]:not([disabled])'), 'nach der Pause nicht frei'); }
  await tap('.sh [data-a=wgo]'); ok(await p.$('[data-a=setdone]:not([disabled]), [data-a=hstart]:not([disabled])'), 'Kreis: nicht ins Training'); ok(await p.evaluate(() => FW.S().cur.i === 1), 'Kreis: falsche Übung');
  await p.evaluate(() => { FW.S().cur.rest = 0; });
  await tap('[data-a=wov]'); await tap('.olist [data-a=wo][data-i="0"]'); await tap('.sh [data-a=wgo]'); ok((await txt('.setline b')).startsWith('Satz 2 von'), 'nicht beim aktuellen Satz: ' + await txt('.setline b'));
  ok(await p.evaluate(() => document.querySelector('#main').classList.contains('still') === false), 'Seitenwechsel als Neuaufbau markiert');
  await tap('[data-a=stp][data-k=v][data-d="1"]'); ok(await p.evaluate(() => { const m = document.querySelector('#main'), c = m.querySelector('.wcard'), cv = m.querySelector('.wcard canvas.b3'); return m.classList.contains('still') && getComputedStyle(c).animationName === 'none' && (!cv || cv.classList.contains('ok')); }), 'Neuaufbau blinkt (Animation oder leere Figur)');
  await tap('[data-a=stp][data-k=v][data-d="-1"]'); await tap('[data-a=wov]');
  await tap('.olist [data-a=wo][data-i="1"]'); await tap('.sh [data-a=wgo]'); if (await p.$('[data-a=setdone]')) await tap('[data-a=setdone]'); else await tap('[data-a=hskip]');
  // Übung 2 ist jetzt einseitig (Box Pistol Squats): nach links bleibt man für rechts im Training
  if (await p.$('.setline em.side')) { ok((await txt('.setline b')).includes('Rechts'), 'Supersatz: rechte Seite fehlt'); ok(!(await p.$('.ring')), 'nach links schon in der Übersicht'); await tap('[data-a=setdone]'); }
  ok(await p.$('.ring'), 'Supersatz: nicht zurück'); ok(await p.evaluate(() => FW.S().cur.items.slice(0, 2).every((x) => x.sets.filter((s) => s.done && s.sd !== 'l').length === 1)), 'Supersatz: Sätze falsch');
  await p.evaluate(() => { FW.S().cur.rest = Date.now() + 100; }); await p.waitForTimeout(700); await tap('[data-a=wovm][data-k=ex]'); await tap('.rc');
  // Training: alles durchklicken
  let sets = 0, shots = 0, sides = 0;
  for (let i = 0; i < 80; i++) {
    if (await p.$('[data-a=wsave]')) break;
    if (await p.evaluate(() => FW.S().cur && FW.S().cur.rest > Date.now())) { if (shots === 1) { await shot('11-pause'); shots++; } await p.evaluate(() => { FW.S().cur.rest = Date.now() + 50; }); await p.waitForTimeout(600); continue; }
    if (await p.$('[data-a=setdone]')) {
      if (!shots) { await shot('10-training'); shots++; } if (sets === 1) await tap('[data-a=stp][data-k=v][data-d="1"]');
      const left = (await txt('.setline b')).includes('Links'); if (left && !sides) await shot('10e-einseitig-links');
      await tap('[data-a=setdone]'); sets++;
      if (left) { sides++; ok((await txt('.setline b')).includes('Rechts'), 'nach links nicht rechts: ' + await txt('.setline b')); ok(await p.evaluate(() => !FW.S().cur.rest), 'Pause zwischen den Seiten'); }
      continue;
    }
    if (await p.$('[data-a=hstart]')) { if (shots < 4) { await tap('[data-a=hstart]'); await p.waitForTimeout(1300); await shot('12-timer'); shots = 4; await tap('[data-a=hstop]'); } else await tap('[data-a=hskip]'); sets++; continue; }
    if (await p.$('[data-a=wnext]')) { await tap('[data-a=wnext]'); continue; }
    if (await p.$('.rc')) { await tap('.rc'); continue; }
    throw new Error('Training hängt');
  }
  ok(sets > 15, 'zu wenige Sätze: ' + sets); ok(sides >= 3, 'einseitige Übung ohne Seiten: ' + sides);
  await p.evaluate(() => { FW.S().cur.start -= 52 * 60000; }); await tap('[data-a=rpe][data-v="7"]'); await shot('13-fertig');
  await tap('[data-a=wsave]'); await shot('14-einheit');
  const s = await p.evaluate(() => FW.S().log[0]); ok(s && s.kcal > 150 && s.rpe === 7 && s.items.length === 7, 'Einheit falsch: ' + JSON.stringify(s && [s.kcal, s.rpe]));
  ok(s.items.some((it) => it.sets.filter((x) => x.sd === 'l' && x.done).length >= 3 && it.sets.filter((x) => x.sd === 'r' && x.done).length >= 3), 'Seiten nicht gespeichert');
  ok(await p.evaluate(() => FW.S().plans[0].next === 1 && !FW.S().cur), 'nächster Tag nicht gesetzt');
  // zweite Einheit (älter) für die Kurven, dann Auswertung
  await p.evaluate(() => { const S = FW.S(), a = JSON.parse(JSON.stringify(S.log[0])); for (let k = 1; k <= 5; k++) { const c = JSON.parse(JSON.stringify(a)); c.id = 'o' + k; c.date -= k * 4 * 864e5; c.kcal -= k * 12; c.dur -= k * 120; c.items.forEach((it) => it.sets.forEach((x) => x.v = Math.max(1, x.v - k))); S.log.unshift(c); } FW.go('stats'); });
  await shot('15-fortschritt'); await tap('.ex'); await shot('16-kurve'); await tap('[data-a=close]');
  await tap('[data-a=tab][data-p=plans]'); await tap('[data-a=go][data-p=lib]'); await tap('[data-a=go][data-p=skills]'); await tap('[data-a=skill][data-id=klimmzug]'); await shot('17-skills');
  await tap('.step span[data-id=front_lever]'); await shot('18-figur'); await tap('[data-a=close]');
  // eigene Übung
  await tap('[data-a=go][data-p=lib]'); await tap('[data-a=newex]'); ok(!(await p.$('#nx_prev .media')), 'Animation ohne Knopfdruck'); await p.fill('#nx_n', 'Negative Klimmzüge'); await tap('[data-a=nxmake]'); await p.waitForTimeout(400); await shot('19-eigene-uebung');
  ok(await p.evaluate(() => FW.U().neu.mv === 'pullneg'), 'Animation nicht erstellt');
  await tap('[data-a=saveex]'); ok(await p.evaluate(() => FW.S().custom.length === 0), 'eigene Übung ohne Muskel gespeichert');
  await tap('[data-a=nxmus][data-k=lat]'); await tap('[data-a=nxmus][data-k=bizeps]'); await tap('[data-a=nxmus][data-k=bizeps]'); await tap('[data-a=saveex]');
  ok(await p.evaluate(() => FW.S().custom.length === 1), 'eigene Übung fehlt');
  ok(await p.evaluate(() => { const e = FW.S().custom[0]; return e.m === 'lat' && e.m1.join() === 'lat' && e.m2.join() === 'bizeps'; }), 'Muskeln der eigenen Übung falsch');
  // Baukasten: Figur selbst einstellen (Schulter-Außenrotation), Punkt ziehen, speichern, später bearbeiten
  await tap('[data-a=newex]'); await p.fill('#nx_n', 'Schulter-Außenrotation'); await tap('[data-a=nxedit]'); await p.waitForTimeout(300);
  const drag = async (k, dx, dy) => { await p.locator(`.edstage [data-k=${k}] .dot`).scrollIntoViewIfNeeded(); const b = await p.locator(`.edstage [data-k=${k}] .dot`).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2); await p.mouse.move(x + dx, y + dy); await p.mouse.up(); };
  const ha0 = await p.evaluate(() => FW.U().neu.anim.a.ha.slice()); await drag('ha', 40, -30);
  ok(await p.evaluate((h) => Math.hypot(FW.U().neu.anim.a.ha[0] - h[0], FW.U().neu.anim.a.ha[1] - h[1]) > 3, ha0), 'Hand nicht verschoben');
  await tap('[data-ed=pose][data-v=b]'); await tap('[data-ed=gear][data-v=band]');
  ok(await p.$('.edstage .band'), 'Band in der Bearbeitungsfigur nicht zu sehen');
  // Einstellungen wirken sofort auf die Vorschau, die beim Scrollen oben stehen bleibt
  await tap('[data-ed=v2][data-v=front]'); ok(!(await p.$('[data-ed=view]')), 'Blickwinkel-Auswahl doppelt'); await tap('[data-ed=hold][data-v="1"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { const a = FW.U().neu.anim, r = document.querySelector('#nx_ed .edprev .media').getBoundingClientRect(); return a.view === 'front' && a.stay === 1 && r.bottom > 0 && r.top < innerHeight; }), 'Vorschau nicht sichtbar oder Einstellung fehlt');
  ok((await p.$$('#nx_prev .media, #nx_ed .media')).length === 1, 'Vorschau doppelt');
  // Bearbeitungsfigur dreht mit: von vorne die Hand nach außen ziehen ändert den seitlichen Abstand
  await tap('[data-ed=pose][data-v=a]'); ok(await p.evaluate(() => document.querySelector('[data-ed=v2].on').dataset.v === 'front'), 'Bearbeitungsfigur dreht nicht mit');
  const l0 = await p.evaluate(() => FW.U().neu.anim.a.ha[2] ?? 0.19); await drag('ha', 30, 0);
  ok(await p.evaluate((l) => FW.U().neu.anim.a.ha[2] > l + 0.1, l0), 'Hand von vorne nicht nach außen gezogen');
  // Arme einzeln: von vorne die zweite Hand ziehen macht sie eigenständig, die erste bleibt
  const h1 = await p.evaluate(() => JSON.stringify(FW.U().neu.anim.a.ha)); await drag('ha2', -25, -20);
  ok(await p.evaluate((h) => { const a = FW.U().neu.anim.a; return a.ha2 && a.e2 && JSON.stringify(a.ha) === h && a.ha2[2] > 0.3; }, h1), 'zweiter Arm nicht einzeln ' + h1 + ' → ' + await p.evaluate(() => JSON.stringify(FW.U().neu.anim.a)));
  // Ellbogen ziehen dreht den Arm (Seitenansicht), Knie von vorne nach außen
  await tap('[data-ed=v2][data-v=side]'); const e0 = await p.evaluate(() => FW.U().neu.anim.a.ha.slice()); await drag('e', -25, 0);
  ok(await p.evaluate((h) => Math.hypot(FW.U().neu.anim.a.ha[0] - h[0], FW.U().neu.anim.a.ha[1] - h[1]) > 5, e0), 'Ellbogen dreht den Arm nicht ' + JSON.stringify(e0) + await p.evaluate(() => JSON.stringify(FW.U().neu.anim.a)));
  // Gelenke einzeln: Hand bewegt nur den Unterarm (Ellbogen bleibt), Ellbogen nur den Oberarm (Unterarm behält Richtung); Fuß/Knie genauso
  const seg = (a, j, e) => Math.hypot(a[j][0] - a[e][0], a[j][1] - a[e][1]);
  for (const [j, e, dx, dy] of [['e', 'ha', 15, 12], ['k', 'f', -18, -14]]) {
    const A0 = await p.evaluate(() => JSON.parse(JSON.stringify(FW.U().neu.anim.a))); await drag(e, dx, dy);
    const A1 = await p.evaluate(() => JSON.parse(JSON.stringify(FW.U().neu.anim.a)));
    ok(Math.hypot(A1[j][0] - A0[j][0], A1[j][1] - A0[j][1]) < 0.6 && Math.hypot(A1[e][0] - A0[e][0], A1[e][1] - A0[e][1]) > 3, `${e} bewegt mehr als den Unterarm/Unterschenkel ` + JSON.stringify([A0[j], A1[j], A0[e], A1[e]]) + await p.evaluate(() => document.querySelector('.hn.on').dataset.k + JSON.stringify(FW.U().neu.anim.p)));
    const rt = await p.locator(`.edstage [data-k=${j === 'e' ? 's' : 'h'}] .dot`).boundingBox(), jb = await p.locator(`.edstage [data-k=${j}] .dot`).boundingBox(), rv = [jb.x - rt.x, jb.y - rt.y], rl = Math.hypot(rv[0], rv[1]) || 1;
    await drag(j, -rv[1] / rl * 18, rv[0] / rl * 18); const A2 = await p.evaluate(() => JSON.parse(JSON.stringify(FW.U().neu.anim.a)));
    const d0 = [A1[e][0] - A1[j][0], A1[e][1] - A1[j][1]], d2 = [A2[e][0] - A2[j][0], A2[e][1] - A2[j][1]];
    ok(Math.hypot(A2[j][0] - A1[j][0], A2[j][1] - A1[j][1]) > 3 && Math.abs(Math.atan2(d0[1], d0[0]) - Math.atan2(d2[1], d2[0])) < 0.08, `${j} dreht mehr als den Oberarm/Oberschenkel ` + JSON.stringify([A1, A2]));
  }
  await tap('[data-ed=v2][data-v=front]'); await drag('k', 20, 0); ok(await p.evaluate(() => FW.U().neu.anim.a.k[2] > 0.15), 'Knie nicht nach außen');
  await tap('[data-ed=v2][data-v=top]'); await drag('ha', 0, -15); ok(await p.evaluate(() => (FW.U().neu.anim.a.ha[2] || 0) > 0.2), 'Seitenabstand in Draufsicht verloren'); await shot('20-baukasten');
  await tap('[data-a=nxmus][data-k=bauch]'); await tap('[data-a=saveex]'); ok(await p.evaluate(() => { const e = FW.S().custom[1]; return e && e.anim && e.anim.p.some((x) => x[0] === 'band'); }), 'eigene Animation nicht gespeichert');
  ok(await p.evaluate(() => !JSON.stringify(FW.S()).includes('"_p"')), 'Arbeitsdaten im Speicher');
  await p.fill('[data-c=q]', 'Außenrotation'); await tap(`.ex[data-id="${await p.evaluate(() => FW.S().custom[1].id)}"]`); // eigene Übung, nicht die eingebaute Physio-Übung await tap('[data-a=edanim]'); await drag('f', -20, 0); await tap('[data-a=edsave]');
  ok(await p.evaluate(() => !!FW.S().custom[1].anim), 'Bearbeiten klappt nicht'); await tap('[data-a=close]');
  // Neuladen behält alles
  await p.reload(); ok(await p.evaluate(() => FW.S().log.length === 6 && FW.S().plans.length === 1 && !!FW.S().custom[1].anim), 'Speichern klappt nicht');
  // Bestehender Stand ohne Onboarding-Merker (ältere Version): kein Onboarding, direkt Heute
  await p.evaluate(() => { const S = FW.S(); delete S.onb; S.checks = []; }); await p.reload(); // beim Verlassen speichert die App selbst
  ok(await p.$('[data-a=start]') && !(await p.$('[data-a=obstep]')), 'Bestandsnutzer sehen das Onboarding'); ok(await p.$('.tip[data-a=chk]'), 'Hinweis auf Fitness-Check fehlt: ' + await p.evaluate(() => JSON.stringify([FW.S().profile, FW.U().page, document.querySelector('#main').innerHTML.slice(-700)])));
  ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
  console.log('e2e ok ·', sets, 'Sätze ·', s.kcal, 'kcal'); await b.close();
})().catch((e) => { console.error('e2e FEHLER:', e.message); process.exit(1); });
