// Ernährung ohne DOM: Lebensmittel, Bedarf, Tagesplan. Alle Nährwerte je 100 g.
// [id, Name, kcal, Eiweiß, Kohlenhydrate, Fett, übliche Portion in g, Stück-Gewicht (optional)]
const F = [
  ['hafer', 'Haferflocken', 372, 13.5, 58.7, 7, 60], ['reis', 'Reis (gekocht)', 130, 2.7, 28, 0.3, 200], ['nudeln', 'Nudeln (gekocht)', 158, 5.8, 30.9, 0.9, 220],
  ['vnudeln', 'Vollkornnudeln (gekocht)', 149, 5.8, 28, 1.1, 220], ['kartoffel', 'Kartoffeln (gekocht)', 77, 2, 17, 0.1, 250], ['suesskart', 'Süßkartoffel (gebacken)', 90, 2, 20.7, 0.2, 250],
  ['vollkornbrot', 'Vollkornbrot', 220, 7.5, 41, 1.5, 100, 50], ['broetchen', 'Brötchen', 270, 9, 53, 1.8, 60, 60], ['toast', 'Toastbrot', 265, 8.5, 49, 3.5, 50, 25],
  ['wrap', 'Weizen-Tortilla', 310, 8.5, 52, 7, 65, 65], ['muesli', 'Müsli (ungesüßt)', 360, 11, 60, 7, 60], ['cornflakes', 'Cornflakes', 378, 7, 84, 0.9, 40],
  ['couscous', 'Couscous (gekocht)', 112, 3.8, 23, 0.2, 200], ['linsen', 'Linsen (gekocht)', 116, 9, 20, 0.4, 200], ['kichererbsen', 'Kichererbsen (Dose)', 130, 7, 17, 2.5, 150],
  ['bohnen', 'Kidneybohnen (Dose)', 105, 7.5, 13, 0.6, 150], ['haehnchen', 'Hähnchenbrust (gebraten)', 165, 31, 0, 3.6, 150], ['pute', 'Putenbrust', 110, 24, 0, 1.5, 150],
  ['rinderhack', 'Rinderhack (gebraten)', 250, 26, 0, 16, 150], ['tatar', 'Rinderhack mager / Tatar', 130, 21, 0, 5, 150], ['steak', 'Rindersteak', 190, 27, 0, 9, 200],
  ['lachs', 'Lachs', 208, 20, 0, 13, 150], ['thunfisch', 'Thunfisch (eigener Saft)', 110, 25, 0, 1, 130], ['ei', 'Ei', 155, 13, 1.1, 11, 120, 60],
  ['magerquark', 'Magerquark', 67, 12, 4, 0.2, 250], ['skyr', 'Skyr natur', 63, 11, 4, 0.2, 200], ['joghurt', 'Naturjoghurt 3,5 %', 66, 4, 5, 3.5, 200],
  ['grjoghurt', 'Griechischer Joghurt', 120, 6, 4, 10, 200], ['milch', 'Milch 1,5 %', 47, 3.4, 4.9, 1.5, 250], ['vollmilch', 'Vollmilch 3,5 %', 65, 3.4, 4.8, 3.6, 300],
  ['kaese', 'Gouda', 356, 25, 0, 28, 30], ['mozzarella', 'Mozzarella', 250, 18, 1, 19, 125], ['huettenkaese', 'Hüttenkäse', 98, 12, 3, 4.3, 200],
  ['feta', 'Feta', 265, 16, 1, 22, 50], ['whey', 'Proteinpulver (Whey)', 380, 78, 7, 5, 30], ['tofu', 'Tofu', 125, 13, 2, 7.5, 150],
  ['banane', 'Banane', 93, 1.1, 21, 0.2, 120, 120], ['apfel', 'Apfel', 54, 0.3, 12, 0.2, 150, 150], ['beeren', 'Beeren (gemischt)', 45, 0.9, 8, 0.4, 125],
  ['orange', 'Orange', 47, 1, 9, 0.2, 150, 150], ['trauben', 'Weintrauben', 70, 0.7, 16, 0.3, 125], ['datteln', 'Datteln', 290, 2, 66, 0.5, 30],
  ['brokkoli', 'Brokkoli', 34, 3, 3, 0.4, 200], ['gemuese', 'Gemüsemix', 45, 2.5, 6, 0.5, 200], ['salat', 'Blattsalat', 15, 1.3, 1.5, 0.2, 80],
  ['tomate', 'Tomate', 18, 0.9, 2.6, 0.2, 120], ['gurke', 'Gurke', 13, 0.6, 1.8, 0.2, 100], ['paprika', 'Paprika', 31, 1, 6, 0.3, 120],
  ['spinat', 'Spinat', 23, 2.9, 1.1, 0.4, 150], ['avocado', 'Avocado', 160, 2, 1, 15, 80], ['oliven', 'Olivenöl', 884, 0, 0, 100, 10],
  ['butter', 'Butter', 740, 0.7, 0.6, 82, 10], ['erdnussmus', 'Erdnussmus', 600, 26, 12, 50, 20], ['nuesse', 'Nüsse (gemischt)', 620, 18, 9, 55, 30],
  ['mandeln', 'Mandeln', 600, 21, 5, 53, 30], ['honig', 'Honig', 304, 0.3, 82, 0, 15], ['marmelade', 'Marmelade', 250, 0.4, 60, 0.1, 20],
  ['schoko', 'Schokolade (Vollmilch)', 535, 7.5, 57, 30, 25], ['dschoko', 'Zartbitterschokolade', 546, 5, 46, 31, 20], ['tomatensauce', 'Tomatensauce', 60, 1.5, 8, 2, 150],
  ['pesto', 'Pesto', 450, 5, 5, 45, 25], ['hummus', 'Hummus', 240, 7, 12, 17, 50], ['pizza', 'Pizza Margherita', 250, 10, 30, 9, 350],
  ['burger', 'Burger (Rind)', 255, 13, 24, 12, 220], ['pommes', 'Pommes frites', 290, 3.4, 37, 14, 150], ['doener', 'Döner', 215, 12, 20, 9.5, 350],
  ['eis', 'Eiscreme', 207, 3.5, 24, 11, 100], ['riegel', 'Proteinriegel', 370, 33, 30, 13, 55, 55], ['reiswaffel', 'Reiswaffel', 385, 8, 82, 3, 20, 10],
  ['saft', 'Orangensaft', 45, 0.7, 9, 0.2, 250], ['cola', 'Cola', 42, 0, 10.6, 0, 330], ['schinken', 'Kochschinken', 110, 20, 1, 3, 40],
  ['frischkaese', 'Frischkäse', 250, 5.5, 3, 24, 30], ['lachsr', 'Räucherlachs', 180, 22, 0, 10, 60], ['garnelen', 'Garnelen', 90, 19, 0.5, 1.2, 150],
  ['sojadrink', 'Sojadrink', 40, 3.3, 2.5, 1.8, 250], ['sojajoghurt', 'Sojajoghurt natur', 50, 4, 2, 2.3, 200], ['vprotein', 'Proteinpulver (vegan)', 375, 75, 6, 6, 30],
];
/** Was der Tagesplan weglassen kann: Schlüssel → Name + Lebensmittel. */
export const EXCL = {
  fleisch: ['Kein Fleisch', ['haehnchen', 'pute', 'rinderhack', 'tatar', 'steak', 'schinken', 'burger', 'doener']],
  fisch: ['Kein Fisch', ['lachs', 'thunfisch', 'lachsr', 'garnelen']],
  milch: ['Keine Milchprodukte', ['magerquark', 'skyr', 'joghurt', 'grjoghurt', 'milch', 'vollmilch', 'kaese', 'mozzarella', 'huettenkaese', 'feta', 'whey', 'butter', 'schoko', 'eis', 'pizza', 'pesto', 'frischkaese', 'riegel']],
  ei: ['Keine Eier', ['ei']],
  nuss: ['Keine Nüsse', ['erdnussmus', 'nuesse', 'mandeln', 'pesto', 'muesli']],
};
export const FOODS = F.map(([id, n, k, p, c, f, por, u]) => ({ id, n, k, p, c, f, por, u }));
export const FBY = Object.fromEntries(FOODS.map((x) => [x.id, x]));

