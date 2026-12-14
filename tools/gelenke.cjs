// node tools/gelenke.cjs [keys=a,b] – prüft alle Bewegungen auf unnatürliche Gelenkstellungen (siehe tools/gelenke.html).
// Server: python3 -m http.server 8057 im Projektordner.
const { chromium } = require('playwright');
const INV = ['legpress', 'bridge1', 'revcrunch', 'vup', 'fig4', 'supham', 'happybaby', 'hs', 'hswall', 'hspu', 'wallwalk', 'skincat', 't2b', 'dragon', 'legraise', 'vsit', 'wiper', 'muneg', 'mu', 'bl', 'bltuck', 'fl', 'flone', 'fladv', 'fltuck', 'hlegraise', 'kneeraise'];
(async () => {
  const arg = process.argv.slice(2).find((a) => a.startsWith('keys=')), extra = process.argv.slice(2).find((a) => a.startsWith('inv='));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
  await p.goto(`http://localhost:8057/tools/gelenke.html?inv=${INV.join(',')}${extra ? ',' + extra.slice(4) : ''}${arg ? '&' + arg : ''}`);
  await p.waitForFunction(() => window.ergebnis, null, { timeout: 300000 });
  const r = await p.evaluate(() => window.ergebnis);
  for (const x of r) console.log(`${x.k} [${x.ex.join(' ')}]\n  ${x.prob.join('\n  ')}`);
  console.log(`\n${r.length} Bewegungen mit Auffälligkeiten`);
  await b.close(); process.exitCode = r.length ? 1 : 0;
})();
