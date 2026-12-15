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
  await shot('01-start');
  // Einstieg: Über dich → Ziel → Training bisher → Fitness-Check → Level → Plan
  await tap('[data-a=obstep][data-s="1"]'); await p.fill('[data-c=myname]', 'Test'); await tap('[data-a=osex][data-v=m]'); await p.fill('[data-c=onum][data-k=kg]', '80'); await p.dispatchEvent('[data-c=onum][data-k=kg]', 'change'); await shot('02-ueber-dich');
  await tap('.btn.big[data-a=obstep]'); await shot('02b-ziele'); await tap('[data-a=ogoal][data-id=calis]');
  await tap('[data-a=oset][data-k=freq][data-v="2"]'); await tap('[data-a=oset][data-k=exp][data-v="2"]'); await tap('[data-a=oset][data-k=set][data-v=park]'); await tap('[data-a=oxtra][data-id=band]'); await shot('03-training');
  await tap('.btn.big[data-a=obstep]'); await tap('[data-a=otstep][data-k=push][data-d="1"]'); await p.fill('[data-c=otv][data-k=push]', '20'); await p.dispatchEvent('[data-c=otv][data-k=push]', 'change'); await p.fill('[data-c=otv][data-k=pull]', '6'); await p.dispatchEvent('[data-c=otv][data-k=pull]', 'change'); await shot('03b-check');
  await tap('[data-a=otest][data-k=core]'); await shot('03c-test'); await tap('[data-a=close]');
  await tap('[data-a=obcalc]'); await shot('03d-level'); ok(await p.evaluate(() => !FW.S().onb && FW.S().ob.step === 5), 'Level-Seite fehlt');
  await tap('[data-a=obdone][data-plan="1"]'); ok(await p.evaluate(() => FW.S().onb === 1 && FW.S().checks.length === 1 && FW.S().profile.lvl === 2), 'Check nicht gespeichert');
  await shot('03e-schwerpunkt'); await tap('[data-a=wfocus][data-id=grund]'); await shot('04-recovery');
  await tap('.btn.big[data-a=wstep]'); await shot('05-vorschlag');
  await tap('[data-a=wtake]'); await shot('06-heute');
  // v2.14: Heute als Dashboard – Trainingsziel, fünf Ernährungsringe, Mikronährstoffe als Blatt, keine Erklär-Zeilen
  ok(await p.$('.dash .tgoal') && (await p.$$('.dash .rgs.r5 .rg')).length === 5 && !(await p.$('.gls')) && await p.$('.tnext [data-a=start]'), 'Dashboard unvollständig');
  await tap('[data-a=micro]'); ok((await p.$$('.sh .mb.mi')).length === 6, 'Mikronährstoffe fehlen'); await shot('06b-mikros'); await tap('[data-a=close]');
  ok((await txt('h2')).includes('Ganzkörper A'), 'Plan nicht aktiv');
  // Plan anpassen: Satz-Zahl ändern, Übung hinzufügen
  await tap('[data-a=dlt]'); await tap('[data-a=go][data-p=plan]'); await p.fill('[data-c=item][data-k=sets][data-i="0"]', '2'); await p.dispatchEvent('[data-c=item][data-k=sets][data-i="0"]', 'change');
  await shot('07-plan');
  await tap('[data-a=addex]'); await p.fill('[data-c=q]', 'plank'); await shot('08-bibliothek'); await tap('.ex'); await shot('09-uebung'); await tap('[data-a=pickex]');
  const n = await p.evaluate(() => FW.S().plans[0].days[0].items.length); ok(n === 7, 'Übung nicht hinzugefügt: ' + n);
  // Plan teilen und wieder laden
  await p.evaluate(() => { window.__c = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__c = t; } }, configurable: true }); });
  await tap('[data-a=tab][data-p=plans]'); await tap('.opt'); await tap('[data-a=pshare]'); const code = await p.evaluate(() => window.__c); ok(code.startsWith('FWP.'), 'kein Plan-Code');
  await tap('[data-a=tab][data-p=plans]'); await p.fill('#pcode', code); await tap('[data-a=pload]'); ok(await p.evaluate(() => FW.S().plans.length === 2 && FW.S().plans[1].days[0].items.length === 7), 'Plan-Code nicht geladen');
  await p.evaluate(() => { FW.S().plans.pop(); });
  // Supersatz im Plan: Übung 1 + 2
  await p.evaluate(() => { FW.S().profile.easy = 0; }); await tap('[data-a=tab][data-p=plans]'); await tap('.opt'); await tap('[data-a=ss][data-i="0"]'); ok(await p.evaluate(() => FW.S().plans[0].days[0].items[0].ss === 1), 'Supersatz nicht gesetzt'); ok((await p.textContent('.grp .gh')).includes('Supersatz A'), 'Klammer fehlt'); await tap('[data-a=ss][data-i="1"]'); ok((await p.textContent('.grp .gh')).includes('Zirkel A · 3 Übungen'), 'Zirkel-Klammer fehlt'); await shot('07b-supersatz');
  await tap('[data-a=tab][data-p=home]'); await tap('[data-a=start]');
  // Übersicht im Kreis: Übung öffnen, Sätze ändern, überspringen, umsortieren
  // v2.12: Start führt wie in Kastel Sports direkt in die Übersicht – mit Fortschritt in Prozent
  await p.waitForSelector('.ring .rn'); ok(await p.$('.rc.pgc .pgr') && (await p.textContent('.wprog')).includes('0 % erledigt'), 'Fortschritt fehlt'); ok((await p.$$('.ring .rn')).length === await p.evaluate(() => FW.S().cur.items.length) && await p.evaluate(() => FW.S().cur.items.filter((i) => i.warm).length >= 2), 'Kreis unvollständig'); await shot('10a-uebersicht');
  await tap('.rn[data-i="4"]'); await tap('[data-a=wmod][data-k=sets][data-d="1"]'); await tap('[data-a=wmod][data-k=tgt][data-d="1"]'); await shot('10b-uebung-gross');
  const o0 = await p.evaluate(() => { const it = FW.S().cur.items[4]; return [it.sets.length, it.ex]; });
  await tap('[data-a=wsk]'); ok(await p.evaluate(() => FW.S().cur.items[4].skip === 1), 'nicht übersprungen'); await tap('[data-a=wsk]');
  await tap('.sh [data-a=wmv][data-d="-1"]'); ok(await p.evaluate((x) => FW.S().cur.items[3].ex === x, o0[1]), 'nicht umsortiert');
  await tap('[data-a=close]'); await tap('.rc');
  // Training: alles durchklicken
  let sets = 0, shots = 0, ovRest = 0;
  for (let i = 0; i < 80; i++) {
    if (await p.$('[data-a=wsave]')) break;
    if (await p.$('[data-a=rskip]:visible')) { if (shots === 1) { await shot('11-pause'); shots++; } await tap('[data-a=rskip]'); continue; }
    if (await p.$('[data-a=setdone]')) { if (!shots) { await shot('10-training'); shots++; } if (sets === 1) await tap('[data-a=stp][data-k=v][data-d="1"]'); await tap('[data-a=setdone]'); sets++; continue; }
    if (await p.$('[data-a=hstart]')) { if (shots < 4) { await tap('[data-a=hstart]'); await p.waitForTimeout(1300); await shot('12-timer'); shots = 4; await tap('[data-a=hstop]'); } else await tap('[data-a=hskip]'); sets++; continue; }
    if (await p.$('[data-a=wnext]')) { await tap('[data-a=wnext]'); continue; }
    // v2.12: nach jeder fertigen Übung zurück in der Übersicht (in der Pause mit Timer in der Mitte)
    if (await p.$('.rc.rp')) { if (!ovRest) { await shot('11b-uebersicht-pause'); ovRest = 1; } await tap('.rc.rp [data-a=wback]'); continue; }
    if (await p.$('.rc.pgc')) { await tap('.rc.pgc'); continue; }
    throw new Error('Training hängt');
  }
  ok(sets > 15, 'zu wenige Sätze: ' + sets);
  await p.evaluate(() => { FW.S().cur.start -= 52 * 60000; }); await tap('[data-a=rpe][data-v="7"]'); await p.fill('[data-c=note]', 'Lief gut'); await p.dispatchEvent('[data-c=note]', 'change'); await shot('13-fertig');
  await tap('[data-a=wsave]'); await shot('14-einheit');
  const s = await p.evaluate(() => FW.S().log[0]); ok(s && s.kcal > 150 && s.rpe === 7 && s.items.length >= 9 && s.items[0].warm && s.note === 'Lief gut', 'Einheit falsch: ' + JSON.stringify(s && [s.kcal, s.rpe]));
  ok(await p.evaluate(() => FW.S().plans[0].next === 1 && !FW.S().cur), 'nächster Tag nicht gesetzt');
  // zweite Einheit (älter) für die Kurven, dann Auswertung
  await p.evaluate(() => { const S = FW.S(), a = JSON.parse(JSON.stringify(S.log[0])); for (let k = 1; k <= 5; k++) { const c = JSON.parse(JSON.stringify(a)); c.id = 'o' + k; c.date -= k * 4 * 864e5; c.kcal -= k * 12; c.dur -= k * 120; c.items.forEach((it) => it.sets.forEach((x) => x.v = Math.max(1, x.v - k))); S.log.unshift(c); } FW.go('stats'); });
  await shot('15-fortschritt'); await tap('.fxnav [data-p=skraft]'); await tap('.ex'); await shot('16-kurve'); await tap('[data-a=close]');
  await p.evaluate(() => FW.go('stats')); await tap('.fxrb [data-p=sdran]');
  // Training nachtragen (gestern, Vorlage = nächster Plan-Tag), Plan zählt nicht weiter
  await tap('.vhd [data-a=pastnew]'); ok(await p.evaluate(() => document.querySelectorAll('.item.past').length > 0), 'Nachtragen ohne Vorlage');
  await p.evaluate(() => { const e = document.querySelector('[data-c=pav][data-f=v]'); e.value = '9'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await shot('16b-nachtragen');
  await tap('[data-a=pasave]'); ok(await p.evaluate(() => { const S = FW.S(), x = S.log.find((q) => q.past); return S.log.length === 7 && x && x.items[0].sets[0].v === 9 && x.date < Date.now() - 36e5 && S.plans[0].next === 1 && S.log.every((q, i) => !i || S.log[i - 1].date <= q.date); }), 'Nachtragen falsch');
  await tap('[data-a=tab][data-p=plans]'); await tap('[data-a=go][data-p=lib]'); await tap('[data-a=go][data-p=skills]'); await tap('[data-a=skill][data-id=klimmzug]'); await shot('17-skills');
  await tap('.step span[data-id=front_lever]'); await shot('18-figur'); await tap('[data-a=close]');
  // v2.16: Fortschritt aus der alten Kastel-Sports-App dazunehmen (Sicherungs-Code), zweimal = nichts doppelt
  const n0 = await p.evaluate(() => FW.S().log.length), kc = JSON.stringify({ v: 1, profile: { kg: 80, cm: 182, age: 33, sex: 'm', act: 2 }, plans: [], log: [{ id: 'sks1', date: Date.UTC(2026, 9, 5, 17), name: 'Kastel A', plan: 'Alt', dur: 1500, rpe: 7, kcal: 180, items: [{ ex: 'klimmzug', sets: [{ v: 6, w: 0, done: 1 }] }] }], skills: { klimmzug: 1 }, checks: [] });
  await tap('[data-a=tab][data-p=profile]'); await p.fill('#kcode', kc); await tap('[data-a=kmerge]'); await p.fill('#kcode', kc); await tap('[data-a=kmerge]');
  ok(await p.evaluate((n) => FW.S().log.length === n + 1 && FW.S().log[0].name === 'Kastel A' && !!localStorage.getItem('formwerk.save.vor-uebernahme'), n0), 'Kastel-Übernahme falsch');
  await tap('[data-a=tab][data-p=plans]');
  // eigene Übung
  await tap('[data-a=go][data-p=lib]'); await tap('[data-a=newex]'); await p.fill('#nx_n', 'Sandsack tragen'); await tap('[data-a=saveex]'); ok(await p.evaluate(() => FW.S().custom.length === 0), 'eigene Übung ohne Muskel gespeichert'); await tap('[data-a=nxmus][data-k=unterarm]'); await tap('[data-a=saveex]');
  ok(await p.evaluate(() => FW.S().custom.length === 1), 'eigene Übung fehlt');
  // Neuladen behält alles
  await p.reload(); ok(await p.evaluate(() => FW.S().log.length === 8 && FW.S().plans.length === 1), 'Speichern klappt nicht (6 eigene + 1 nachgetragen + 1 aus Kastel)');
  ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
  console.log('e2e ok ·', sets, 'Sätze ·', s.kcal, 'kcal'); await b.close();
})().catch((e) => { console.error('e2e FEHLER:', e.message); process.exit(1); });
