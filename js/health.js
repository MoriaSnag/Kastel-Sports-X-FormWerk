// Blutwerte – ohne DOM: Richtbereiche, Einordnung, Erkennen aus Labor-Texten, Hinweise für Essen und Training.
// Alle Bereiche sind übliche Richtwerte für Erwachsene. Maßgeblich bleibt der Bereich auf dem eigenen Laborbefund.

const N = '(?:[^0-9<>\\n]{0,40}?)([<>]?\\s*\\d+(?:[.,]\\d+)?)';
/** key, Name, Einheit, [unten m, unten w], [oben m, oben w], Erkennung, Umrechnungen [Einheit-Muster, Faktor oder Funktion], plausibel [min, max] */
const M = [
  ['vitd', 'Vitamin D (25-OH)', 'ng/ml', [20, 20], [100, 100], '(?:25[- ]?\\(?oh\\)?[- ]?(?:vitamin[- ]?d3?|d3?)|vitamin[- ]?d3?(?:[- ]?\\(?25[- ]?oh\\)?)?|calcidiol)', [[/nmol\s*\/\s*l/, 1 / 2.5], [/[µu]g\s*\/\s*l/, 1]], [3, 250]],
  ['ferr', 'Ferritin', 'ng/ml', [30, 15], [400, 150], 'ferritin', [], [1, 3000]],
  ['hb', 'Hämoglobin', 'g/dl', [13.5, 12], [17.5, 16], '(?:^|\\s)(?:h[äa]e?moglobin|hb)(?![a-z0-9])', [[/mmol\s*\/\s*l/, 1.611], [/g\s*\/\s*l(?![a-z])/, 0.1]], [4, 25]],
  ['b12', 'Vitamin B12', 'pg/ml', [200, 200], [900, 900], '(?:vitamin[- ]?b[- ]?12|cobalamin|holo-?tc)', [[/pmol\s*\/\s*l/, 1.355]], [30, 3000]],
  ['fol', 'Folsäure', 'ng/ml', [4, 4], [20, 20], '(?:fols[äa]e?ure|folat)', [[/nmol\s*\/\s*l/, 1 / 2.266]], [0.5, 60]],
  ['mg', 'Magnesium', 'mmol/l', [0.75, 0.75], [1.05, 1.05], 'magnesium', [[/mg\s*\/\s*dl/, 1 / 2.431]], [0.3, 2]],
  ['zn', 'Zink', 'µg/dl', [70, 70], [120, 120], 'zink', [[/[µu]mol\s*\/\s*l/, 6.54], [/mg\s*\/\s*l/, 100]], [20, 300]],
  ['ca', 'Calcium', 'mmol/l', [2.15, 2.15], [2.55, 2.55], '(?:calcium|kalzium)', [[/mg\s*\/\s*dl/, 1 / 4.008]], [1, 4]],
  ['tsh', 'TSH (Schilddrüse)', 'mU/l', [0.4, 0.4], [4, 4], 'tsh', [], [0.005, 100]],
  ['glu', 'Nüchtern-Blutzucker', 'mg/dl', [70, 70], [99, 99], '(?:glu[ck]ose|blutzucker|n[üu]chternzucker)', [[/mmol\s*\/\s*l/, 18]], [30, 500]],
  ['hba1c', 'HbA1c (Langzeitzucker)', '%', [4, 4], [5.6, 5.6], 'hba1c', [[/mmol\s*\/\s*mol/, (v) => 0.0915 * v + 2.15]], [3, 15]],
  ['ldl', 'LDL-Cholesterin', 'mg/dl', [0, 0], [130, 130], 'ldl(?:[- ]?cholesterin|[- ]?c(?![a-z]))?', [[/mmol\s*\/\s*l/, 38.67]], [10, 400]],
  ['hdl', 'HDL-Cholesterin', 'mg/dl', [40, 45], [999, 999], 'hdl(?:[- ]?cholesterin|[- ]?c(?![a-z]))?', [[/mmol\s*\/\s*l/, 38.67]], [5, 200]],
  ['chol', 'Gesamt-Cholesterin', 'mg/dl', [0, 0], [200, 200], '(?:gesamt[- ]?)?cholesterin(?:[, ]+gesamt)?', [[/mmol\s*\/\s*l/, 38.67]], [50, 600]],
  ['tg', 'Triglyceride', 'mg/dl', [0, 0], [150, 150], 'triglyc?z?eride?', [[/mmol\s*\/\s*l/, 88.57]], [10, 2000]],
  ['crp', 'CRP (Entzündung)', 'mg/l', [0, 0], [5, 5], '(?:hs-?)?crp|c-reaktives protein', [[/mg\s*\/\s*dl/, 10]], [0, 400]],
  ['ck', 'CK (Muskelenzym)', 'U/l', [0, 0], [190, 170], '(?:^|\\s)(?:ck(?:[- ]?nac)?|creatin-?kinase|kreatinkinase)(?![a-z-])', [], [5, 50000]],
];
export const MARKERS = M.map(([key, n, unit, lo, hi, re, conv, ok]) => ({ key, n, unit, lo, hi, re: new RegExp('(?:' + re + ')' + N, 'i'), conv, ok }));
export const MBY = Object.fromEntries(MARKERS.map((m) => [m.key, m]));