export const SLOTS = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks'];
// Ziele: d = Anteil vom Bedarf, pk = Eiweiß g je kg, fp = Fett-Anteil der Kalorien
export const NGOALS = {
  cut: { n: 'Abnehmen', i: '🔥', t: 'Fett verlieren, Muskeln halten', d: -0.2, pk: 2.2, fp: 0.25 },
  hold: { n: 'Halten', i: '⚖️', t: 'Gewicht halten, Körper formen', d: 0, pk: 1.8, fp: 0.28 },
  lean: { n: 'Lean Bulk', i: '💪', t: 'Sauber aufbauen, wenig Fett', d: 0.1, pk: 2, fp: 0.25 },
  bulk: { n: 'Bulk', i: '🦍', t: 'Maximal aufbauen – Hauptsache viel', d: 0.25, pk: 1.8, fp: 0.3 },
};
export const ACTS = [[1.3, 'Wenig – Büro, kaum Sport'], [1.45, 'Leicht – 1–3 × Training'], [1.6, 'Aktiv – 3–5 × Training'], [1.75, 'Sehr aktiv – täglich Sport'], [1.9, 'Extrem – körperliche Arbeit + Sport']];

/** Bedarf nach Mifflin-St Jeor. n = { goal, sex, age, cm, act }, kg = Körpergewicht. Schätzwerte, keine medizinische Vorgabe. */
export function needs(n, kg) {
  const g = NGOALS[n.goal] || NGOALS.hold, f = n.sex === 'f';
  const bmr = Math.round(10 * kg + 6.25 * (n.cm || 178) - 5 * (n.age || 28) + (f ? -161 : 5)), tdee = Math.round(bmr * (n.act || 1.45));
  const kcal = Math.max(f ? 1200 : 1500, Math.round((tdee * (1 + g.d) + (n.adj || 0)) / 10) * 10); // n.adj = übernommene Anpassung
  const p = Math.round(g.pk * kg), fat = Math.round(kcal * g.fp / 9), c = Math.max(0, Math.round((kcal - p * 4 - fat * 9) / 4));
  return { bmr, tdee, kcal, p, c, f: fat, wk: Math.round((kcal - tdee) * 7 / 7700 * 100) / 100 };
}

