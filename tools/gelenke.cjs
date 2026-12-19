// node tools/gelenke.cjs [keys=a,b] – prüft alle Bewegungen auf unnatürliche Gelenkstellungen (siehe tools/gelenke.html).
// Server: python3 -m http.server 8057 im Projektordner.
const { chromium } = require('playwright');
const INV = ['legpress', 'bridge1', 'revcrunch', 'vup', 'fig4', 'supham', 'happybaby', 'hs', 'hswall', 'hspu', 'wallwalk', 'skincat', 't2b', 'dragon', 'legraise', 'vsit', 'wiper', 'muneg', 'mu', 'bl', 'bltuck', 'fl', 'flone', 'fladv', 'fltuck', 'hlegraise', 'kneeraise'];
// Ausnahmeliste: bekannte Auffälligkeiten mit Begründung. Der Lauf schlägt nur fehl, wenn eine Bewegung außerhalb dieser Liste auffällt.
const OFFEN = 'bekannt seit v2.22, noch offen (Fuß/Knie am Boden bzw. Bein-Streckung)';
// v2.32: neue Prüfungen Schwerpunkt/Kontakt (js/koerper.js). FLUG = gewollt in der Luft bzw. in Bewegung; LAGE = von der neuen Prüfung gefunden, Bewegung noch nicht nachgebessert
const FLUG = 'Sprung/Lauf: an Anfang oder Ende in der Luft bzw. in voller Bewegung – gewollt', LAGE = 'seit v2.32 bekannt (neue Schwerpunkt-/Kontakt-Prüfung), noch offen: ';
const AUSNAHME = { jump: FLUG, run: FLUG, sprint: FLUG, burpee: FLUG, skater: FLUG, frogjump: FLUG, tuckjump: FLUG, broadjump: FLUG, hop1: FLUG,
  nordic: 'Nordic Curl: die Füße sind festgehalten (Partner/Polster) – ohne das fiele der Körper nach vorn',
  pikehi: LAGE + 'Füße erreichen die Box nicht', sumo: LAGE + 'Füße schweben im breiten Stand', hipabd: LAGE + 'beide Füße heben ab', inch: LAGE + 'Hände erreichen am Ende den Boden nicht',
  bridgedb: LAGE + 'Schultern heben oben vom Boden ab', bridgehi: LAGE + 'Schultern heben oben vom Boden ab', dragon: LAGE + 'Schultern heben von der Bank ab', planche: LAGE + 'Schwerpunkt liegt hinter den Händen',
  kneepush: OFFEN, bridge_g: OFFEN, t2b: OFFEN, fladv: OFFEN, skincat: OFFEN, muneg: OFFEN, mu: OFFEN, cossack: OFFEN, bridge1: OFFEN, donkey: OFFEN, climber: OFFEN, hydrant: OFFEN, couch: OFFEN,
  hspuwall: 'Fehlalarm: Handstand an der Wand, Füße sind gewollt über dem Kopf',
  bl: 'Back Lever: die Schulter ist weit gestreckt – genau das ist die Übung', bltuck: 'Back Lever gehockt: wie Back Lever',
  crab: 'Stütz rücklings: Schulter am Anschlag (1° über der Meldegrenze)', sideplank: 'Seitstütz: Seitlage ist in der Seitenansicht nur angenähert',
  pltuck: 'Planche: Stütz auf flacher Hand mit stark geneigtem Unterarm', m9090sw: '90/90-Sitz: Hände stützen flach hinter dem Körper' };
(async () => {
  const arg = process.argv.slice(2).find((a) => a.startsWith('keys=')), extra = process.argv.slice(2).find((a) => a.startsWith('inv='));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
  await p.goto(`http://localhost:8057/tools/gelenke.html?inv=${INV.join(',')}${extra ? ',' + extra.slice(4) : ''}${arg ? '&' + arg : ''}`);
  await p.waitForFunction(() => window.ergebnis, null, { timeout: 300000 });
  const r = await p.evaluate(() => window.ergebnis);
  const neu = r.filter((x) => !AUSNAHME[x.k]), weg = arg ? [] : Object.keys(AUSNAHME).filter((k) => !r.some((x) => x.k === k));
  for (const x of r) console.log(`${x.k} [${x.ex.join(' ')}]${AUSNAHME[x.k] ? ' – Ausnahme: ' + AUSNAHME[x.k] : ' – NEU'}\n  ${x.prob.join('\n  ')}`);
  if (weg.length) console.log(`\nNicht mehr auffällig (aus der Ausnahmeliste streichen): ${weg.join(', ')}`);
  console.log(`\n${r.length} Bewegungen mit Auffälligkeiten, davon ${r.length - neu.length} in der Ausnahmeliste, ${neu.length} neu`);
  await b.close(); process.exitCode = neu.length ? 1 : 0;
})();
