// node tools/baukasten.cjs – Prüft, dass Baukasten-Ansichten und 3D-Figur dasselbe zeigen.
// Für jede Bibliotheks-Bewegung als Vorlage und für zufällig verstellte Haltungen werden die Gelenke des
// Baukastens (joints3) mit den Knochen der 3D-Figur verglichen (Schulter, Ellbogen, Handgelenk, Hüfte, Knie, Knöchel; beide Seiten).
// Server: python3 -m http.server 8057
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:8057/'); await p.waitForFunction(() => window.FW && import('/js/body.js').then((m) => m.bodyState().ready), null, { timeout: 30000 });
  const res = await p.evaluate(async () => {
    const BD = await import('/js/body.js'), ED = await import('/js/editor.js'), AN = await import('/js/anim.js');
    const B = BD._dbg.B(), U = B.U, fz = B.fz, near = B.near, far = B.far;
    const W = (q) => [q[2] * U, (90 - q[1]) * U, (q[0] - 50) * U * fz];
    const bone = (n) => { const v = B.bones[n].getWorldPosition(new B.bones[n].position.constructor()); return [v.x, v.y, v.z]; };
    const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    let n = 0, worst = 0, where = '';
    const check = (m, tag) => {
      for (const [key, t] of [['a', 0], ['b', 1]]) {
        BD._dbg.shoot({ id: '_chk' + n, m: 'ganz', anim: JSON.parse(JSON.stringify(m)) }, t, 200, 200);
        const J = ED.joints3(m, m[key]);
        const pairs = [['upperarm_' + near, J.e.root], ['lowerarm_' + near, J.e.j], ['hand_' + near, J.e.e], ['upperarm_' + far, J.e2.root], ['lowerarm_' + far, J.e2.j], ['hand_' + far, J.e2.e],
          ['thigh_' + near, J.k.root], ['calf_' + near, J.k.j], ['foot_' + near, J.k.e], ['thigh_' + far, J.k2.root], ['calf_' + far, J.k2.j], ['foot_' + far, J.k2.e]];
        for (const [bn, q] of pairs) { const d = dist(bone(bn), W(q)); n++; if (d > worst) { worst = d; where = tag + ' ' + key + ' ' + bn; } }
      }
    };
    // 1) jede Bibliotheks-Bewegung als Vorlage
    for (const k of AN.moveKeys()) check(ED.fromMove(AN.moveByKey(k)), k);
    // 2) zufällig verstellte Haltungen (Hände/Füße/Ellbogen/Knie in alle Richtungen, getrennte Seiten, Boden an/aus)
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 60; i++) {
      const m = ED.fromMove(AN.moveByKey(AN.moveKeys()[i % 40]));
      for (const P of [m.a, m.b]) {
        P.ha = [P.s[0] + (rnd() - 0.5) * 40, P.s[1] + (rnd() - 0.5) * 40, rnd() * 0.8 - 0.1]; P.ha2 = [P.s[0] + (rnd() - 0.5) * 40, P.s[1] + (rnd() - 0.5) * 40, rnd() * 0.8 - 0.1];
        P.f = [P.h[0] + (rnd() - 0.5) * 50, P.h[1] + rnd() * 40, rnd() * 0.5]; P.f2 = [P.h[0] + (rnd() - 0.5) * 50, P.h[1] + rnd() * 40, rnd() * 0.5];
        for (const j of ['e', 'e2', 'k', 'k2']) P[j] = [P.h[0] + (rnd() - 0.5) * 60, P.h[1] + (rnd() - 0.5) * 60, rnd() * 0.6 - 0.1];
      }
      if (i % 2) m.p = m.p.filter((x) => x[0] !== 'floor');
      const fixed = ED.fromMove(m); check(fixed, 'zufall' + i);
    }
    return { n, worst, where };
  });
  console.log(`Baukasten ↔ 3D: ${res.n} Gelenke verglichen, größte Abweichung ${(res.worst * 100).toFixed(2)} cm (${res.where})`);
  if (errs.length) console.log('Fehler:', errs);
  await b.close();
  if (res.worst > 0.02 || errs.length) process.exit(1);
})();
