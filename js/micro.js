// Ballaststoffe und Mikronährstoffe (ohne DOM). Ergänzt food.js, ohne dessen Tabelle zu ändern.
// Werte je 100 g, gerundete Richtwerte nach gängigen Nährwerttabellen (BLS/USDA) – eine Schätzung, keine Laboranalyse.
// [Ballaststoffe g, Vitamin C mg, Calcium mg, Eisen mg, Magnesium mg, Vitamin B12 µg]
const T = {
  hafer: [10, 0, 54, 4.7, 177, 0], reis: [0.4, 0, 10, 0.2, 12, 0], nudeln: [1.8, 0, 7, 0.5, 18, 0], vnudeln: [4, 0, 15, 1.4, 42, 0],
  kartoffel: [1.8, 13, 5, 0.3, 20, 0], suesskart: [3.3, 20, 38, 0.7, 27, 0], vollkornbrot: [7, 0, 30, 2.5, 75, 0], broetchen: [3, 0, 25, 1.2, 25, 0],
  toast: [2.5, 0, 50, 1, 20, 0], wrap: [2.5, 0, 60, 1.5, 20, 0], muesli: [8, 1, 50, 3.5, 100, 0], cornflakes: [3, 0, 5, 2, 15, 0],
  couscous: [1.4, 0, 8, 0.4, 8, 0], linsen: [7.9, 1.5, 19, 3.3, 36, 0], kichererbsen: [5, 0.5, 40, 1.5, 25, 0], bohnen: [6, 1, 35, 1.5, 30, 0],
  haehnchen: [0, 0, 15, 1, 29, 0.3], pute: [0, 0, 10, 0.7, 28, 0.4], rinderhack: [0, 0, 18, 2.6, 21, 2.6], tatar: [0, 0, 10, 2.5, 22, 2.5],
  steak: [0, 0, 12, 2.6, 25, 2], lachs: [0, 0, 12, 0.5, 30, 3.2], thunfisch: [0, 0, 12, 1.3, 30, 2.5], ei: [0, 0, 56, 1.8, 12, 1.1],
  magerquark: [0, 0, 90, 0.1, 11, 1], skyr: [0, 0, 150, 0.1, 12, 0.5], joghurt: [0, 1, 120, 0.1, 12, 0.4], grjoghurt: [0, 0, 100, 0.1, 11, 0.5],
  milch: [0, 1, 120, 0, 12, 0.4], vollmilch: [0, 1, 120, 0, 12, 0.4], kaese: [0, 0, 800, 0.2, 30, 1.5], mozzarella: [0, 0, 500, 0.4, 20, 2],
  huettenkaese: [0, 0, 80, 0.1, 8, 0.4], feta: [0, 0, 490, 0.6, 19, 1.7], whey: [0, 0, 500, 1, 150, 1], tofu: [0.5, 0, 350, 2.5, 60, 0],
  banane: [2.6, 9, 5, 0.3, 27, 0], apfel: [2.4, 5, 6, 0.1, 5, 0], beeren: [4, 30, 20, 0.6, 15, 0], orange: [2.4, 53, 40, 0.1, 10, 0],
  trauben: [0.9, 3, 10, 0.4, 7, 0], datteln: [8, 0, 64, 1, 54, 0], brokkoli: [3, 90, 47, 0.7, 21, 0], gemuese: [3, 25, 35, 0.7, 18, 0],
  salat: [1.5, 15, 35, 0.9, 13, 0], tomate: [1.2, 14, 10, 0.3, 11, 0], gurke: [0.5, 3, 16, 0.3, 13, 0], paprika: [2, 120, 10, 0.4, 12, 0],
  spinat: [2.2, 28, 100, 2.7, 79, 0], avocado: [6.7, 10, 12, 0.6, 29, 0], oliven: [0, 0, 1, 0.6, 0, 0], butter: [0, 0, 24, 0, 2, 0.2],
  erdnussmus: [6, 0, 45, 1.9, 170, 0], nuesse: [7, 1, 90, 3, 200, 0], mandeln: [12, 0, 260, 3.7, 270, 0], honig: [0.2, 0.5, 6, 0.4, 2, 0],
  marmelade: [1, 5, 20, 0.3, 4, 0], schoko: [3, 0, 190, 2.3, 63, 0.7], dschoko: [11, 0, 70, 12, 230, 0], tomatensauce: [1.5, 10, 20, 1, 18, 0],
  pesto: [2, 2, 200, 1, 40, 0], hummus: [6, 0, 40, 2.4, 70, 0], pizza: [2, 2, 190, 1.8, 20, 0.4], burger: [1.5, 1, 60, 2.2, 22, 1],
  pommes: [3.5, 8, 15, 0.8, 30, 0], doener: [2, 5, 40, 1.5, 20, 0.8], eis: [0.5, 0.5, 120, 0.1, 13, 0.3], riegel: [6, 0, 200, 2, 50, 0.5],
  reiswaffel: [4, 0, 10, 1.5, 130, 0], saft: [0.2, 50, 11, 0.2, 11, 0], cola: [0, 0, 2, 0, 0, 0], schinken: [0, 0, 7, 1, 20, 0.6],
  frischkaese: [0, 0, 90, 0.1, 8, 0.2], lachsr: [0, 0, 11, 0.9, 18, 3], garnelen: [0, 2, 60, 0.5, 35, 1.1], sojadrink: [0.6, 0, 120, 0.4, 15, 0.4],
  sojajoghurt: [0.5, 0, 120, 0.5, 15, 0.4], vprotein: [5, 0, 100, 15, 100, 0],
};
/** Mikronährstoffe mit Tagesreferenz für Erwachsene (DGE, gerundet): [Schlüssel, Name, Einheit, Mann, Frau, Spalte in T]. */
export const MICROS = [['vc', 'Vitamin C', 'mg', 110, 95, 1], ['ca', 'Calcium', 'mg', 1000, 1000, 2], ['fe', 'Eisen', 'mg', 11, 15, 3], ['mg', 'Magnesium', 'mg', 350, 300, 4], ['b12', 'Vitamin B12', 'µg', 4, 4, 5]];
/** Ballaststoffe: DGE-Richtwert 30 g am Tag. */
export const FIBER = 30;
export const hasData = (id) => !!T[id];

/** Tageswerte aus Tagebuch-Einträgen ({ id, g }). Einträge ohne Tabellenwert (gescannt, eigene Rezepte) zählen nicht mit;
 *  `known` = Anteil der Menge (in Gramm), für den es Werte gibt. → { fb, micros: [{ k, n, u, v, ref, pc }], score, known } */
export function dayMicro(entries, sex = 'm') {
  const sum = [0, 0, 0, 0, 0, 0]; let gAll = 0, gKnown = 0;
  for (const e of entries || []) {
    const g = +e.g || 0, t = T[e.id]; gAll += g; if (!t) continue; gKnown += g;
    for (let i = 0; i < 6; i++) sum[i] += t[i] * g / 100;
  }
  const micros = MICROS.map(([k, n, u, m, f, i]) => { const ref = sex === 'f' ? f : m, v = Math.round(sum[i] * 10) / 10; return { k, n, u, v, ref, pc: Math.min(1, v / ref) }; });
  return { fb: Math.round(sum[0] * 10) / 10, micros, score: micros.reduce((a, x) => a + x.pc, 0) / micros.length, known: gAll ? gKnown / gAll : 1 };
}