/** Einordnung: −1 niedrig, 0 im Richtbereich, 1 hoch; null ohne Wert. */
export function status(key, v, sex = 'm') {
  const m = MBY[key]; if (!m || v == null || v === '' || isNaN(v)) return null;
  const i = sex === 'f' ? 1 : 0; return v < m.lo[i] ? -1 : v > m.hi[i] ? 1 : 0;
}
export const range = (key, sex = 'm') => { const m = MBY[key], i = sex === 'f' ? 1 : 0, f = (x) => String(x).replace('.', ','); return m.lo[i] > 0 && m.hi[i] < 999 ? `${f(m.lo[i])}–${f(m.hi[i])}` : m.lo[i] > 0 ? `über ${f(m.lo[i])}` : `unter ${f(m.hi[i])}`; };

/** Sucht bekannte Werte in einem Labor-Text (eine Zeile je Wert). Liefert { key: Zahl in unserer Einheit }. */
export function parseLab(text) {
  const out = {};
  for (const raw of String(text).split(/\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim(); if (line.length < 4) continue;
    for (const m of MARKERS) {
      if (out[m.key] != null) continue;
      if (m.key === 'chol' && /ldl|hdl|non|quotient|verh[äa]ltnis/i.test(line)) continue;
      if (m.key === 'hb' && /hba1c|mch|korpuskul|glyk/i.test(line)) continue;
      if (m.key === 'glu' && /hba1c|urin|toleranz/i.test(line)) continue;
      const hit = m.re.exec(line); if (!hit) continue;
      let v = parseFloat(hit[1].replace(/[<>\s]/g, '').replace(',', '.')); if (isNaN(v)) continue;
      const rest = line.slice(hit.index).toLowerCase();
      for (const [u, f] of m.conv) if (u.test(rest)) { v = typeof f === 'function' ? f(v) : v * f; break; }
      if (v < m.ok[0] || v > m.ok[1]) continue;
      const r = v >= 100 ? 1 : v >= 10 ? 10 : 100; out[m.key] = Math.round(v * r) / r;
    }
  }
  return out;
}

// Hinweise: [Kurztext, Essen-Tipp, Lebensmittel-IDs, Training]
const A = {
  'vitd-': ['Vitamin D niedrig', 'Über Essen allein schwer zu decken – fetter Fisch und Eier helfen etwas, die Sonne am meisten (im Sommer mittags 15–20 Minuten Arme und Beine frei).', ['lachs', 'lachsr', 'thunfisch', 'ei'], 'Wichtig für Muskelkraft und Knochen. Im Winter ist ein niedriger Wert häufig – ob ein Präparat sinnvoll ist, klärt die Ärztin oder der Arzt.'],
  'vitd+': ['Vitamin D sehr hoch', 'Kommt praktisch nur durch Präparate zustande.', [], 'Einnahme mit Ärztin oder Arzt besprechen.'],
  'ferr-': ['Eisenspeicher niedrig', 'Eisenreich essen und Vitamin C dazu (Paprika, Orange) – das verbessert die Aufnahme. Kaffee, Tee und Milch mit Abstand zur Mahlzeit.', ['rinderhack', 'steak', 'tatar', 'linsen', 'kichererbsen', 'bohnen', 'hafer', 'spinat', 'paprika', 'orange'], 'Typisch: schnell außer Atem, schwere Beine, lange Erholung. Ausdauer und Intensität vorerst dosieren, Kraft geht meist normal.'],
  'ferr+': ['Ferritin erhöht', 'Keine Eisenpräparate auf eigene Faust.', [], 'Kann auch nach Infekten oder hartem Training erhöht sein – ärztlich einordnen lassen.'],
  'hb-': ['Hämoglobin niedrig', 'Eisen, Folsäure und B12 sind die Bausteine: Fleisch oder Hülsenfrüchte, grünes Gemüse, dazu Vitamin C.', ['rinderhack', 'steak', 'linsen', 'bohnen', 'spinat', 'brokkoli', 'ei', 'paprika'], 'Weniger Sauerstoff im Blut = weniger Ausdauer. Bitte ärztlich abklären, bis dahin moderat trainieren.'],
  'hb+': ['Hämoglobin hoch', 'Genug trinken – Flüssigkeitsmangel kann den Wert anheben.', [], 'Ärztlich einordnen lassen.'],
  'b12-': ['Vitamin B12 niedrig', 'Steckt fast nur in tierischen Lebensmitteln: Fisch, Fleisch, Eier, Milchprodukte.', ['lachs', 'thunfisch', 'ei', 'magerquark', 'skyr', 'rinderhack', 'kaese'], 'Kann müde machen und die Erholung bremsen. Wer vegan isst, braucht dauerhaft ein Präparat – Dosis ärztlich klären.'],
  'fol-': ['Folsäure niedrig', 'Viel Grünes und Hülsenfrüchte, möglichst schonend gegart.', ['spinat', 'brokkoli', 'salat', 'linsen', 'kichererbsen', 'orange'], 'Wichtig für die Blutbildung – wirkt wie Eisenmangel auf die Ausdauer.'],
  'mg-': ['Magnesium niedrig', 'Nüsse, Haferflocken, Vollkorn, Hülsenfrüchte, Banane und dunkle Schokolade.', ['nuesse', 'mandeln', 'hafer', 'vollkornbrot', 'bohnen', 'spinat', 'banane', 'dschoko'], 'Kann Krämpfe und Muskelzucken begünstigen. Wer viel schwitzt, verliert mehr.'],
  'zn-': ['Zink niedrig', 'Fleisch, Käse, Haferflocken, Hülsenfrüchte und Nüsse.', ['rinderhack', 'steak', 'kaese', 'hafer', 'linsen', 'nuesse'], 'Wichtig für Immunsystem und Regeneration – bei häufigen Infekten im Blick behalten.'],
  'ca-': ['Calcium niedrig', 'Milchprodukte, Brokkoli, Mandeln oder angereicherte Pflanzendrinks.', ['milch', 'joghurt', 'skyr', 'kaese', 'brokkoli', 'mandeln', 'sojadrink'], 'Wichtig für Knochen und Muskelarbeit. Ein niedriger Blutwert gehört ärztlich abgeklärt.'],
  'ca+': ['Calcium hoch', '', [], 'Ärztlich abklären lassen.'],
  'tsh-': ['TSH niedrig', '', [], 'Die Schilddrüse steuert Energie, Puls und Gewicht. Bitte ärztlich abklären; bis dahin nicht ans Limit gehen.'],
  'tsh+': ['TSH erhöht', '', [], 'Kann müde machen und das Abnehmen bremsen. Bitte ärztlich abklären – das liegt dann nicht an deiner Disziplin.'],
  'glu-': ['Blutzucker niedrig', 'Regelmäßig essen, vor dem Training eine Kleinigkeit mit Kohlenhydraten.', ['banane', 'hafer', 'vollkornbrot'], 'Nicht nüchtern hart trainieren.'],
  'glu+': ['Blutzucker erhöht', 'Zuckerhaltige Getränke und Süßes reduzieren, mehr Vollkorn, Hülsenfrüchte und Gemüse.', ['hafer', 'linsen', 'kichererbsen', 'bohnen', 'vollkornbrot', 'brokkoli', 'gemuese'], 'Bewegung wirkt hier sehr stark: Krafttraining und ein Spaziergang nach dem Essen senken den Blutzucker. Ärztlich einordnen lassen.'],
  'hba1c+': ['Langzeitzucker erhöht', 'Wie beim Blutzucker: weniger Zucker und Weißmehl, mehr Ballaststoffe und Eiweiß.', ['hafer', 'linsen', 'bohnen', 'vollkornbrot', 'gemuese', 'magerquark'], 'Regelmäßiges Training ist eines der wirksamsten Mittel. Bitte ärztlich begleiten lassen.'],
  'ldl+': ['LDL-Cholesterin erhöht', 'Mehr Ballaststoffe und ungesättigte Fette (Hafer, Nüsse, Olivenöl, Fisch, Hülsenfrüchte), weniger Butter, Wurst und Frittiertes.', ['hafer', 'nuesse', 'mandeln', 'oliven', 'avocado', 'lachs', 'linsen', 'bohnen'], 'Ausdauertraining hilft: zwei- bis dreimal pro Woche 30 Minuten zügig.'],
  'chol+': ['Gesamt-Cholesterin erhöht', 'Entscheidend ist die Aufteilung in LDL und HDL. Hafer, Nüsse, Olivenöl und Fisch sind eine gute Basis.', ['hafer', 'nuesse', 'oliven', 'lachs', 'linsen'], 'Regelmäßige Ausdauer einbauen.'],
  'hdl-': ['HDL-Cholesterin niedrig', 'Ungesättigte Fette bevorzugen: Fisch, Nüsse, Olivenöl, Avocado.', ['lachs', 'nuesse', 'oliven', 'avocado'], 'Ausdauertraining hebt das HDL am zuverlässigsten.'],
  'tg+': ['Triglyceride erhöht', 'Zucker, Säfte, Weißmehl und Alkohol reduzieren; fetter Fisch hilft.', ['lachs', 'hafer', 'linsen', 'gemuese'], 'Ausdauer und Abnehmen senken den Wert deutlich. Für die Messung nüchtern sein.'],
  'crp+': ['Entzündungswert erhöht', '', [], 'Oft ein Infekt oder sehr hartes Training kurz vor der Blutabnahme. Mit Infekt nicht trainieren; bleibt der Wert hoch, ärztlich abklären.'],
  'ck+': ['Muskelenzym CK erhöht', 'Genug trinken.', [], 'Nach hartem oder ungewohntem Training ist das normal und kann tagelang anhalten. Für einen aussagekräftigen Wert vorher 3–5 Tage pausieren. Bei sehr hohen Werten, dunklem Urin oder starken Schmerzen sofort zum Arzt.'],
};
/** Hinweise zu den auffälligen Werten: [{ key, st, t, eat, foods, train }] */
export function advice(vals, sex = 'm') {
  return MARKERS.map((m) => { const st = status(m.key, vals[m.key], sex), a = st ? A[m.key + (st < 0 ? '-' : '+')] : null; return a ? { key: m.key, st, t: a[0], eat: a[1], foods: a[2], train: a[3] } : st ? { key: m.key, st, t: `${m.n} ${st < 0 ? 'niedrig' : 'hoch'}`, eat: '', foods: [], train: 'Bitte ärztlich einordnen lassen.' } : null; }).filter(Boolean);
}
/** Lebensmittel, die der Tagesplan wegen auffälliger Werte bevorzugen soll. */
export const boostIds = (vals, sex) => [...new Set(advice(vals || {}, sex).flatMap((a) => a.foods))];
/** BMI mit vorsichtiger Einordnung. */
export function bmi(kg, cm) { const b = kg / (cm / 100) ** 2; return { v: Math.round(b * 10) / 10, t: b < 18.5 ? 'eher niedrig' : b < 25 ? 'im üblichen Bereich' : b < 30 ? 'erhöht' : 'deutlich erhöht' }; }