/** Nährwerte eines Eintrags { g, k, p, c, f } bzw. Summe einer Liste. */
export const val = (e) => ({ k: e.k * e.g / 100, p: e.p * e.g / 100, c: e.c * e.g / 100, f: e.f * e.g / 100 });
export function sum(list) { const s = { k: 0, p: 0, c: 0, f: 0 }; for (const e of list || []) { const v = val(e); s.k += v.k; s.p += v.p; s.c += v.c; s.f += v.f; } return s; }
export const dayKey = (ts = Date.now()) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// Gerichte je Mahlzeit: [Name, [[Lebensmittel, g], …], nur für diese Ziele (optional)]
const M = [
  [ // Frühstück
    ['Haferflocken mit Banane und Quark', [['hafer', 60], ['banane', 120], ['magerquark', 200], ['beeren', 80]]],
    ['Rührei auf Vollkornbrot', [['ei', 180], ['vollkornbrot', 100], ['tomate', 120], ['butter', 5]]],
    ['Skyr-Bowl mit Müsli und Beeren', [['skyr', 300], ['muesli', 50], ['beeren', 125], ['honig', 10]]],
    ['Protein-Porridge', [['hafer', 70], ['milch', 250], ['whey', 30], ['apfel', 150]]],
    ['Erdnuss-Bananen-Toast mit Shake', [['toast', 100], ['erdnussmus', 40], ['banane', 120], ['vollmilch', 300], ['whey', 30]], ['lean', 'bulk']],
    ['Porridge mit Sojadrink und Erdnussmus', [['hafer', 70], ['sojadrink', 250], ['banane', 120], ['erdnussmus', 20]]],
    ['Sojajoghurt-Bowl mit Hafer und Beeren', [['sojajoghurt', 300], ['hafer', 50], ['beeren', 125], ['datteln', 30]]],
    ['Vollkornbrot mit Hummus und Tofu', [['vollkornbrot', 120], ['hummus', 60], ['tofu', 100], ['tomate', 120]]],
    ['Brötchen mit Ei, Käse und Schinken', [['broetchen', 120], ['ei', 120], ['kaese', 40], ['schinken', 40], ['butter', 10]], ['hold', 'lean', 'bulk']],
  ],
  [ // Mittag
    ['Hähnchen mit Reis und Brokkoli', [['haehnchen', 180], ['reis', 220], ['brokkoli', 200], ['oliven', 8]]],
    ['Nudeln Bolognese', [['vnudeln', 250], ['tatar', 150], ['tomatensauce', 180], ['kaese', 20]]],
    ['Lachs mit Kartoffeln und Spinat', [['lachs', 150], ['kartoffel', 300], ['spinat', 150], ['oliven', 5]]],
    ['Puten-Wrap mit Salat', [['wrap', 130], ['pute', 150], ['salat', 80], ['paprika', 100], ['hummus', 40]]],
    ['Linsen-Bowl mit Feta', [['linsen', 250], ['reis', 150], ['feta', 60], ['gemuese', 200], ['oliven', 8]]],
    ['Kichererbsen-Curry mit Reis', [['kichererbsen', 200], ['reis', 200], ['spinat', 150], ['tomatensauce', 150], ['oliven', 5]]],
    ['Bohnen-Linsen-Chili mit Reis', [['bohnen', 200], ['linsen', 150], ['tomatensauce', 150], ['reis', 200]]],
    ['Linsen-Bolognese mit Vollkornnudeln', [['vnudeln', 250], ['linsen', 200], ['tomatensauce', 180], ['oliven', 5]]],
    ['Burger mit Pommes', [['burger', 250], ['pommes', 180], ['cola', 330]], ['bulk']],
    ['Chili con Carne mit Reis', [['rinderhack', 150], ['bohnen', 150], ['tomatensauce', 150], ['reis', 220]], ['hold', 'lean', 'bulk']],
  ],
  [ // Abend
    ['Steak mit Süßkartoffel und Gemüse', [['steak', 200], ['suesskart', 250], ['gemuese', 200], ['oliven', 6]]],
    ['Thunfisch-Salat mit Ei und Brot', [['thunfisch', 150], ['ei', 120], ['salat', 100], ['tomate', 120], ['gurke', 100], ['vollkornbrot', 80], ['oliven', 8]]],
    ['Tofu-Gemüse-Pfanne mit Reis', [['tofu', 200], ['gemuese', 250], ['reis', 200], ['oliven', 8]]],
    ['Garnelen-Nudeln mit Pesto', [['garnelen', 150], ['nudeln', 250], ['pesto', 25], ['tomate', 120]]],
    ['Hüttenkäse-Brote mit Räucherlachs', [['vollkornbrot', 120], ['huettenkaese', 200], ['lachsr', 80], ['gurke', 100]]],
    ['Tofu-Rührei auf Brot mit Avocado', [['tofu', 200], ['vollkornbrot', 100], ['avocado', 80], ['tomate', 120]]],
    ['Couscous-Salat mit Kichererbsen', [['couscous', 250], ['kichererbsen', 150], ['paprika', 120], ['gurke', 100], ['oliven', 8]]],
    ['Ofenkartoffel mit Kräuterquark und Ei', [['kartoffel', 350], ['magerquark', 200], ['ei', 120], ['salat', 80]]],
    ['Pizza mit Hähnchen', [['pizza', 400], ['haehnchen', 100]], ['bulk']],
    ['Hähnchen-Couscous mit Feta', [['haehnchen', 170], ['couscous', 250], ['feta', 50], ['paprika', 120]]],
  ],
  [ // Snacks
    ['Magerquark mit Beeren und Nüssen', [['magerquark', 250], ['beeren', 100], ['nuesse', 20]]],
    ['Proteinshake und Banane', [['whey', 30], ['milch', 300], ['banane', 120]]],
    ['Apfel mit Erdnussmus', [['apfel', 150], ['erdnussmus', 25], ['skyr', 150]]],
    ['Reiswaffeln mit Hüttenkäse', [['reiswaffel', 30], ['huettenkaese', 200], ['gurke', 100]]],
    ['Mass-Shake: Milch, Hafer, Erdnussmus', [['vollmilch', 400], ['hafer', 60], ['erdnussmus', 30], ['banane', 120], ['whey', 30]], ['lean', 'bulk']],
    ['Sojajoghurt mit Beeren und Datteln', [['sojajoghurt', 300], ['beeren', 125], ['datteln', 30]]],
    ['Hummus mit Gemüse und Reiswaffeln', [['hummus', 60], ['paprika', 120], ['gurke', 100], ['reiswaffel', 30]]],
    ['Veganer Shake mit Banane', [['vprotein', 30], ['sojadrink', 300], ['banane', 120]]],
    ['Schoko, Eis und Nüsse', [['schoko', 50], ['eis', 150], ['nuesse', 30]], ['bulk']],
  ],
];
const SHARE = { cut: [0.25, 0.35, 0.3, 0.1], hold: [0.25, 0.35, 0.28, 0.12], lean: [0.24, 0.32, 0.28, 0.16], bulk: [0.22, 0.3, 0.28, 0.2] };
const meal = (slot, pick, kcal) => {
  const [n, its] = pick, base = sum(its.map(([id, g]) => ({ ...FBY[id], g }))).k, fac = Math.min(2.6, Math.max(0.45, kcal / base));
  return { slot, n, items: its.map(([id, g]) => { const fd = FBY[id], step = fd.u || 5; return { id, n: fd.n, k: fd.k, p: fd.p, c: fd.c, f: fd.f, u: fd.u, g: Math.max(step, Math.round(g * fac / step) * step) }; }) };
};
/** Tagesplan: vier Mahlzeiten, Portionen auf Kalorien UND Eiweiß gerechnet. seed wählt die Gerichte,
 *  opt.ex = Schlüssel aus EXCL (weglassen), opt.sw[slot] = wie oft das Gericht getauscht wurde. */
