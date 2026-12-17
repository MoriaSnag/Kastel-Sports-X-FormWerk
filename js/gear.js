// Geräte-Verzeichnis (ohne DOM): die eine Quelle für den Baukasten, die 3D-Figur und „Text → Übung“.
// Je Gerät: id, n = Name, g = Gruppe (Index in GROUPS), eq = Ausstattung in plans.js (EQ), prop = 3D-Form in body.js
// (weicht sie von der id ab, wird eine ähnliche Form gezeigt), forms = weitere 3D-Formen desselben Geräts,
// pos = wählbare Positionen/Befestigungen [Schlüssel, Text], con = Körperteile mit Kontakt, res = Art des Widerstands
// (zug | druck | last | fest | instabil), w = Suchwörter für die Texterkennung.
export const GROUPS = ['Untergrund & Halt', 'Stangen & Griffe', 'Gewichte', 'Bänder & Zug', 'Bälle & Rollen', 'Bänke & Boxen', 'Maschinen'];
export const RES = { zug: 'Zug', druck: 'Druck', last: 'Gewicht', fest: 'fester Halt', instabil: 'wackelig' };
const HOEHEN = [['boden', 'Boden'], ['knie', 'Kniehöhe'], ['huefte', 'Hüfthöhe'], ['brust', 'Brusthöhe'], ['kopf', 'Über Kopf']];
const BALL = [['hand', 'In den Händen'], ['wall', 'An der Wand'], ['hip', 'Unter Po / Rücken'], ['feet', 'Unter den Füßen'], ['floor', 'Am Boden unter der Hand']];
const ROLLE = [['thigh', 'Oberschenkel'], ['calf', 'Wade'], ['back', 'Rücken'], ['pelvis', 'Po']];
export const GEARS = [
  { id: 'floor', n: 'Boden', g: 0, eq: 'none', prop: 'floor', con: ['Füße', 'Hände', 'Rücken'], res: 'fest', w: 'boden' },
  { id: 'mat', n: 'Matte', g: 0, eq: 'none', prop: 'floor', con: ['Füße', 'Hände', 'Rücken'], res: 'fest', w: 'matte yogamatte' },
  { id: 'wall', n: 'Wand', g: 0, eq: 'none', prop: 'wall', con: ['Hände', 'Rücken', 'Füße'], res: 'fest', w: 'wand' },
  { id: 'sprossen', n: 'Sprossenwand', g: 0, eq: 'bar', prop: 'wall', con: ['Hände', 'Füße'], res: 'fest', w: 'sprossenwand sprossen' },
  { id: 'pool', n: 'Wasser', g: 0, eq: 'none', prop: 'water', con: ['ganzer Körper'], res: 'druck', w: 'wasser schwimmbecken schwimmbad pool' },
  { id: 'bar', n: 'Klimmzugstange', g: 1, eq: 'bar', prop: 'bar', con: ['Hände'], res: 'fest', w: 'stange klimmzugstange reck' },
  { id: 'bars', n: 'Barren', g: 1, eq: 'dip', prop: 'bars', con: ['Hände'], res: 'fest', w: 'barren dipstangen holme' },
  { id: 'ring', n: 'Ringe', g: 1, eq: 'ring', prop: 'ring', con: ['Hände'], res: 'instabil', w: 'ringe turnringe' },
  { id: 'trx', n: 'Schlingentrainer', g: 1, eq: 'ring', prop: 'ring', con: ['Hände', 'Füße'], res: 'instabil', w: 'schlingentrainer schlingen trx' },
  { id: 'grip', n: 'Griffe / Parallettes', g: 1, eq: 'none', prop: 'grip', con: ['Hände'], res: 'fest', w: 'griffe parallettes liegestützgriffe' },
  { id: 'db', n: 'Kurzhanteln', g: 2, eq: 'kh', prop: 'db', con: ['Hände'], res: 'last', w: 'kurzhantel kurzhanteln hantel hanteln' },
  { id: 'bb', n: 'Langhantel', g: 2, eq: 'lh', prop: 'bb', con: ['Hände', 'Schultern'], res: 'last', w: 'langhantel' },
  { id: 'sz', n: 'SZ-Stange', g: 2, eq: 'lh', prop: 'bb', con: ['Hände'], res: 'last', w: 'sz szstange curlstange' },
  { id: 'kb', n: 'Kettlebell', g: 2, eq: 'kb', prop: 'kb', con: ['Hände'], res: 'last', w: 'kettlebell kugelhantel' },
  { id: 'plate', n: 'Hantelscheibe', g: 2, eq: 'lh', prop: 'kb', con: ['Hände'], res: 'last', w: 'scheibe hantelscheibe gewichtsscheibe' },
  { id: 'medball', n: 'Medizinball', g: 2, eq: 'ball', prop: 'ball', arg: [0.11], con: ['Hände'], res: 'last', w: 'medizinball' },
  { id: 'sandbag', n: 'Sandsack', g: 2, eq: 'kb', prop: 'kb', con: ['Hände', 'Schultern'], res: 'last', w: 'sandsack sandbag' },
  { id: 'bandx', n: 'Band, befestigt', g: 3, eq: 'band', prop: 'bandx', forms: ['bandv'], pos: HOEHEN, con: ['Hände', 'Füße'], res: 'zug', w: 'band gummiband widerstandsband theraband tube' },
  { id: 'bandh', n: 'Band zwischen den Händen', g: 3, eq: 'thera', prop: 'bandh', con: ['Hände'], res: 'zug', w: 'band auseinanderziehen' },
  { id: 'band', n: 'Band unter dem Fuß', g: 3, eq: 'band', prop: 'band', con: ['Hände', 'Füße'], res: 'zug', w: 'band fuß' },
  { id: 'loop', n: 'Miniband um die Knöchel', g: 3, eq: 'thera', prop: 'loop', con: ['Knöchel', 'Knie'], res: 'zug', w: 'miniband loop schlaufe' },
  { id: 'cable', n: 'Kabelzug', g: 3, eq: 'kabel', prop: 'cable', pos: HOEHEN, con: ['Hände'], res: 'zug', w: 'kabelzug kabel seilzug' },
  { id: 'rope', n: 'Springseil', g: 3, eq: 'seil', prop: 'rope', con: ['Hände'], res: 'last', w: 'springseil seil' },
  { id: 'ball', n: 'Gymnastikball', g: 4, eq: 'ball', prop: 'ball', arg: [0.3], pos: BALL, con: ['Hände', 'Rücken', 'Füße'], res: 'instabil', w: 'gymnastikball pezziball ball sitzball' },
  { id: 'ballS', n: 'Kleiner Ball', g: 4, eq: 'ball', prop: 'ball', arg: [0.12], pos: BALL.slice(0, 2), con: ['Hände', 'Knie'], res: 'instabil', w: 'pilatesball redondo softball' },
  { id: 'roll', n: 'Faszienrolle', g: 4, eq: 'rolle', prop: 'roll', pos: ROLLE, con: ['Beine', 'Rücken'], res: 'druck', w: 'faszienrolle rolle blackroll' },
  { id: 'wheel', n: 'Bauchroller', g: 4, eq: 'rad', prop: 'wheel', con: ['Hände'], res: 'instabil', w: 'bauchroller abroller rad' },
  { id: 'bosu', n: 'Balance-Halbkugel', g: 4, eq: 'ball', prop: 'ball', arg: [0.2, 'feet'], con: ['Füße', 'Hände'], res: 'instabil', w: 'balance halbkugel wackelbrett balancepad' },
  { id: 'box', n: 'Bank', g: 5, eq: 'none', prop: 'box', con: ['Rücken', 'Po', 'Hände'], res: 'fest', w: 'bank flachbank hantelbank' },
  { id: 'incline', n: 'Schrägbank', g: 5, eq: 'none', prop: 'box', forms: ['slab'], con: ['Rücken', 'Po'], res: 'fest', w: 'schrägbank' },
  { id: 'plyo', n: 'Plyo-Box', g: 5, eq: 'box', prop: 'box', con: ['Füße', 'Hände'], res: 'fest', w: 'box plyobox kasten sprungbox' },
  { id: 'step', n: 'Stufe / Stepper', g: 5, eq: 'none', prop: 'box', con: ['Füße'], res: 'fest', w: 'stufe stepper treppe' },
  { id: 'stool', n: 'Hocker / Stuhl', g: 5, eq: 'none', prop: 'box', con: ['Po', 'Hände'], res: 'fest', w: 'hocker stuhl' },
  { id: 'latzug', n: 'Latzug', g: 6, eq: 'masch', prop: 'cable', con: ['Hände'], res: 'zug', w: 'latzug' },
  { id: 'ruderzug', n: 'Ruderzug', g: 6, eq: 'masch', prop: 'cable', con: ['Hände'], res: 'zug', w: 'ruderzug rudermaschine' },
  { id: 'legpress', n: 'Beinpresse', g: 6, eq: 'masch', prop: 'box', forms: ['pad'], con: ['Füße', 'Rücken'], res: 'druck', w: 'beinpresse' },
  { id: 'legext', n: 'Beinstrecker / -beuger', g: 6, eq: 'masch', prop: 'box', con: ['Beine'], res: 'druck', w: 'beinstrecker beinbeuger' },
  { id: 'cardio', n: 'Cardiogerät', g: 6, eq: 'ausd', prop: 'box', con: ['Füße', 'Hände'], res: 'last', w: 'ergometer laufband crosstrainer rudergerät cardio' },
];
const BY = Object.fromEntries(GEARS.map((g) => [g.id, g]));
export const gearOf = (id) => BY[id] || null;
/** Für den Baukasten: [[Gruppe, [[id, Name], …]], …] */
export const gearGroups = () => GROUPS.map((t, i) => [t, GEARS.filter((g) => g.g === i).map((g) => [g.id, g.n])]);
/** Gerät, das zu einer 3D-Form gehört (das erste im Verzeichnis – für ältere Übungen ohne Geräte-Liste). */
export const gearOfProp = (prop) => GEARS.find((g) => g.prop === prop || (g.forms || []).includes(prop)) || null;
/** Gewählte Geräte einer Bewegung: m.gr (neu, optional), sonst aus den 3D-Formen in m.p abgeleitet. */
export function gearsOf(m) {
  const out = [...(m.gr || [])].filter((id) => BY[id]), have = new Set(out.map((id) => BY[id].prop));
  for (const p of m.p || []) { const g = gearOfProp(p[0]); if (g && !have.has(g.prop) && !(g.forms || []).some((f) => have.has(f))) { out.push(g.id); have.add(g.prop); } }
  return out;
}
/** Ausstattung (EQ-Schlüssel aus plans.js), die eine Bewegung braucht. */
export const eqOf = (m) => [...new Set(gearsOf(m).map((id) => BY[id].eq).filter((e) => e !== 'none'))];
