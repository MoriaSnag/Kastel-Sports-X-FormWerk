// Text → Übung: liest aus einer Beschreibung in Alltagssprache heraus, was für den Baukasten gebraucht wird.
// Nur feste Regeln und Schlüsselwörter – kein Sprachmodell, kein Server. Was nicht erkannt wird, steht ehrlich in `miss`.
// Ohne DOM, läuft auch in Node (tools/test.mjs).
import { guess, moveName, moveByKey, norm, stem } from './anim.js';
import { GEARS, gearOf } from './gear.js';

const STOP = new Set(('der die das den dem des ein eine einen einem einer und oder aber mit ohne auf an am im in zu zum zur von vom bei für über unter vor hinter neben nach aus bis durch gegen um als wie so dass dabei dabei dann danach anschließend anschliessend gefolgt ' +
  'ich du er sie es wir man mich dich sich mein dein sein ihr ist sind wird werden bin hat habe haben kann soll dabei wieder noch auch nur sehr ganz etwas leicht langsam schnell kontrolliert sauber jeweils jede jeden jedes mal beim ' +
  'übung bewegung körper position ausgangsposition startposition start starte beginne beginn ende gehe geh komme komm mache mach führe führen bringe bringen nehme nimm greife greifen fasse lege stelle setze').split(' ').map(stem));

/** Trenner zwischen den Teilen eines Ablaufs – nur ausdrückliche Folge-Wörter, Kommas trennen nicht. */
const CUT = /\s*(?:;|→|->|,?\s+und\s+dann\s+|,?\s+dann\s+|,?\s+danach\s+|,?\s+anschlie(?:ß|ss)end\s+|,?\s+gefolgt\s+von\s+)\s*/i;

const START = [
  ['rueckenlage', 'Rückenlage', /rückenlage|auf dem rücken|rücklings/],
  ['bauchlage', 'Bauchlage', /bauchlage|auf dem bauch|bäuchlings/],
  ['seitlage', 'Seitlage', /seitlage|auf der seite lieg|seitlich liegen/],
  ['knie', 'Kniestand / Vierfüßler', /vierfüßler|kniestand|kniend|im knien|auf den knien|auf allen vieren/],
  ['stuetz', 'Stütz', /im stütz|liegestützposition|stützposition|unterarmstütz|hohe[rn]? plank/],
  ['hang', 'Hang', /im hang|hängend|an der stange hängen|hänge an/],
  ['sitz', 'Sitz', /im sitz|im sitzen|sitzend|sitze |setz dich|aufrecht sitzen|auf dem ball sitzen|auf der bank sitzen/],
  ['stand', 'Stand', /im stehen|im stand|stehend|stehe |steh |aufrecht stehen|hüftbreit|schulterbreit/],
];
/** Starthaltung → Vorlage, falls keine Bewegung erkannt wurde. */
export const START_MOVE = { stand: 'stand', sitz: 'situp', rueckenlage: 'crunch', bauchlage: 'superman', seitlage: 'sideplank', knie: 'birddog', stuetz: 'plank', hang: 'hang' };

const SIDES = [
  ['wechsel', 'im Wechsel', /abwechselnd|im wechsel|wechselseitig|alternierend|links und rechts|rechts und links/],
  ['l', 'links', /\blinks\b|\blinke[rnms]?\b|mit links/],
  ['r', 'rechts', /\brechts\b|\brechte[rnms]?\b|mit rechts/],
  ['ein', 'einseitig', /einarmig|einbeinig|einseitig|eine seite|mit einem arm|mit einem bein|auf einem bein/],
  ['beide', 'beide Seiten', /beidarmig|beidbeinig|beidseitig|beide arme|beide beine|mit beiden/],
];
const HOEHE = [['kopf', /über kopf|überkopf|von oben|oben befestigt|hoch befestigt|oben eingehängt|kopfhöhe/], ['brust', /brusthöhe|schulterhöhe|auf brust|mittig|mittlerer höhe/], ['huefte', /hüfthöhe|auf hüft/], ['knie', /kniehöhe/], ['boden', /von unten|unten befestigt|am boden befestigt|tief befestigt|bodennah|unten eingehängt/]];
const BALLPOS = [['wall', /wand/], ['hip', /unter (?:dem |den )?(?:po|rücken|becken|gesäß)|rücken auf dem ball|auf dem ball (?:sitzen|liegen)|sitz\w* auf (?:dem|einem) \w*ball/], ['feet', /unter den füßen|füße auf (?:dem|den) ball|fersen auf/], ['hand', /in den händen|in beiden händen|ball halten|hände auf dem ball/]];
const CON = [['Hände', /hände|hand\b|greif|griff|fass/], ['Füße', /füße|fuß|fersen/], ['Rücken', /\brücken/], ['Knie', /knie/], ['Knöchel', /knöchel/], ['Schultern', /schulter|nacken/], ['Po', /\bpo\b|gesäß|sitz/], ['Beine', /bein|oberschenkel|wade/]];
const BAND = /^(band|gummiband|widerstandsband|theraband|tube|fitnessband|miniband|loop)/;
const HOLD = /\bhalte\b|\bhalten\b|sekunden|\bsek\b|statisch|isometrisch|position bleiben|bleib/;
const WORDS_OK = /^(link|recht|abwechsel|wechsel|einarm|einbein|einseit|beid|halt|sekund|statisch|isometr|steh|stand|sitz|lieg|ruckenlag|bauchlag|seitlag|knie|vierfussl|stutz|hang|hoh|brusthoh|hufthoh|kniehoh|schulterhoh|kopf|uberkopf|ob|unt|befestig|eingehang|hand|fuss|ruck|bauch|seit|arm|bein|huft|schulter|wiederhol|wdh|knochel|wad|beck|gesass|dageg|seitlich)/;