export function dayPlan(need, goal, seed = 0, opt = {}) {
  const sh = SHARE[goal] || SHARE.hold, ban = new Set((opt.ex || []).flatMap((k) => (EXCL[k] || [0, []])[1])), sw = opt.sw || [], bo = new Set(opt.boost || []);
  const meals = M.map((opts, s) => {
    const g = opts.filter((o) => !o[2] || o[2].includes(goal)), ok = g.filter((o) => !o[1].some(([id]) => ban.has(id))), use = ok.length ? ok : g;
    // auffällige Blutwerte: Gerichte mit passenden Lebensmitteln zuerst, Tauschen geht danach durch alle
    const top = bo.size ? use.filter((o) => o[1].some(([id]) => bo.has(id))) : [], L = top.length ? top.concat(use.filter((o) => !top.includes(o))) : use;
    return meal(s, L[((seed * (s + 2) + s * 3 + seed) % (top.length || L.length) + (sw[s] || 0)) % L.length], need.kcal * sh[s]);
  });
  const all = () => meals.flatMap((m) => m.items), isP = (it) => it.p * 4 / it.k >= 0.35, powder = ban.has('whey') ? 'vprotein' : 'whey';
  const scale = (its, fx) => { for (const it of its) { const st = it.u || 5; it.g = Math.max(st, Math.round(it.g * fx / st) * st); } };
  let tot = sum(all());
  for (let n = 0; n < 8; n++) {
    const dp = tot.p / need.p, dk = tot.k / need.kcal; if (Math.abs(dp - 1) < 0.06 && Math.abs(dk - 1) < 0.04) break;
    const P = all().filter(isP), R = all().filter((it) => !isP(it));
    if (Math.abs(dp - 1) >= 0.06 && P.length) scale(P, Math.min(1.35, Math.max(0.7, 1 / dp)));
    const kp = sum(P).k, kr = sum(R).k; if (kr > 0) scale(R, Math.min(1.6, Math.max(0.5, (need.kcal - kp) / kr)));
    tot = sum(all());
  }
  if (tot.p < need.p * 0.9) { // reicht das Essen nicht, hilft ein Shake – dafür etwas weniger vom Rest
    const g = Math.min(60, Math.round((need.p - tot.p) / 0.76 / 5) * 5), w = FBY[powder];
    if (g >= 10) { meals[3].items.push({ id: powder, n: w.n, k: w.k, p: w.p, c: w.c, f: w.f, g }); const R = all().filter((it) => !isP(it)), kr = sum(R).k; if (kr > 0) scale(R, Math.max(0.6, (need.kcal - (sum(all()).k - kr)) / kr)); tot = sum(all()); }
  }
  return { meals, tot };
}
/** Rezept aus Zutaten: Nährwerte je 100 g des fertigen Gerichts, u = Gramm je Portion. */
export function recipe(name, items, portions = 1) {
  const g = items.reduce((a, x) => a + x.g, 0), t = sum(items); if (!(g > 0)) return null;
  const r = (v) => Math.round(v / g * 1000) / 10, u = Math.max(1, Math.round(g / Math.max(1, portions)));
  return { id: 'rz' + Date.now().toString(36), n: name, k: Math.round(t.k / g * 100), p: r(t.p), c: r(t.c), f: r(t.f), por: u, u, rz: 1 };
}
/** Regale der Einkaufsliste; was nirgends steht, landet unter „Vorrat“. */
const SHOPCAT = [
  ['Obst & Gemüse', ['banane', 'apfel', 'beeren', 'orange', 'trauben', 'brokkoli', 'gemuese', 'salat', 'tomate', 'gurke', 'paprika', 'spinat', 'avocado', 'kartoffel', 'suesskart']],
  ['Fleisch & Fisch', ['haehnchen', 'pute', 'rinderhack', 'tatar', 'steak', 'schinken', 'lachs', 'thunfisch', 'lachsr', 'garnelen', 'burger', 'doener']],
  ['Kühlregal', ['ei', 'magerquark', 'skyr', 'joghurt', 'grjoghurt', 'milch', 'vollmilch', 'kaese', 'mozzarella', 'huettenkaese', 'feta', 'butter', 'frischkaese', 'tofu', 'hummus', 'sojadrink', 'sojajoghurt', 'eis', 'pizza', 'pommes']],
  ['Brot & Getreide', ['hafer', 'reis', 'nudeln', 'vnudeln', 'vollkornbrot', 'broetchen', 'toast', 'wrap', 'muesli', 'cornflakes', 'couscous', 'reiswaffel']],
];
/** Einkaufsliste für die Woche: alle Zutaten der Tagespläne zusammengezählt. sw = { Tag: [Tausch je Fach] }, base = seed-Versatz. */
export function shopList(need, goal, base = 0, opt = {}, days = [0, 1, 2, 3, 4, 5, 6]) {
  const tot = {};
  for (const di of days) for (const m of dayPlan(need, goal, di + base, { ex: opt.ex, sw: (opt.sw || {})[di] }).meals) for (const it of m.items) { const t = tot[it.id] = tot[it.id] || { id: it.id, n: it.n, g: 0, u: it.u }; t.g += it.g; }
  const left = new Set(Object.keys(tot)), out = [];
  for (const [cat, ids] of [...SHOPCAT, ['Vorrat', null]]) { const items = (ids || [...left]).filter((id) => left.has(id)).map((id) => (left.delete(id), tot[id])).sort((a, b) => a.n.localeCompare(b.n, 'de')); if (items.length) out.push({ cat, items }); }
  return out;
}
/** Einkaufsmenge lesbar: Stück, kg oder auf 10 g aufgerundet. */
export const buyAmount = (it) => it.u ? `${Math.ceil(it.g / it.u)} Stück` : it.g >= 1000 ? `${(Math.ceil(it.g / 100) / 10).toLocaleString('de-DE')} kg` : `${Math.ceil(it.g / 10) * 10} g`;
/** Wochenrückblick. d = { food, health, weights, log, need, goal }, mon = Tages-Schlüssel des Montags. */
export function weekReview(d, mon) {
  const t0 = new Date(mon + 'T00:00').getTime(), keys = [...Array(7)].map((_, i) => { const x = new Date(mon + 'T12:00'); x.setDate(x.getDate() + i); return dayKey(x.getTime()); }), t1 = new Date(keys[6] + 'T23:59:59').getTime();
  const sums = keys.map((k) => sum((d.food || {})[k])), eat = sums.map((s) => Math.round(s.k)), on = sums.filter((s) => s.k > 0), avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const hs = keys.map((k) => (d.health || {})[k]).filter(Boolean), pos = (f) => hs.map(f).filter((v) => v > 0), log = (d.log || []).filter((s) => s.date >= t0 && s.date <= t1);
  const ws = (d.weights || []).slice().sort((a, b) => a.d - b.d), before = ws.filter((w) => w.d < t0).pop(), inWk = ws.filter((w) => w.d >= t0 && w.d <= t1);
  const kg1 = inWk.length ? inWk[inWk.length - 1].kg : null, kg0 = before ? before.kg : inWk.length > 1 ? inWk[0].kg : null, dkg = kg0 != null && kg1 != null ? Math.round((kg1 - kg0) * 10) / 10 : null;
  const r = { keys, eat, nEat: on.length, kAvg: Math.round(avg(on.map((s) => s.k))), pAvg: Math.round(avg(on.map((s) => s.p))), wAvg: Math.round(avg(pos((h) => h.w))), slAvg: Math.round(avg(pos((h) => h.sl)) * 10) / 10, train: log.length, burn: Math.round(log.reduce((a, s) => a + (s.kcal || 0), 0)), kg1, dkg, verdict: null };
  const need = d.need, g = d.goal; if (!need) return r;
  const f = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toLocaleString('de-DE') + ' kg';
  if (dkg != null) {
    const ok = g === 'cut' ? dkg <= -0.1 : g === 'hold' ? Math.abs(dkg) <= 0.4 : dkg >= 0.1 && (g === 'bulk' || dkg <= 0.6);
    r.verdict = { ok, t: ok ? `Auf Kurs: ${f(dkg)} in dieser Woche.` : g === 'cut' ? `Gewicht ${f(dkg)} – wenn das zwei Wochen so bleibt, iss täglich etwa 150 kcal weniger.` : g === 'hold' ? `Gewicht ${f(dkg)} – ${dkg > 0 ? 'etwas weniger' : 'etwas mehr'} essen hält dich stabiler.` : dkg > 0.6 ? `Gewicht ${f(dkg)} – das ist schneller als nötig, etwa 150 kcal weniger reichen.` : `Gewicht ${f(dkg)} – wenn das zwei Wochen so bleibt, iss täglich etwa 150 kcal mehr.` };
  } else if (r.nEat >= 3) {
    const q = r.kAvg / need.kcal, ok = Math.abs(q - 1) <= 0.08;
    r.verdict = { ok, t: ok ? 'Kalorien im Ziel. Trag dein Gewicht ein, dann siehst du hier, ob es wirkt.' : q > 1 ? `Im Schnitt ${Math.round(r.kAvg - need.kcal)} kcal über deinem Ziel.` : `Im Schnitt ${Math.round(need.kcal - r.kAvg)} kcal unter deinem Ziel.` };
  } else r.verdict = { ok: null, t: 'Noch zu wenig Einträge – trag an mindestens 3 Tagen dein Essen ein.' };
  return r;
}
/** Vorschlag, das Kalorienziel anzupassen – aus dem Gewichtsverlauf über mindestens 10 Tage.
 *  d = { weights, food, goal, adjT }; null, wenn Daten fehlen, alles passt oder vor weniger als 14 Tagen entschieden wurde. */
