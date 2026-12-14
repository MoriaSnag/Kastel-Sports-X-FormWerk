// node formwerk/tools/icon.cjs – erzeugt die App-Symbole
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const s of [180, 192, 512]) { await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;background:#0d0f14"><svg width="${s}" height="${s}" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#ff7a2f"/></linearGradient></defs><rect width="100" height="100" fill="#0d0f14"/><rect x="12" y="12" width="76" height="76" rx="20" fill="url(#g)"/><g fill="none" stroke="#1b0d02" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M26 34H74"/><path d="M38 34V52L50 46L62 52V34"/><path d="M50 46V62"/><path d="M50 62L40 78M50 62L60 78"/></g><circle cx="50" cy="40" r="0" fill="#1b0d02"/></svg>`);
    await p.screenshot({ path: path.join(__dirname, '..', `icon-${s}.png`) }); }
  await b.close(); })();
