// node tools/icon.cjs – erzeugt die App-Symbole (Kastel Sports: „KS“)
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const s of [180, 192, 512]) { await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;background:#0a0a0a"><svg width="${s}" height="${s}" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc8a"/><stop offset="1" stop-color="#b8902b"/></linearGradient></defs><rect width="100" height="100" fill="#0a0a0a"/><rect x="13" y="13" width="74" height="74" rx="19" fill="#12110d" stroke="url(#g)" stroke-width="2.5"/><text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-family="Inter, Helvetica, Arial, sans-serif" font-weight="900" font-size="38" letter-spacing="-1.5" fill="url(#g)">KS</text></svg>`);
    await p.screenshot({ path: path.join(__dirname, '..', `icon-${s}.png`) }); }
  await b.close(); })();