export function suggest(d, now = Date.now()) {
  const D = 864e5, ws = (d.weights || []).slice().sort((a, b) => a.d - b.d), last = ws[ws.length - 1];
  if (!d.goal || !last || now - last.d > 4 * D || (d.adjT && now - d.adjT < 14 * D)) return null;
  const ref = ws.filter((w) => w.d <= last.d - 10 * D && w.d >= last.d - 24 * D).pop(); if (!ref) return null;
  let logged = 0; for (let t = ref.d; t <= last.d; t += D) if (sum((d.food || {})[dayKey(t)]).k > 0) logged++;
  if (logged < 6) return null;
  const rate = Math.round((last.kg - ref.kg) / ((last.d - ref.d) / (7 * D)) * 100) / 100, g = d.goal, f = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toLocaleString('de-DE') + ' kg pro Woche';
  const delta = g === 'cut' ? (rate > -0.1 ? -150 : rate < -1 ? 150 : 0) : g === 'hold' ? (rate > 0.3 ? -150 : rate < -0.3 ? 150 : 0) : rate < 0.05 ? 150 : rate > (g === 'bulk' ? 1 : 0.5) ? -150 : 0;
  if (!delta) return null;
  const why = g === 'cut' ? (delta < 0 ? (rate > 0 ? 'Dein Gewicht steigt' : 'Dein Gewicht geht kaum runter') : 'Du nimmst sehr schnell ab') : g === 'hold' ? (delta < 0 ? 'Dein Gewicht steigt' : 'Dein Gewicht sinkt') : delta > 0 ? (rate < 0 ? 'Dein Gewicht sinkt' : 'Dein Gewicht steigt kaum') : 'Du nimmst schneller zu als nötig';
  return { delta, rate, t: `${why} (${f(rate)}). Vorschlag: täglich ${Math.abs(delta)} kcal ${delta > 0 ? 'mehr' : 'weniger'}.` };
}
/** Abzeichen für Ernährung und Gesundheit. d = { food, health, need, wgoal, scans, recipes }. */
export function nbadges(d) {
  const days = Object.keys(d.food || {}).filter((k) => (d.food[k] || []).length).sort(), sums = days.map((k) => sum(d.food[k])), need = d.need;
  let best = days.length ? 1 : 0, run = 1; for (let i = 1; i < days.length; i++) { run = Math.round((new Date(days[i] + 'T12:00') - new Date(days[i - 1] + 'T12:00')) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); }
  const pd = need ? sums.filter((s) => s.p >= need.p * 0.95).length : 0, kd = need ? sums.filter((s) => Math.abs(s.k / need.kcal - 1) <= 0.1).length : 0;
  const hs = Object.values(d.health || {}), wd = hs.filter((h) => h.w >= (d.wgoal || 2500)).length, sd = hs.filter((h) => h.sl >= 7).length;
  const B = (id, i, n, t, got) => ({ id, i, n, d: t, got: !!got });
  return [B('e1', '🍎', 'Erster Bissen', 'Erstes Essen eingetragen', days.length >= 1), B('e7', '📒', 'Buchhalter', '7 Tage in Folge eingetragen', best >= 7), B('e30', '🗓', 'Monatsprotokoll', 'An 30 Tagen eingetragen', days.length >= 30),
    B('p5', '🥩', 'Eiweiß sitzt', 'An 5 Tagen das Eiweißziel erreicht', pd >= 5), B('p25', '🧱', 'Baumeister', 'An 25 Tagen das Eiweißziel erreicht', pd >= 25), B('kz7', '🎯', 'Punktlandung', 'An 7 Tagen die Kalorien getroffen (±10 %)', kd >= 7),
    B('wa7', '💧', 'Gut gewässert', 'An 7 Tagen das Wasserziel erreicht', wd >= 7), B('sl7', '😴', 'Ausgeschlafen', '7 Nächte mit mindestens 7 Stunden', sd >= 7), B('sc10', '📷', 'Scanner-Profi', '10 Produkte gescannt', (d.scans || 0) >= 10), B('rz1', '👨‍🍳', 'Küchenchef', 'Erstes eigenes Rezept', (d.recipes || 0) >= 1)];
}
/** Menge lesbar: „2 Stück (120 g)“ oder „150 g“. */
export const amount = (it) => it.u && it.g % it.u === 0 ? `${it.g / it.u} Stück (${it.g} g)` : `${it.g} g`;
/** Prüfziffer von EAN-8/EAN-13/UPC-A. */
export function eanOk(code) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false;
  const d = code.split('').map(Number), chk = d.pop(); let s = 0; d.reverse().forEach((x, i) => { s += x * (i % 2 ? 1 : 3); });
  return (10 - s % 10) % 10 === chk;
}
/** Antwort von Open Food Facts → Lebensmittel oder null (ohne Kalorienangabe unbrauchbar). */
export function fromOFF(p, code) {
  if (!p) return null; const nu = p.nutriments || {}, num = (v) => Math.max(0, Math.round((+v || 0) * 10) / 10);
  let k = +nu['energy-kcal_100g']; if (!(k >= 0) && nu.energy_100g >= 0) k = nu.energy_100g / 4.184;
  if (!(k >= 0)) return null;
  const name = [p.product_name_de || p.product_name || 'Unbenanntes Produkt', (p.brands || '').split(',')[0].trim()].filter(Boolean).join(' · ').slice(0, 60);
  return { id: 'ean' + (code || p.code || ''), n: name, k: Math.round(k), p: num(nu.proteins_100g), c: num(nu.carbohydrates_100g), f: num(nu.fat_100g), por: Math.round(+p.serving_quantity) || 100, code: code || p.code };
}