/** Beschreibung → { kind, moves, start, side, gear, miss, found }.
 *  kind: 'hin' | 'halten' | 'ablauf' · moves: Vorlagen-Schlüssel in der Reihenfolge des Textes · start/side: Schlüssel oder null ·
 *  gear: [{ id, pos?, con }] (ids aus js/gear.js) · miss: Wörter, mit denen nichts anzufangen war · found: lesbare Zeilen [Titel, Text]. */
export function parseSpec(text) {
  const t = ' ' + (text || '').toLowerCase().replace(/\s+/g, ' ').trim() + ' ', toks = norm(text).split(' ').filter(Boolean), st = toks.map(stem), used = new Set();
  // Geräte: längstes passendes Wort gewinnt, je 3D-Form nur ein Gerät
  const gear = [], hit = {};
  st.forEach((w, i) => {
    if (BAND.test(w)) { const id = /^(miniband|loop)/.test(w) || /um die (?:knöchel|knie|oberschenkel)/.test(t) ? 'loop' : /unter (?:dem|den|einem) (?:fuß|füßen)|auf (?:das|dem) band (?:stellen|stehen)|steh(?:e|en)? auf/.test(t) ? 'band' : /auseinander|zwischen den händen/.test(t) ? 'bandh' : 'bandx'; hit[id] = Math.max(hit[id] || 0, 9); used.add(i); return; }
    let best = null, bl = 0;
    for (const g of GEARS) { if (['bandx', 'bandh', 'band', 'loop'].includes(g.id)) continue; for (const k of g.w.split(' ').map(stem)) if ((w === k || (k.length > 3 && w.startsWith(k))) && (w === k ? 99 : k.length) > bl) { best = g.id; bl = w === k ? 99 : k.length; } }
    if (best) { hit[best] = Math.max(hit[best] || 0, bl); used.add(i); }
  });
  const props = new Set();
  for (const id of Object.keys(hit).sort((a, b) => hit[b] - hit[a])) { const g = gearOf(id); if (props.has(g.prop)) continue; props.add(g.prop);
    const o = { id, con: (CON.find(([n, re]) => g.con.includes(n) && re.test(t)) || [g.con[0]])[0] };
    if (g.pos) { const P = g.prop === 'ball' ? BALLPOS : g.prop === 'roll' ? [] : HOEHE, p = P.find(([k, re]) => g.pos.some((x) => x[0] === k) && re.test(t)); if (p) o.pos = p[0]; if (g.prop === 'ball' && o.pos === 'hip') o.con = 'Rücken'; if (g.prop === 'ball' && o.pos === 'feet') o.con = 'Füße'; }
    gear.push(o); }
  // Bewegungen: je Satzteil die am besten passende Vorlage
  const moves = [];
  // („Stehen“ zählt nicht als Bewegung; eine Vorlage, die das genannte Gerät schon hat, bekommt Vorrang)
  let weak = null;
  for (const part of t.split(CUT)) { if (!part || !part.trim()) continue; const g = guess(part).filter((x) => x.k !== 'stand' && x.score).map((x) => ({ ...x, fit: x.score + 2 * (moveByKey(x.k).p || []).filter((q) => props.has(q[0])).length })).sort((a, b) => b.fit - a.fit)[0]; if (!g) continue;
    if (g.score >= 4) { if (moves[moves.length - 1] !== g.k) moves.push(g.k); } else if (g.score >= 2 && (!weak || g.score > weak.score)) weak = g; }
  if (!moves.length && weak) moves.push(weak.k);
  const start = (START.find((s) => s[2].test(t)) || [null])[0];
  const sd = SIDES.filter((s) => s[2].test(t)).map((s) => s[0]), side = sd.includes('wechsel') || (sd.includes('l') && sd.includes('r')) ? 'wechsel' : sd[0] || null;
  const kind = moves.length > 1 ? 'ablauf' : HOLD.test(t) ? 'halten' : 'hin', VERB = /^(druck|zieh|streck|heb|senk|beug|roll|geh|lauf|ruder)$/;
  // nicht erkannt: Inhaltswörter, die weder Gerät, Bewegung noch bekanntes Stichwort sind
  const miss = [...new Set(toks.filter((w, i) => w.length > 3 && !/^\d+$/.test(w) && !STOP.has(st[i]) && !used.has(i) && !WORDS_OK.test(st[i]) && !(moves.length && VERB.test(st[i])) && !guess(w).some((g) => g.score >= 2 && moves.includes(g.k))))];
  const found = [['Art', { hin: 'Hin und zurück', halten: 'Halten', ablauf: `Ablauf aus ${moves.length} Teilen` }[kind]],
    ['Bewegung', moves.length ? moves.map(moveName).join(' → ') : null],
    ['Starthaltung', start ? START.find((s) => s[0] === start)[1] : null],
    ['Seite', side ? SIDES.find((s) => s[0] === side)[1] : null],
    ['Gerät', gear.length ? gear.map((o) => { const g = gearOf(o.id), p = o.pos && g.pos.find((x) => x[0] === o.pos); return g.n + (p ? ` (${p[1]})` : '') + ` – Kontakt: ${o.con}`; }).join(', ') : null]];
  return { kind, moves, start, side, gear, miss, found };
}
