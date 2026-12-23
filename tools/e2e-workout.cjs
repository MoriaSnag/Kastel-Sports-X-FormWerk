// node tools/e2e-workout.cjs [Bildordner] – v2.36: Takt/Timer je Übung an/aus, Übungen im laufenden Training tauschen und hinzufügen.
// Server: python3 -m http.server 8057 im Projektordner
const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: out ? 2 : 1 });
  p.setDefaultTimeout(6000); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const shot = async (n) => { if (out) { await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${n}.png` }); } };
  const tap = (s) => p.click(s), ok = (c, m) => { if (!c) throw new Error(m); }, st = (f, a) => p.evaluate(f, a), has = async (s) => !!(await p.$(s));
  await p.goto('http://localhost:8057/');
  await st(() => {
    const it = (ex, t, tgt, o) => ({ ex, t, sets: 3, tgt, w: 0, rest: 0, ...o });
    const S = { v: 1, onb: 1, profile: { kg: 80, warm: 0, easy: 1, cd: 0, set: 'studio', extra: [], lvl: 2 }, plans: [{ id: 'p1', name: 'Test', next: 0, days: [
      { name: 'A', items: [it('liegestuetz', 0, 10), it('mountain', 1, 30), it('plank', 1, 40), it('kniebeuge', 0, 12, { ss: 1 }), it('ausfallschritt', 0, 10), it('laufen', 1, 600, { sets: 1 })] },
      { name: 'B', items: [it('liegestuetz', 0, 8), it('mountain', 1, 45)] }] }], active: 'p1', log: [], custom: [], skills: {}, mods: {} };
    Object.assign(FW.S(), S); // beim Neuladen speichert die App diesen Stand selbst
  });
  await p.reload();
  const miss = await st(() => FW.S().plans[0].days[0].items.filter((x) => !FW.all().some((e) => e.id === x.ex)).map((x) => x.ex)); ok(!miss.length, 'unbekannte Übung im Test: ' + miss);
  await tap('[data-a=start]'); await tap('.rc');
  // Takt: aus → ein (mit Tempo) → aus, gemerkt und in allen Plan-Tagen
  ok(await has('footer [data-a=setdone]') && await has('.gd [data-a=wguide]'), 'Takt-Schalter fehlt'); await shot('1-takt-aus');
  await tap('.gd [data-a=wguide][data-v="1"]'); ok(await has('footer [data-a=pstart]'), 'Takt nicht an');
  await p.selectOption('[data-c=wtempo]', '3-1-1'); ok((await p.textContent('footer [data-a=pstart]')).includes('3-1-1'), 'Tempo nicht übernommen'); await shot('2-takt-ein');
  ok(await st(() => FW.S().plans[0].days.every((d) => d.items[0].tempo === '3-1-1') && FW.S().count.liegestuetz.tempo === '3-1-1'), 'Takt nicht gemerkt');
  await tap('[data-a=pstart]'); ok(await has('#pph') && !(await has('.gd')), 'Takt läuft nicht'); await tap('[data-a=pstop]');
  await tap('.gd [data-a=wguide][data-v="0"]'); ok(await has('footer [data-a=setdone]') && await st(() => !FW.S().plans[0].days[1].items[0].tempo), 'Takt nicht aus');
  await tap('.gd [data-a=wguide][data-v="1"]'); ok(await st(() => FW.S().cur.items[0].tempo === '3-1-1'), 'Tempo vergessen'); await tap('.gd [data-a=wguide][data-v="0"]');
  // Zeit-Übung: Timer aus, dann in Wiederholungen zählen und zurück
  await tap('.dots [data-i="1"]'); ok(await has('[data-a=hstart]'), 'Timer fehlt'); await shot('3-timer-ein');
  await tap('.gd [data-a=wguide][data-v="0"]'); ok(await has('footer [data-a=setdone]') && (await p.textContent('.stps')).includes('Sekunden'), 'Timer nicht aus'); await shot('4-timer-aus');
  await tap('[data-a=wunit]'); ok(await st(() => { const S = FW.S(); return S.cur.items[1].t === 0 && S.cur.items[1].tgt === 10 && S.cur.in.v === 10 && S.plans[0].days[1].items[1].t === 0; }), 'Zählweise nicht umgestellt');
  await tap('[data-a=wunit]'); ok(await st(() => { const S = FW.S(); return S.cur.items[1].tgt === 30 && S.plans[0].days[1].items[1].tgt === 45; }), 'Sekunden nicht zurück'); await tap('[data-a=wunit]');
  await tap('footer [data-a=setdone]'); ok(await st(() => FW.S().cur.items[1].sets[0].v === 10), 'Satz fehlt');
  ok(!(await has('[data-a=wunit]')), 'Zählweise trotz erledigtem Satz umstellbar');
  // Halteübung: keine Wiederholungen anbieten; Cardio in Minuten eintragen
  await tap('.dots [data-i="2"]'); ok(!(await has('[data-a=wunit]')), 'Plank in Wiederholungen angeboten');
  await tap('.dots [data-i="5"]'); await tap('.gd [data-a=wguide][data-v="0"]'); await tap('[data-a=stp][data-k=v][data-d="1"]'); ok(await st(() => FW.S().cur.in.v === 660), 'Minuten falsch');
  await p.fill('[data-c=win]', '12'); await p.dispatchEvent('[data-c=win]', 'change'); ok(await st(() => FW.S().cur.in.v === 720), 'Minuten-Eingabe falsch');
  // Tauschen: ähnliche Übung, nur heute; ein Satz ist schon erledigt
  await tap('.dots [data-i="1"]'); await tap('.wtit [data-a=wvars]'); await shot('5-tauschen');
  const id = await p.getAttribute('.sh [data-a=swap]', 'data-id'); await tap('.sh [data-a=swap]');
  ok(await st((x) => { const c = FW.S().cur; return c.items.length === 7 && c.items[1].ex === 'mountain' && c.items[1].sets.length === 1 && c.items[2].ex === x && c.i === 2 && c.items[2].sets.length === 2 && FW.S().plans[0].days[0].items[1].ex === 'mountain'; }, id), 'Tausch mit erledigtem Satz falsch');
  await tap('#toast.act'); ok(await st(() => FW.S().cur.items.length === 6 && FW.S().cur.items[1].sets.length === 3 && FW.S().cur.i === 1), 'Rückgängig falsch');
  // Supersatz: Tausch mitten in der Klammer lässt sie bestehen
  await tap('.dots [data-i="3"]'); await tap('footer [data-a=setdone]'); await tap('.dots [data-i="3"]'); await tap('.wtit [data-a=wvars]'); await tap('.sh [data-a=swap]');
  ok(await st(() => { const L = FW.S().cur.items; return L[3].ex === 'kniebeuge' && !L[3].ss && L[4].ss === 1 && L[5].ex === 'ausfallschritt'; }), 'Klammer kaputt'); await tap('#toast.act');
  // Aus der ganzen Bibliothek, auch im Plan
  await tap('[data-a=wov]'); await tap('.olist [data-a=wedit][data-i="0"]'); await shot('6-anpassen');
  await tap('.sh [data-a=wmod][data-k=tgt][data-d="1"]'); await tap('[data-a=wkeep]'); ok(await st(() => FW.S().plans[0].days[0].items[0].tgt === 11), 'Änderung nicht im Plan');
  await tap('.sh [data-a=wvars]'); await tap('[data-a=swperm][data-v="1"]'); await tap('[data-a=wlib]'); await p.fill('[data-c=q]', 'dips'); await tap('#liblist .ex'); await shot('7-bibliothek'); await tap('[data-a=pickex]');
  ok(await st(() => { const S = FW.S(); return S.cur.items[0].ex !== 'liegestuetz' && S.plans[0].days[0].items[0].ex === S.cur.items[0].ex && FW.U().page === 'wover'; }), 'Bibliotheks-Tausch falsch');
  // Hinzufügen nur für heute
  await tap('[data-a=wadd]'); await p.fill('[data-c=q]', 'plank'); await tap('#liblist .ex'); await tap('[data-a=pickex]'); ok(await st(() => FW.S().cur.items.length === 7 && FW.S().plans[0].days[0].items.length === 6), 'Hinzufügen falsch'); await shot('8-uebersicht');
  // Plan-Seite zeigt beide Schalter, auch im Einsteiger-Modus; Speichern der Einheit klappt
  await tap('[data-a=wend]'); await tap('[data-a=wsave]'); ok(await st(() => FW.S().log.length === 1 && !FW.S().cur), 'Einheit nicht gespeichert');
  await st(() => FW.go('plan', { id: 'p1', day: 0 })); ok(await has('[data-c=tempo]') && await has('[data-c=pman]'), 'Schalter im Plan fehlen'); await shot('9-plan');
  await tap('[data-a=tab][data-p=stats]'); await p.waitForTimeout(300);
  ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | ')); console.log('e2e-workout ok'); await b.close();
})().catch((e) => { console.error('e2e-workout FEHLER:', e.message); process.exit(1); });