/** Schätzen ohne Waage: Handmaße passend zu den Nährwerten (geht so auch für gescannte Produkte). → [[Symbol, Name, Gramm]] */
export function handMeasures(f) {
  if (f.rz) return [];
  if (f.f >= 60) return [['👍', 'Daumenspitze', 5], ['🥄', 'Esslöffel', 12], ['🥄', '2 Esslöffel', 24]];
  if (f.f >= 40) return [['🤲', 'kleine Handvoll', 25], ['🤲', 'Handvoll', 40], ['🥄', 'Esslöffel', 15]];
  if (f.f >= 18 && f.p >= 12 && f.c < 10) return [['👍', 'Daumen', 30], ['👍', '2 Daumen', 60], ['✋', 'Handfläche', 100]];
  if ((f.p >= 15 && f.c < 12 && f.k < 300) || /tofu|tempeh|seitan/i.test(f.n)) return [['✋', 'halbe Handfläche', 60], ['✋', 'Handfläche', 120], ['✋', '2 Handflächen', 240]];
  if (f.k >= 280 && f.c >= 40) return [['🥄', 'Esslöffel', 12], ['🤲', 'Handvoll', 40], ['🤲', '2 Handvoll', 80]];
  if (f.k < 60) return [['✊', 'Faust', 150], ['✊', '2 Fäuste', 300], ['🥛', 'Glas', 250]];
  return [['✊', 'halbe Faust', 75], ['✊', 'Faust', 150], ['✊', '2 Fäuste', 300]];
}
