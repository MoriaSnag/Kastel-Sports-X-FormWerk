// Ziele, Schwerpunkte, Skill-Pfade und der Plan-Vorschlag. Reine Daten + Logik, kein DOM.
import { WEAK_PAT } from './level.js';
export const MUS = { brust: 'Brust', lat: 'Latissimus', ruecken: 'Oberer Rücken', schulter: 'Schultern', bizeps: 'Bizeps', trizeps: 'Trizeps', unterarm: 'Unterarme & Griff', bauch: 'Bauch & Rumpf', ruecken_u: 'Unterer Rücken', po: 'Gesäß', quad: 'Oberschenkel', beinb: 'Beinbeuger', waden: 'Waden', ganz: 'Ganzkörper' };
// Feine Muskeln: Schlüssel → [Name, Muskelgruppe aus MUS]. Übungen tragen m1 (primär) und m2 (sekundär), Quelle tools/muskeln.txt.
export const MUSF = {
  brust: ['Brust', 'brust'], brust_o: ['Obere Brust', 'brust'],
  schulter_v: ['Vordere Schulter', 'schulter'], schulter_s: ['Seitliche Schulter', 'schulter'], schulter_h: ['Hintere Schulter', 'schulter'],
  rotatoren: ['Rotatorenmanschette', 'schulter'], serratus: ['Sägemuskel (Serratus)', 'schulter'],
  nacken: ['Nacken', 'ruecken'], trapez: ['Oberer Trapez', 'ruecken'], ruecken_m: ['Mittlerer Rücken', 'ruecken'], lat: ['Latissimus', 'lat'], ruecken_u: ['Unterer Rücken', 'ruecken_u'],
  bizeps: ['Bizeps', 'bizeps'], trizeps: ['Trizeps', 'trizeps'], unterarm: ['Unterarme & Griff', 'unterarm'],
  bauch: ['Gerader Bauch', 'bauch'], bauch_s: ['Schräge Bauchmuskeln', 'bauch'], hueftb: ['Hüftbeuger', 'bauch'],
  po: ['Großer Gesäßmuskel', 'po'], po_s: ['Seitliches Gesäß (Abduktoren)', 'po'], adduktoren: ['Adduktoren', 'quad'],
  quad: ['Quadrizeps', 'quad'], beinb: ['Beinbeuger', 'beinb'], waden: ['Waden', 'waden'], schienbein: ['Schienbein', 'waden'],
};
// Rückfall für Übungen ohne m1 (eigene Übungen, alte Sicherungen): Muskelgruppe → feine Muskeln
const FINE = { brust: [['brust'], ['trizeps', 'schulter_v']], lat: [['lat'], ['bizeps']], ruecken: [['ruecken_m'], ['lat', 'bizeps']], schulter: [['schulter_v', 'schulter_s'], ['trizeps']],
  bizeps: [['bizeps'], ['unterarm']], trizeps: [['trizeps'], []], unterarm: [['unterarm'], []], bauch: [['bauch'], ['bauch_s']], ruecken_u: [['ruecken_u'], ['po']],
  po: [['po'], ['beinb']], quad: [['quad'], ['po']], beinb: [['beinb'], ['po']], waden: [['waden'], []], ganz: [['quad', 'po', 'bauch'], ['schulter_v', 'waden']] };
/** Primäre und sekundäre Muskeln einer Übung: { p: [...], s: [...] } – mit Rückfall über die Muskelgruppe e.m. */
export function musclesOf(e) {
  const ok = (l) => (Array.isArray(l) ? l : []).filter((k) => MUSF[k]);
  const p = ok(e && e.m1);
  if (p.length) return { p, s: ok(e.m2).filter((k) => !p.includes(k)) };
  const f = FINE[e && e.m] || [[], []]; return { p: [...f[0]], s: [...f[1]] };
}
/** Gehört die Übung zur Muskelgruppe g (aus MUS)? Zählt die Gruppe e.m und die Gruppen der primären Muskeln. */
export const inGroup = (e, g) => e.m === g || musclesOf(e).p.some((k) => MUSF[k][1] === g);
/** Körperregionen für die Pause: Übungen, deren Hauptmuskeln in derselben Region liegen, warten die Pause ab –
 *  auch ohne gemeinsamen Muskel (nach Pistol Squats z. B. auch Beinbeuger und Waden). */
export const REGION = {
  bein: ['quad', 'beinb', 'po', 'po_s', 'adduktoren', 'waden', 'schienbein'],
  druck: ['brust', 'brust_o', 'schulter_v', 'schulter_s', 'trizeps', 'serratus'],
  zug: ['lat', 'ruecken_m', 'schulter_h', 'bizeps', 'unterarm', 'trapez', 'rotatoren', 'nacken'],
  rumpf: ['bauch', 'bauch_s', 'hueftb', 'ruecken_u'],
};
const REG_OF = Object.fromEntries(Object.entries(REGION).flatMap(([r, l]) => l.map((k) => [k, r])));
export const regionsOf = (e) => [...new Set(musclesOf(e).p.map((k) => REG_OF[k]).filter(Boolean))];
/** Wie stark überschneiden sich zwei Übungen? 2 = gleiche primäre Muskeln, 1 = primär der einen arbeitet bei der anderen mit
 *  oder die Hauptmuskeln liegen in derselben Körperregion (REGION), 0 = getrennt.
 *  Gedacht für „in der Pause eine andere Übung machen“: geeignet ist eine Übung mit overlap 0.
 *  Dehnen und Mobility (Muster mob) belasten nicht und sind immer frei. */
export function overlap(a, b) {
  if (!a || !b || a.p === 'mob' || b.p === 'mob') return 0;
  const x = musclesOf(a), y = musclesOf(b), has = (l, m) => l.some((k) => m.includes(k));
  if (has(x.p, y.p)) return 2;
  if (has(x.p, y.s) || has(y.p, x.s)) return 1;
  const ry = regionsOf(b); return regionsOf(a).some((r) => ry.includes(r)) ? 1 : 0;
}
export const EQ = { none: 'Ohne Gerät', bar: 'Klimmzugstange', dip: 'Barren / Dip-Stangen', ring: 'Ringe', kh: 'Kurzhanteln', kb: 'Kettlebell', lh: 'Langhantel', masch: 'Maschinen', kabel: 'Kabelzug', band: 'Widerstandsbänder', thera: 'Theraband / Miniband', box: 'Plyo-Box', rolle: 'Faszienrolle', ball: 'Gymnastikball', rad: 'Bauchroller', seil: 'Springseil', ausd: 'Cardiogerät' };
export const CAT = { c: 'Calisthenics', k: 'Kraft', a: 'Ausdauer', m: 'Mobility', p: 'Physio' };
// Ziel Mobility → Animal Walks & Sprünge: Fortbewegung auf allen vieren und Sprünge (leicht → schwer)
export const ANIMAL = {
  walk: ['baer_halten', 'bear_crawl', 'krebsgang', 'entengang', 'inchworm', 'gorilla', 'robbengang', 'echsengang'],
  jump: ['froschsprung', 'weitsprung', 'seitsprung', 'sprungkniebeuge', 'skater', 'hocksprung', 'einbeinsprung', 'burpees'],
  warm: ['hueft_kreisen', 'katze_kuh', 'weltbeste', 'sprunggelenk_kniend', 'handgelenke', 'tiefe_hocke'],
};
// Körperpartien der Physio-Übungen (Feld z)
export const ZONE = { schulter: 'Schulter', nacken: 'Nacken', ruecken: 'Rücken', huefte: 'Hüfte', knie: 'Knie', fuss: 'Sprunggelenk & Fuß' };
/** Wie stark belastet eine Übung einen Körperbereich (Recovery im normalen Plan)? 2 = trägt die Last, 1 = wird mitbelastet, 0 = frei.
 *  m2/p2: primärer Muskel bzw. Bewegungsmuster → 2; m1: primär oder sekundär beteiligt → 1, m2 als sekundär → 1; p1 → 1.
 *  x: zusätzliche Regel je Übung (z. B. Langhantel auf dem Rücken belastet Schulter und Nacken). Physio und Mobility sind immer frei. */
const RUN = ['laufen', 'sprints', 'seilspringen', 'stepper', 'high_knees', 'hampelmann'];
const heavy = (e) => e.e === 'lh' || e.e === 'kh' || e.e === 'kb';
export const ZLOAD = {
  schulter: { m2: ['schulter_v', 'schulter_s', 'schulter_h', 'rotatoren', 'serratus', 'brust', 'brust_o', 'lat'], m1: ['trizeps', 'bizeps', 'ruecken_m', 'trapez'],
    p2: ['push_h', 'push_v', 'dip', 'pull_v', 'pull_h', 'hang', 'chest_iso', 'delts', 'reardelt', 'lat_iso', 'skill_pl', 'skill_fl', 'skill_mu', 'skill_hs', 'skill_bl', 'skill_ls', 'animal'],
    p1: ['triceps', 'biceps', 'traps', 'carry', 'hiit'], x: (e) => (e.e === 'lh' && ['knee', 'lunge'].includes(e.p) ? 1 : 0) },
  nacken: { m2: ['nacken', 'trapez'], m1: [], p2: ['traps'], p1: ['push_v', 'skill_hs', 'carry'], x: (e) => (e.e === 'lh' && ['knee', 'lunge'].includes(e.p) ? 1 : 0) },
  ruecken: { m2: ['ruecken_u'], m1: ['hueftb'], p2: ['hinge', 'back_ext', 'skill_fl', 'skill_bl'], p1: ['plyo', 'carry', 'animal'],
    x: (e) => (heavy(e) && ['knee', 'lunge', 'pull_h', 'push_v'].includes(e.p) ? 1 : ['burpees', 'sprints', 'kb_thruster', 'laufen'].includes(e.id) ? 1 : 0) },
  huefte: { m2: ['po', 'po_s', 'adduktoren', 'hueftb'], m1: ['beinb', 'quad'], p2: ['knee', 'lunge', 'hinge', 'glute', 'adduct', 'huefte', 'plyo'], p1: ['hiit', 'animal', 'ham_iso', 'quad_iso'],
    x: (e) => (RUN.includes(e.id) ? 1 : 0) },
  knie: { m2: ['quad'], m1: ['beinb', 'adduktoren'], p2: ['knee', 'lunge', 'quad_iso', 'plyo'], p1: ['hiit', 'animal', 'ham_iso'], x: (e) => (RUN.includes(e.id) ? 2 : 0) },
  fuss: { m2: ['waden', 'schienbein'], m1: [], p2: ['calves', 'plyo'], p1: ['knee', 'lunge', 'hiit', 'animal'], x: (e) => (RUN.includes(e.id) ? 2 : 0) },
};
export function zoneLoad(e, z) {
  const L = ZLOAD[z];
  if (!L || !e || e.p === 'physio' || e.p === 'mob') return 0;
  const { p, s } = musclesOf(e);
  let v = Math.max(L.x(e), L.p2.includes(e.p) ? 2 : L.p1.includes(e.p) ? 1 : 0);
  if (p.some((k) => L.m2.includes(k))) v = 2;
  else if (p.some((k) => L.m1.includes(k)) || s.some((k) => L.m2.includes(k))) v = Math.max(v, 1);
  return v;
}
/** Recovery im normalen Plan: wie der Bereich in den übrigen Einheiten belastet werden darf. */
export const RLOAD = { schonen: ['Schonen', 'Übungen, die den Bereich belasten, fallen raus oder werden getauscht.'], leicht: ['Leicht', 'Nur leichte Varianten und ein Satz weniger, wenn der Bereich mitarbeitet.'], normal: ['Normal', 'Der Bereich wird ganz normal mittrainiert.'] };
export const RMODE = { tage: ['Eigene Reha-Tage', 'Einzelne Trainingstage nur für den Bereich, an den anderen Tagen dein normales Training.'], block: ['In jedem Training', 'Jede Einheit beginnt mit 2–3 Physio-Übungen für den Bereich.'], nur: ['Nur Recovery', 'Ein reiner Reha-Plan für den Bereich, ohne anderes Training.'] };
export const LVL = ['', 'Einsteiger', 'Fortgeschritten', 'Profi'];
// Trainingsort mit Grundausstattung; dazu wählt man optional zusätzliche Geräte (S.profile.extra). Zuhause = keine Stangen.
export const EQ_SETS = [
  { id: 'heim', n: 'Zuhause', d: 'Ohne Stangen – Geräte unten ergänzen', eq: [] },
  { id: 'park', n: 'Fitnesspark', d: 'Klimmzugstange und Dip-Stangen', eq: ['bar', 'dip'] },
  { id: 'studio', n: 'Fitnessstudio', d: 'Alle gängigen Geräte', eq: ['bar', 'dip', 'kh', 'kb', 'lh', 'masch', 'kabel', 'band', 'thera', 'box', 'rolle', 'ball', 'ausd', 'seil', 'rad'] },
];
/** Geräte, die man zusätzlich zum Ort auswählen kann (Reihenfolge der Auswahl-Chips). */
export const EQ_EXTRA = ['band', 'thera', 'box', 'rolle', 'ball', 'kh', 'kb', 'bar', 'dip', 'ring', 'seil', 'rad', 'ausd', 'lh'];
/** Ort (alte Ids: nix = ohne Geräte → Zuhause) */
export const placeOf = (id) => EQ_SETS.find((x) => x.id === (id === 'nix' ? 'heim' : id)) || null;
/** Alle verfügbaren Geräte: Grundausstattung des Ortes + Zusatzgeräte. */
export const eqOf = (set, extra) => [...new Set([...(placeOf(set) || { eq: [] }).eq, ...(extra || [])])];
/** Kurzbeschreibung, z. B. „Zuhause + Widerstandsbänder, Faszienrolle“ */
export function eqLabel(set, extra) {
  const pl = placeOf(set), add = (extra || []).filter((k) => EQ[k] && !(pl && pl.eq.includes(k)));
  return (pl ? pl.n : 'Eigene Ausstattung') + (add.length ? ' + ' + (add.length > 2 ? add.length + ' Geräte' : add.map((k) => EQ[k]).join(', ')) : '');
}
// Bänder sind untereinander austauschbar: ein Theraband reicht für leichte Band-Übungen, ein Widerstandsband für Physio-Übungen mit Theraband.
const SAME = { band: 'thera', thera: 'band' };
// Kleingeräte, die im Plan-Vorschlag keinen Vorrang vor Körpergewichts-Übungen bekommen
const LIGHT = ['none', 'box', 'rolle', 'thera', 'ball'];
/** Ist die Übung mit diesen Geräten machbar? eq = Set oder Liste der Geräte (ohne Gerät ist immer dabei). */
export const canDo = (e, eq) => { const h = (k) => k === 'none' || (eq.has ? eq.has(k) : eq.includes(k)); return h(e.e) || (SAME[e.e] && h(SAME[e.e])); };


export const GOALS = [
  { id: 'calis', n: 'Calisthenics', icon: '🤸', star: 1, d: 'Kraft und Körperbeherrschung mit dem eigenen Gewicht – von der ersten Liegestütze bis zu Muscle-up, Handstand und Planche.',
    focus: [
      { id: 'grund', n: 'Grundlagen & Kraft', d: 'Drücken, Ziehen, Beine, Rumpf – das Fundament' },
      { id: 'mu', n: 'Skill: Muscle-up', d: 'Explosive Zugkraft und der Übergang über die Stange' },
      { id: 'hs', n: 'Skill: Handstand', d: 'Balance, Schulterkraft, Handstand-Liegestütze' },
      { id: 'fl', n: 'Skill: Front Lever', d: 'Waagerecht unter der Stange hängen' },
      { id: 'pl', n: 'Skill: Planche', d: 'Waagerecht auf den Händen schweben' },
      { id: 'ls', n: 'Skill: L-Sit & Rumpf', d: 'Stützkraft und ein eiserner Bauch' },
      { id: 'pistol', n: 'Skill: Pistol Squat', d: 'Einbeinige Kniebeuge – starke Beine ohne Gewichte' },
    ] },
  { id: 'muskel', n: 'Muskelaufbau', icon: '💪', d: 'Mehr Muskelmasse: mittlere Wiederholungen, genug Sätze, stetig steigern.',
    focus: [
      { id: 'auto', n: 'Ausgewogen', d: 'Aufteilung passend zu deinen Trainingstagen' },
      { id: 'ok', n: 'Schwerpunkt Oberkörper', d: 'Brust, Rücken, Schultern, Arme' },
      { id: 'uk', n: 'Schwerpunkt Beine & Po', d: 'Oberschenkel, Gesäß, Waden' },
    ] },
  { id: 'kraft', n: 'Maximalkraft', icon: '🏋️', d: 'Stärker werden in den großen Grundübungen: schwere Gewichte, wenige Wiederholungen, lange Pausen.',
    focus: [{ id: 'auto', n: 'Grundübungen 5×5', d: 'Kniebeuge, Drücken, Ziehen, Heben' }] },
  { id: 'fett', n: 'Fettabbau', icon: '🔥', d: 'Viel Energie verbrauchen und Muskeln erhalten: Kraftzirkel mit kurzen Pausen plus Ausdauer.',
    focus: [
      { id: 'zirkel', n: 'Kraftzirkel + HIIT', d: 'Kurze Pausen, hoher Puls' },
      { id: 'mix', n: 'Kraft + Ausdauer im Wechsel', d: 'Krafttage und lockere Ausdauertage' },
    ] },
  { id: 'ausdauer', n: 'Ausdauer', icon: '🏃', d: 'Herz und Kreislauf stärken: längere gleichmäßige Einheiten und knackige Intervalle.',
    focus: [
      { id: 'grund', n: 'Grundlagenausdauer', d: 'Länger und locker' },
      { id: 'hiit', n: 'Intervalle (HIIT)', d: 'Kurz und hart' },
    ] },
  { id: 'beweglich', n: 'Mobility', icon: '🧘', d: 'Geschmeidiger werden, Verspannungen lösen, besser regenerieren – oder spielerisch in Bewegung kommen mit Animal Walks und Sprüngen.',
    focus: [
      { id: 'ganz', n: 'Ganzer Körper', d: 'Runde für alle Bereiche' },
      { id: 'unten', n: 'Hüfte & Beine', d: 'Für tiefe Hocke und Spagat-Richtung' },
      { id: 'oben', n: 'Schultern & Rücken', d: 'Gegen den Schreibtisch-Rücken' },
      { id: 'animal', n: 'Animal Walks & Sprünge', d: 'Bärengang, Krebsgang, Entengang, Gorilla, Echse – dazu Frog Jumps und andere Sprünge' },
    ] },
  { id: 'recovery', n: 'Recovery', icon: '🌿', d: 'Erholen und Beschwerden vorbeugen: Physio-Übungen für Schulter, Nacken, Rücken, Hüfte, Knie und Sprunggelenk – dazu lockere Bewegung und Dehnen.',
    focus: [
      { id: 'physio', n: 'Physio Ganzkörper', d: 'Alle Körperpartien im Wechsel' },
      { id: 'schulter', n: 'Schulter', d: 'Rotatorenmanschette und Schulterblatt: Außenrotation, Wand-Engel, Y-Heben' },
      { id: 'nacken', n: 'Nacken', d: 'Kinn einziehen, Kopf drehen und neigen – gegen den Handy-Nacken' },
      { id: 'ruecken', n: 'Rücken', d: 'Bird Dog, Beckenkippen, Rotation und Streckung' },
      { id: 'huefte', n: 'Hüfte', d: 'Hüftabduktoren und Gesäß für stabile Beine' },
      { id: 'knie', n: 'Knie', d: 'Oberschenkel kräftigen, Knie beweglich halten' },
      { id: 'fuss', n: 'Sprunggelenk & Fuß', d: 'Gleichgewicht, Waden und Beweglichkeit im Sprunggelenk' },
      { id: 'aktiv', n: 'Aktive Erholung', d: 'Lockeres Ausdauertraining im Wechsel mit Mobility' },
      { id: 'mobil', n: 'Mobility & Dehnen', d: 'Gelenke lockern und Muskeln dehnen, ganz ohne Puls hochzutreiben' },
    ] },
  { id: 'fit', n: 'Allgemeine Fitness', icon: '⚡', d: 'Von allem etwas: Kraft, Ausdauer und Beweglichkeit für einen gesunden Alltag.',
    focus: [{ id: 'auto', n: 'Rundum fit', d: 'Ganzkörper-Kraft mit kurzem Ausdauer-Teil' }] },
];

// Skill-Pfade: Stufen von leicht nach schwer
export const SKILLS = {
  mu: { n: 'Muscle-up', chain: ['klimmzug', 'explosiv_klimmzug', 'dips', 'stangen_dips', 'mu_neg', 'muscle_up', 'ring_mu'] },
  hs: { n: 'Handstand', chain: ['pike_pu', 'crow', 'wall_walk', 'hs_wand', 'hs_frei', 'hspu_wand', 'hspu_frei'] },
  fl: { n: 'Front Lever', chain: ['australian', 'klimmzug', 'fl_tuck', 'fl_adv', 'fl_ein', 'fl_straddle', 'front_lever'] },
  pl: { n: 'Planche', chain: ['pl_lean', 'crow', 'pseudo_planche_pu', 'pl_tuck', 'pl_adv', 'pl_straddle', 'planche'] },
  ls: { n: 'L-Sit & Rumpf', chain: ['knieheben_haeng', 'lsit_tuck', 'lsit_ein', 'lsit', 'beinheben_haeng', 'toes_to_bar', 'vsit'] },
  pistol: { n: 'Pistol Squat', chain: ['kniebeuge_kg', 'ausfallschritt', 'bulgarian_kg', 'pistol_box', 'cossack', 'shrimp', 'pistol'] },
  bl: { n: 'Back Lever', chain: ['dead_hang', 'skin_cat', 'bl_tuck', 'back_lever'] },
};

// Varianten: Übungen derselben Bewegung (leichter/schwerer, einbeinig/einarmig, ohne Gewicht, mit Band/Hantel).
// Eine Übung darf in mehreren Gruppen stehen; die Skill-Pfade zählen zusätzlich als Gruppe.
export const VARIANTS = [
  ['zug_band_aussen', 'zug_band_innen'],
  ['ball_wand_kreisen', 'ball_wand_hoch'],
  ['rudern_band_brust', 'saege_rudern_band'],
  ['hip_thrust', 'hip_thrust_kg', 'hip_thrust_1', 'hip_thrust_kh', 'glute_bridge', 'einbein_bridge', 'glute_bridge_hoch', 'glute_bridge_kh'],
  ['liegestuetz', 'knie_liegestuetz', 'erhoehte_liegestuetz', 'weite_liegestuetz', 'enge_liegestuetz', 'decline_liegestuetz', 'archer_liegestuetz', 'explosiv_liegestuetz', 'ring_liegestuetz', 'einarm_liegestuetz', 'pseudo_planche_pu'],
  ['bankdruecken', 'kh_bankdruecken', 'kh_bodenpresse', 'schraegbank_lh', 'kh_schraegbank', 'enges_bankdruecken', 'brustpresse', 'liegestuetz'],
  ['kh_fliegende', 'kabel_cross', 'butterfly'],
  ['knie_bank_dips', 'bank_dips', 'erhoehte_bank_dips', 'stuetz', 'dip_neg', 'dips', 'ring_dips', 'stangen_dips'],
  ['pike_pu', 'erhoehte_pike_pu', 'hspu_wand', 'hspu_frei', 'band_schulterdruecken', 'kh_schulterdruecken', 'kh_schulter_1', 'arnold_press', 'kb_press', 'schulterdruecken_lh', 'schulterpresse'],
  ['seitheben', 'band_seitheben', 'kabel_seitheben', 'frontheben'],
  ['band_pull_apart', 'band_face_pull', 'face_pull', 'reverse_fly', 'reverse_butterfly'],
  ['scap_pull', 'band_klimmzug', 'neg_klimmzug', 'chinup', 'klimmzug', 'weite_klimmzug', 'explosiv_klimmzug', 'archer_klimmzug', 'gewichts_klimmzug', 'einarm_klimmzug', 'latzug', 'latzug_eng'],
  ['tisch_rudern', 'australian', 'ring_rudern', 'band_rudern', 'kh_rudern', 'kh_rudern_beid', 'kb_rudern', 'lh_rudern', 'tbar', 'kabelrudern', 'ruder_masch'],
  ['kh_curl', 'kh_curl_wechsel', 'hammer_curl', 'konz_curl', 'band_curl', 'lh_curl', 'sz_curl', 'kabel_curl'],
  ['band_trizeps', 'trizeps_kabel', 'trizeps_seil', 'kh_trizeps_kopf', 'kh_trizeps_1', 'skullcrusher', 'kickback', 'enge_liegestuetz', 'bank_dips'],
  ['kniebeuge_kg', 'sumo_kniebeuge', 'band_kniebeuge', 'goblet', 'kniebeuge_kh', 'kb_sumo', 'kniebeuge', 'frontkniebeuge', 'sprungkniebeuge', 'wandsitzen', 'beinpresse', 'hackenschmidt'],
  ['ausfallschritt', 'rueck_ausfall', 'kh_ausfallschritt', 'lh_ausfall', 'bulgarian_kg', 'bulgarian', 'step_up', 'step_up_kh', 'cossack'],
  ['einbein_rdl_kg', 'einbein_rdl_kh', 'einbein_rdl', 'band_rdl', 'kh_rdl', 'rdl', 'kreuzheben', 'sumo', 'good_morning', 'kb_swing'],
  ['slider_curl', 'nordic', 'beinbeuger', 'beinbeuger_sitz'],
  ['beinstrecker', 'sissy', 'nordic_squat'],
  ['wadenheben', 'wadenheben_1', 'kh_wadenheben', 'wadenheben_masch', 'wadenheben_sitz'],
  ['plank', 'plank_hoch', 'plank_bein', 'seitstuetz', 'hollow'],
  ['crunch', 'situp', 'bicycle', 'russian_twist', 'russian_twist_kh', 'kabel_crunch', 'v_ups'],
  // Mobility: ähnliche Dehnungen für dieselbe Stelle
  ['hueftbeuger', 'couch_stretch', 'eidechse', 'weltbeste'],
  ['po_dehnen', 'taube', 'hueft_9090', 'hueft_9090_wechsel', 'happy_baby'],
  ['schmetterling', 'frosch', 'seit_adduktor', 'pancake'],
  ['beinb_dehnen', 'beinb_stehend', 'beinb_liegend', 'hocke_strecken', 'bein_schwingen'],
  ['waden_dehnen', 'wade_stufe', 'sprunggelenk_kniend', 'schienbein'],
  ['hueft_kreisen', 'hueft_tor', 'bein_schwingen_seit', 'knie_pendeln'],
  // Animal Walks und Sprünge
  ['baer_halten', 'bear_crawl', 'krebsgang', 'entengang', 'gorilla', 'robbengang', 'echsengang', 'inchworm'],
  ['froschsprung', 'weitsprung', 'sprungkniebeuge', 'hocksprung', 'box_jump'],
  ['seitsprung', 'skater', 'einbeinsprung'],
  ['reverse_crunch', 'beinheben_liegend', 'knieheben_haeng', 'beinheben_haeng', 'toes_to_bar', 'scheibenwischer'],
];
/** Einseitige Übungen (ein Arm oder ein Bein, Dehnung je Seite): im Training zählt jeder Satz links und rechts getrennt.
 *  Abwechselnde Übungen (Ausfallschritte, Curls im Wechsel …) stehen bewusst nicht drin. Feld u an der Übung (0/1) überschreibt die Liste. */
export const UNI = new Set(['einarm_liegestuetz', 'kh_schulter_1', 'einarm_klimmzug', 'kh_rudern', 'kh_trizeps_1', 'kickback',
  'pistol_box', 'shrimp', 'pistol', 'bulgarian_kg', 'bulgarian', 'step_up', 'step_up_kh', 'einbein_bridge', 'kickback_po', 'hip_thrust_1',
  'einbein_rdl_kg', 'einbein_rdl', 'einbein_rdl_kh', 'wadenheben_1', 'seitstuetz', 'lsit_ein', 'fl_ein', 'einbeinsprung',
  'weltbeste', 'hueftbeuger', 'beinb_dehnen', 'quad_dehnen', 'waden_dehnen', 'po_dehnen', 'taube', 'brust_dehnen', 'schulter_dehnen', 'trizeps_dehnen',
  'hueft_9090', 'beinb_stehend', 'beinb_liegend', 'sprunggelenk_kniend', 'couch_stretch', 'bein_schwingen', 'bein_schwingen_seit', 'eidechse',
  'aussenrot_band', 'innenrot_band', 'aussenrot_90', 'pendel', 'nacken_seit', 'knie_brust', 'hueft_abd', 'fire_hydrant', 'bein_gestreckt',
  'knie_strecken', 'step_down', 'einbeinstand', 'waden_exz', 'knie_wand']);
const UNI_WORDS = /einarm|einbein|einseitig|single|one[- ]?(arm|leg)|unilateral|seitstütz|side plank|bulgar|pistol/i;
/** Ist die Übung einseitig? Eigene Übungen ohne Angabe: nach Schlüsselwörtern im Namen. */
export const isUni = (e) => !e ? false : e.u != null ? !!+e.u : UNI.has(e.id) || (!!e.own && UNI_WORDS.test(e.n || ''));

/** Alle Varianten einer Übung (ohne sie selbst), in der Reihenfolge leicht → schwer der ersten passenden Gruppe. */
export function variantsOf(id) {
  const out = [];
  for (const g of VARIANTS.concat(Object.values(SKILLS).map((s) => s.chain))) if (g.includes(id)) for (const x of g) if (x !== id && !out.includes(x)) out.push(x);
  return out;
}

const T = {
  A: ['Ganzkörper A', [['push_h', 'main'], ['pull_v', 'main'], ['knee', 'main'], ['hinge', 'acc'], ['push_v', 'acc'], ['core', 'core']]],
  B: ['Ganzkörper B', [['push_v', 'main'], ['pull_h', 'main'], ['lunge', 'main'], ['glute hinge', 'acc'], ['dip triceps', 'acc'], ['core_s', 'core']]],
  C: ['Ganzkörper C', [['dip push_h', 'main'], ['pull_v', 'main'], ['hinge knee', 'main'], ['lunge', 'acc'], ['reardelt delts', 'iso'], ['core', 'core']]],
  U: ['Oberkörper', [['push_h', 'main'], ['pull_v', 'main'], ['push_v', 'acc'], ['pull_h', 'acc'], ['biceps', 'iso'], ['triceps', 'iso']]],
  L: ['Unterkörper', [['knee', 'main'], ['hinge', 'main'], ['lunge', 'acc'], ['ham_iso glute', 'iso'], ['calves', 'iso'], ['core', 'core']]],
  PUSH: ['Drücken', [['push_h', 'main'], ['push_v', 'main'], ['dip chest_iso push_h', 'acc'], ['delts', 'iso'], ['triceps', 'iso']]],
  PULL: ['Ziehen', [['pull_v', 'main'], ['pull_h', 'main'], ['pull_v lat_iso', 'acc'], ['reardelt', 'iso'], ['biceps', 'iso'], ['core', 'core']]],
  L2: ['Unterkörper B', [['hinge', 'main'], ['glute', 'main'], ['lunge knee', 'acc'], ['ham_iso', 'iso'], ['calves adduct', 'iso'], ['core_s', 'core']]],
  U2: ['Oberkörper B', [['push_v', 'main'], ['pull_h', 'main'], ['dip push_h', 'acc'], ['pull_v', 'acc'], ['delts reardelt', 'iso'], ['core', 'core']]],
  LEGS: ['Beine', [['knee', 'main'], ['hinge', 'main'], ['lunge', 'acc'], ['ham_iso glute', 'iso'], ['calves', 'iso'], ['core_s', 'core']]],
};
const SPLIT = { 1: 'A', 2: 'AB', 3: 'ABC', 4: 'ULUL', 5: ['PUSH', 'PULL', 'LEGS', 'U', 'L'], 6: ['PUSH', 'PULL', 'LEGS', 'PUSH', 'PULL', 'LEGS'] };
const CARDIO_MIN = [0, 20, 30, 40];

/** Pausen in Sekunden je Kategorie für [–, Einsteiger, Fortgeschritten, Profi].
 *  Grundlage: ACSM Position Stand 2009, NSCA Essentials (4. Aufl.), Grgic 2017/2018, Schoenfeld 2016,
 *  Singer 2024 (Meta-Analyse Hypertrophie), Buchheit & Laursen 2013 (HIIT), ACSM 2011 (Dehnen).
 *  Kraft: je erfahrener/schwerer, desto länger. Zirkel/HIIT/Animal: je fitter, desto kürzer.
 *  Seit v2.13 bestimmt für Kraft/Calisthenics/Skills die Belastung (LOAD/loadOf) die Pause; die Kraft-Zeilen bleiben als Nachschlagewert. */
export const REST = {
  kraftMain: [0, 120, 180, 210], kraftAcc: [0, 90, 120, 150],
  grund: [0, 90, 120, 150], iso: [0, 60, 75, 90], skill: [0, 120, 150, 180],
  fit: [0, 60, 75, 90], zirkel: [0, 45, 30, 30], hiit: [0, 60, 30, 15], plyo: [0, 60, 90, 120],
  animal: [0, 45, 30, 30], mob: [0, 10, 10, 10], physio: [0, 30, 30, 45], cardio: [0, 0, 0, 0],
};
/** Anspruchsvolle Calisthenics-Skills, die im Muster als Grundübung laufen (Drücken/Ziehen/Beine/Rumpf),
 *  aber nahe am Maximum und technisch fordernd sind: Pause wie Skills. */
export const SKILL_X = new Set(['pistol', 'pistol_box', 'shrimp', 'hspu_wand', 'hspu_frei', 'pseudo_planche_pu',
  'einarm_liegestuetz', 'archer_liegestuetz', 'einarm_klimmzug', 'archer_klimmzug', 'explosiv_klimmzug', 'dragon_flag', 'nordic', 'nordic_squat']);
/** Belastung einer Übung → Pause (v2.13): schwer 3 Minuten, normal 1,5 Minuten, leicht 45 Sekunden.
 *  Gilt für Kraft, Calisthenics und Skills. Zirkel/Fitness-Ziel behalten ihre kurzen Pausen, außer bei schweren Übungen.
 *  HIIT, Animal Walks, Mobility, Physio und Ausdauer haben eigene Werte (REST). */
export const LOAD = { 3: ['schwer', 180], 2: ['normal', 90], 1: ['leicht', 45] };
/** Isolations- und Rumpfmuster: kleine Muskeln, wenig Gesamtbelastung. */
const ISO_P = ['chest_iso', 'delts', 'reardelt', 'biceps', 'forearm', 'calves', 'quad_iso', 'ham_iso', 'adduct', 'lat_iso', 'traps', 'core', 'core_s'];
/** Langhantel-Grundübungen ab Stufe Fortgeschritten zählen als schwer. */
const BIG_P = ['knee', 'hinge', 'lunge', 'push_h', 'push_v', 'pull_h', 'pull_v'];
const OWN_REST = ['physio', 'cardio', 'mob', 'animal', 'hiit'];
/** Belastungsstufe 1–3 (LOAD) einer Übung für jemanden der Stufe lvl.
 *  schwer: Profi-Übung (Stufe 3), anspruchsvoller Skill (SKILL_X, Skill-Pfade ab Stufe 2), Langhantel-Grundübung ab Stufe 2,
 *          Hauptübung beim Ziel Kraft, oder eine Grundübung über der eigenen Stufe.
 *  leicht: Isolation und Rumpf (ISO_P bzw. kind iso/core) der Stufe Einsteiger bzw. unter der eigenen Stufe.
 *  normal: alles andere. */
export function loadOf(ex, lvl = 2, kind = 'acc', goal = 'muskel') {
  const p = ex.p || '', l = ex.l || 1, me = Math.max(1, lvl || 2);
  // Trizeps: nur Kabel/Band/Kurzhantel sind Isolation – Dips, enge Liegestütze und enges Bankdrücken sind Grundübungen
  const iso = ISO_P.includes(p) || (p === 'triceps' && ['kabel', 'band', 'kh'].includes(ex.e)) || ((kind === 'iso' || kind === 'core') && !BIG_P.includes(p) && p !== 'triceps');
  if (OWN_REST.includes(p)) return l >= 3 && p === 'hiit' ? 2 : 1;
  if (l >= 3 || SKILL_X.has(ex.id) || (p.startsWith('skill') && l >= 2)) return 3;
  if (ex.e === 'lh' && BIG_P.includes(p) && l >= 2) return 3;
  if (goal === 'kraft' && kind === 'main') return 3;
  if (!iso && l > me) return 3;
  if (iso && (l === 1 || l < me)) return 1;
  return 2;
}

/** Pausen-Kategorie einer Übung im Plan (kind = main/acc/iso/core, goal = Ziel-Id). */
export function restCat(ex, kind = 'acc', goal = 'muskel') {
  const p = ex.p || '';
  if (p === 'physio') return 'physio';
  if (p === 'cardio') return 'cardio';
  if (p === 'mob') return 'mob';
  if (p === 'animal') return 'animal';
  if (p === 'hiit') return 'hiit';
  if (p === 'plyo') return 'plyo';
  if (p.startsWith('skill') || SKILL_X.has(ex.id)) return 'skill';
  if (goal === 'fett') return 'zirkel';
  if (goal === 'fit') return 'fit';
  if (kind === 'iso' || kind === 'core') return 'iso';
  if (goal === 'kraft') return kind === 'main' ? 'kraftMain' : 'kraftAcc';
  if (ex.t) return 'fit';
  return 'grund';
}

/** Voreingestellte Pause (s): schwere Übungen immer 180 s; sonst nach Belastung (LOAD), bei Zirkel/Fitness/Sprüngen kürzer nach REST. */
export function restFor(ex, lvl = 2, kind = 'acc', goal = 'muskel') {
  const c = restCat(ex, kind, goal), l = Math.min(3, Math.max(1, lvl || 2));
  if (OWN_REST.includes(c)) return REST[c][l];
  const b = loadOf(ex, lvl, kind, goal);
  if (b === 3) return LOAD[3][1];
  if (c === 'plyo') return REST.plyo[l];
  if (c === 'zirkel' || c === 'fit') return Math.min(REST[c][l], LOAD[b][1]);
  return LOAD[b][1];
}

/** Standard-Vorgabe für eine einzelne Übung (auch beim Hinzufügen von Hand). */
export function defItem(ex, lvl = 2, kind = 'acc', goal = 'muskel') {
  if (!ex) return null;
  const it = { ex: ex.id, t: ex.t, sets: 3, tgt: 10, w: 0, rest: restFor(ex, lvl, kind, goal) };
  if (kind === 'main') it.main = 1; // für „Pausen nach Belastung neu setzen“
  if (ex.p === 'physio') return Object.assign(it, ex.t ? { sets: 2, tgt: [0, 30, 40, 45][lvl] } : { sets: 3, tgt: [0, 12, 15, 15][lvl] });
  if (ex.t) {
    if (ex.p === 'cardio') Object.assign(it, { sets: 1, tgt: CARDIO_MIN[lvl] * 60 });
    else if (ex.p === 'mob') Object.assign(it, { sets: 2, tgt: 45 });
    else if (ex.p === 'animal') Object.assign(it, { sets: 3, tgt: [0, 20, 30, 40][lvl] });
    else if (ex.p === 'hiit') Object.assign(it, { sets: 4, tgt: 30 });
    else if (ex.p.startsWith('skill')) Object.assign(it, { sets: 5, tgt: ex.l >= lvl ? 10 : 20 });
    else Object.assign(it, { tgt: ex.l >= lvl && ex.l > 1 ? 25 : [0, 30, 45, 60][lvl] });
    return it;
  }
  const hard = ex.c === 'c' && ex.l >= lvl && ex.l > 1;
  if (goal === 'kraft') Object.assign(it, kind === 'main' ? { sets: 5, tgt: 5 } : kind === 'core' ? { tgt: 12 } : { tgt: 8 });
  else if (goal === 'fett') Object.assign(it, { tgt: 15 });
  else if (goal === 'calis') Object.assign(it, kind === 'main' ? { sets: 4, tgt: 8 } : kind === 'core' ? { tgt: 12 } : { tgt: 10 });
  else if (goal === 'fit') Object.assign(it, { tgt: 12 });
  else Object.assign(it, kind === 'main' ? { sets: lvl > 1 ? 4 : 3, tgt: 8 } : kind === 'iso' ? { tgt: 12 } : kind === 'core' ? { tgt: 15 } : { tgt: 10 });
  if (hard) it.tgt = Math.min(it.tgt, ex.l === 3 ? 5 : kind === 'main' ? 6 : 10);
  if (ex.p === 'plyo' || ex.p === 'hiit') Object.assign(it, { tgt: 12 });
  return it;
}

/** Plan-Vorschlag. o = { goal, focus, lvl, eq: [..], days, done: {id: true} }, all = Übungsliste */
export function generate(o, all) {
  // Recovery für einen Bereich (o.rz): nur Reha → Recovery-Plan; sonst normales Training mit Reha-Tagen (tage) oder Reha-Block (block)
  const rz = ZONE[o.rz] && o.goal !== 'recovery' ? o.rz : null, rmode = rz ? (RMODE[o.rmode] ? o.rmode : 'tage') : null, rload = rz && RLOAD[o.rload] ? o.rload : 'schonen';
  if (rmode === 'nur') return Object.assign(generate({ ...o, goal: 'recovery', focus: rz, rz: null }, all), { rz, rmode });
  const total = o.days, rdays = rmode === 'tage' ? Math.max(1, Math.min(o.rdays || 1, 3, total - 1)) : 0;
  if (rdays) o = { ...o, days: total - rdays };
  const G = GOALS.find((g) => g.id === o.goal), F = G.focus.find((f) => f.id === o.focus) || G.focus[0];
  const body = o.goal === 'calis', eq = new Set(['none', ...(o.eq || eqOf(o.set, o.extra)).filter((x) => !body || ['bar', 'dip', 'ring'].includes(x))]), lvl = o.lvl, by = Object.fromEntries(all.map((e) => [e.id, e]));
  const used = new Set(), subs = new Map(); let day = new Set();
  // Darf die Übung bei Recovery im übrigen Training vorkommen? Schonen: gar nicht belastet; Leicht: Hauptlast nur mit der leichtesten Stufe
  const fits = (e) => { if (!rz || rload === 'normal') return true; const v = zoneLoad(e, rz); return rload === 'schonen' ? v === 0 : v < 2 || (e.l === 1 && !e.p.startsWith('skill')); };
  const okBase = (e) => canDo(e, eq) && e.l <= lvl;
  const ok = (e) => okBase(e) && fits(e);
  // Faszienrolle (falls vorhanden): je Mobility-/Recovery-Tag zuerst zwei Übungen, passend zum Schwerpunkt, von Tag zu Tag andere
  const roll = (want, n, off) => {
    const p = all.filter((e) => e.e === 'rolle' && ok(e)), fit = want ? p.filter((e) => want.includes(e.m)) : p;
    const l = fit.length >= n ? fit.map((e, i, f) => f[(off + i) % f.length]) : [...fit, ...p.filter((e) => !fit.includes(e))];
    return l.slice(0, n).map((e) => defItem(e, lvl));
  };
  const SUB = 'core_s core glute ham_iso quad_iso adduct calves back_ext biceps forearm'.split(' ');
  const SUBFOR = { hinge: 'glute ham_iso back_ext', knee: 'quad_iso glute adduct', lunge: 'glute adduct quad_iso', glute: 'ham_iso adduct', push_v: 'push_h delts', push_h: 'chest_iso triceps', pull_h: 'pull_v reardelt', pull_v: 'pull_h lat_iso', core: 'core_s', core_s: 'core' };
  // Bei „Schonen“ wird die Woche umgebaut: Schulter/Nacken → nur Unterkörper-Tage, Knie/Hüfte/Fuß → nur Oberkörper-Tage
  const remap = (k, i) => (!rz || rload !== 'schonen' ? k : ['schulter', 'nacken'].includes(rz) ? (i % 2 ? 'L2' : 'L') : ['knie', 'huefte', 'fuss'].includes(rz) ? (i % 2 ? 'U2' : 'U') : k);
  const pick = (pats, f) => {
    const ps = pats.split(' ');
    const best = (list, fit) => {
      let b = null, bs = -1e9;
      all.forEach((e, i) => {
        if (!list.includes(e.p) || !okBase(e) || day.has(e.id) || (fit && !fits(e))) return;
        let s = e.l * 10 - i * 0.001 - list.indexOf(e.p) * 3;
        if (body ? e.c === 'c' : !LIGHT.includes(e.e) && eq.has(e.e)) s += 100;
        if (!body && o.goal !== 'fett' && (e.e === 'lh' || e.e === 'kh')) s += 4;
        if (used.has(e.id)) s -= 60;
        if (s > bs) bs = s, b = e;
      });
      return b;
    };
    const plain = rz ? best(ps, false) : null;
    let b = best(ps, true);
    // Bei Recovery: passt nichts aus dem Muster, kommt eine Übung für einen freien Bereich (nicht bei Ausdauer)
    if (!b && plain && !ps.some((x) => ['cardio', 'hiit', 'plyo', 'animal'].includes(x))) b = best(ps.flatMap((x) => (SUBFOR[x] || '').split(' ')).filter(Boolean), true) || best(SUB, true);
    if (b) { used.add(b.id); day.add(b.id); if (plain && plain.id !== b.id && !fits(plain)) subs.set(b.id, plain.id); }
    return b;
  };
  const build = (key, extra) => {
    const [name, slots] = T[key], items = []; day = new Set();
    for (const [pats, kind] of slots) { const e = pick(pats); if (e) items.push(defItem(e, lvl, kind, o.goal)); }
    return { name, items: items.concat(extra || []) };
  };
  const cardio = (min) => { const e = pick('cardio'); const it = defItem(e, lvl); if (it && min) it.tgt = min * 60; return it; };
  const hiit = (n) => { const r = []; for (let i = 0; i < n; i++) { const e = pick('hiit plyo'); if (e) r.push(defItem(e, lvl)); } return r; };
  const number = (days) => { const c = {}; days.forEach((d) => c[d.name] = (c[d.name] || 0) + 1); const k = {}; days.forEach((d) => { if (c[d.name] > 1) { k[d.name] = (k[d.name] || 0) + 1; d.name += ' ' + k[d.name]; } }); return days; };
  // Physio: erst die gewählte Partie, dann die Nachbarn; die Übungen wechseln von Tag zu Tag
  const NEAR = { schulter: ['schulter', 'nacken'], nacken: ['nacken', 'schulter', 'ruecken'], ruecken: ['ruecken', 'nacken', 'huefte'], huefte: ['huefte', 'ruecken', 'knie'], knie: ['knie', 'huefte', 'fuss'], fuss: ['fuss', 'knie'] };
  const physio = (zs, n, off) => {
    const r = [];
    for (const z of zs) { const p = all.filter((e) => e.p === 'physio' && e.z === z && ok(e)); for (let k = 0; k < p.length && r.length < n; k++) { const e = p[(off + k) % p.length]; if (!r.some((x) => x.ex === e.id)) r.push(defItem(e, lvl)); } }
    return r;
  };
  let days = [];
  let keys = [...SPLIT[o.days]];

  if (o.goal === 'beweglich' && F.id === 'animal') {
    // je Tag: 2 zum Aufwärmen, 4 Animal Walks, 3 Sprünge – von Tag zu Tag andere Auswahl
    const ls = (k) => ANIMAL[k].map((id) => by[id]).filter((e) => e && ok(e));
    const take = (p, n, off, kind) => { const r = []; for (let k = 0; r.length < Math.min(n, p.length); k++) { const e = p[(off + k) % p.length]; if (!r.some((x) => x.ex === e.id)) r.push(defItem(e, lvl, kind, 'fit')); } return r; };
    for (let d = 0; d < o.days; d++) days.push({ name: 'Animal ' + 'ABC'[d % 3], items: [
      ...take(ls('warm'), 2, d * 2).map((it) => Object.assign(it, { sets: 1, rest: 15 })),
      ...take(ls('walk'), 4, d * 2).map((it) => Object.assign(it, { sets: 3, rest: REST.animal[lvl] }, it.t ? { tgt: [0, 20, 30, 40][lvl] } : { tgt: 8 })),
      ...take(ls('jump'), 3, d * 2).map((it) => Object.assign(it, { sets: 3, rest: REST.plyo[lvl] }, it.t ? { tgt: [0, 20, 25, 30][lvl] } : { tgt: [0, 6, 8, 10][lvl] }))] });
  } else if (o.goal === 'beweglich') {
    const want = { unten: ['quad', 'beinb', 'po', 'waden', 'ruecken_u', 'ganz'], oben: ['schulter', 'brust', 'trizeps', 'unterarm', 'ruecken_u', 'bauch', 'ganz'] }[F.id];
    const pool = all.filter((e) => e.p === 'mob' && e.e !== 'rolle' && ok(e) && (!want || want.includes(e.m)));
    const n = Math.min(o.days, 3), per = Math.min(8, Math.max(6, Math.ceil(pool.length / n)));
    for (let d = 0; d < o.days; d++) {
      const items = []; for (let k = 0; k < per; k++) items.push(defItem(pool[(d * per + k) % pool.length], lvl));
      days.push({ name: 'Beweglichkeit', items: [...roll(want, 2, d * 2), ...items].filter((x, i, a) => a.findIndex((y) => y.ex === x.ex) === i) });
    }
  } else if (o.goal === 'recovery') {
    const MOB = { unten: ['quad', 'beinb', 'po', 'waden', 'ruecken_u', 'ganz'], oben: ['schulter', 'brust', 'trizeps', 'unterarm', 'ruecken_u', 'bauch', 'ganz'] };
    const pool = (w) => all.filter((e) => e.p === 'mob' && e.e !== 'rolle' && ok(e) && (!w || MOB[w].includes(e.m)));
    const mob = (w, n, off) => { const p = pool(w), r = []; for (let k = 0; r.length < Math.min(n, p.length); k++) { const e = p[(off + k) % p.length]; if (!r.some((x) => x.ex === e.id)) r.push(defItem(e, lvl)); } return r; };
    const easy = ['gehen', 'radfahren', 'schwimmen', 'ergometer', 'crosstrainer'].map((id) => by[id]).filter((e) => e && ok(e));
    const walk = (d, min) => Object.assign(defItem(easy[d % easy.length], lvl), { tgt: min * 60 });
    const parts = [['unten', 'Hüfte & Beine lockern'], ['oben', 'Schultern & Rücken lockern'], [null, 'Ganzkörper lockern']];
    const ROUND = [[['schulter', 'nacken'], 'Schulter & Nacken'], [['ruecken', 'huefte'], 'Rücken & Hüfte'], [['knie', 'fuss'], 'Knie & Sprunggelenk']];
    for (let d = 0; d < o.days; d++) {
      const [w, name] = parts[d % 3], [zs, zn] = ROUND[d % 3];
      if (NEAR[F.id]) days.push({ name: 'Physio ' + G.focus.find((f) => f.id === F.id).n, items: physio(NEAR[F.id], 6, d * 2) });
      else if (F.id === 'physio') days.push({ name: 'Physio: ' + zn, items: physio(zs, 6, Math.floor(d / 3) * 2) });
      else if (F.id === 'aktiv' && d % 2 === 0) days.push({ name: 'Lockere Bewegung', items: [walk(d, [0, 20, 25, 30][lvl]), ...physio(zs, 4, d)] });
      else days.push({ name: F.id === 'aktiv' ? 'Mobility & Dehnen' : name, items: [...roll(F.id === 'aktiv' ? null : MOB[w], 2, d * 2), ...mob(F.id === 'aktiv' ? null : w, 7, d * 3)] });
    }
  } else if (o.goal === 'ausdauer') {
    for (let d = 0; d < o.days; d++) { day = new Set();
      used.delete([...used].find((id) => by[id].p === 'cardio' && d % 2 === 0));
      if (F.id === 'hiit' ? d % 3 !== 2 : d % 3 === 1) days.push({ name: 'Intervalle', items: [cardio(8), ...hiit(5), defItem(pick('core'), lvl, 'core', 'fit')] });
      else days.push({ name: d % 3 === 2 ? 'Langer Lauf' : 'Grundlage', items: [cardio(CARDIO_MIN[lvl] + (d % 3 === 2 ? 10 : 0)), defItem(pick('core_s core'), lvl, 'core', 'fit')] });
    }
  } else if (o.goal === 'fett') {
    for (let d = 0; d < o.days; d++) {
      day = new Set();
      if (F.id === 'mix' && d % 2) days.push({ name: 'Ausdauer', items: [cardio(CARDIO_MIN[lvl] + 5), defItem(pick('core'), lvl, 'core', 'fett'), defItem(pick('core_s'), lvl, 'core', 'fett')] });
      else days.push(Object.assign(build(remap('ABC'[d % 3], d), hiit(2)), { name: 'Zirkel ' + 'ABC'[d % 3] }));
    }
  } else if (body && F.id !== 'grund') {
    const ch = SKILLS[F.id].chain.map((id) => by[id]).filter((e) => eq.has(e.e) && fits(e));
    let st = ch.findIndex((e) => !(o.done || {})[e.id]);
    if (!Object.keys(o.done || {}).some((id) => ch.some((e) => e.id === id))) st = [0, 0, 2, 4][lvl];
    st = Math.max(0, Math.min(st < 0 ? ch.length - 2 : st, ch.length - 2));
    for (let d = 0; d < o.days; d++) {
      const items = []; day = new Set();
      if (eq.has('none') && by.handgelenke && ['hs', 'pl', 'ls'].includes(F.id)) items.push(Object.assign(defItem(by.handgelenke, lvl), { sets: 1, tgt: 60 }));
      ch.slice(st, st + 2).reverse().forEach((e, i) => { if (e.l > lvl && !e.p.startsWith('skill')) e = pick(e.p) || e; if (items.some((x) => x.ex === e.id)) return; used.add(e.id); day.add(e.id); const it = defItem(e, lvl, 'main', 'calis'); if (!e.t) it.tgt = i ? 8 : 5, it.sets = 4; else it.tgt = i ? 20 : 10; items.push(it); });
      const rest = F.id === 'pistol' ? (d % 2 ? ['push_h', 'pull_v', 'core'] : ['dip push_v', 'pull_h', 'core_s']) : (d % 2 ? ['pull_h', 'push_v', 'lunge', 'core_s'] : ['push_h dip', 'pull_v', 'knee', 'core']);
      rest.forEach((p) => { const e = pick(p); if (e) items.push(defItem(e, lvl, p.startsWith('core') ? 'core' : 'acc', 'calis')); });
      days.push({ name: SKILLS[F.id].n + ' ' + 'ABCDEF'[d % 2], items });
    }
  } else {
    if (F.id === 'ok' && o.days >= 4) keys[keys.lastIndexOf('L') < 0 ? keys.length - 1 : keys.lastIndexOf('L')] = 'U';
    if (F.id === 'uk' && o.days >= 4) keys[keys.lastIndexOf('U') < 0 ? 0 : keys.lastIndexOf('U')] = 'L';
    keys = keys.map(remap);
    days = keys.map((k) => { const d = build(k);
      if (F.id === 'ok' && o.days < 4) ['biceps', 'triceps'].forEach((p) => { const e = pick(p); if (e) d.items.splice(-1, 0, defItem(e, lvl, 'iso', o.goal)); });
      if (F.id === 'uk' && o.days < 4) ['glute', 'calves'].forEach((p) => { const e = pick(p); if (e) d.items.splice(-1, 0, defItem(e, lvl, 'iso', o.goal)); });
      if (o.goal === 'fit') d.items.push(cardio(10));
      // Fitness-Check: der schwächste Bereich bekommt je Tag eine Übung mehr (vor dem Rumpf)
      if (o.weak && WEAK_PAT[o.weak]) { const e = pick(WEAK_PAT[o.weak]); if (e) d.items.splice(Math.max(0, d.items.length - 1), 0, defItem(e, lvl, 'acc', o.goal)); }
      return d; });
  }
  days.forEach((d) => { d.items = d.items.filter(Boolean); });
  if (rz) {
    // getauschte Übungen merken („statt …“), bei „Leicht“ einen Satz weniger für alles, was den Bereich mitbelastet
    days.forEach((d) => d.items.forEach((it) => {
      if (subs.has(it.ex)) it.statt = subs.get(it.ex);
      if (rload === 'leicht' && zoneLoad(by[it.ex], rz) > 0) { it.sets = Math.max(2, it.sets - 1); it.lt = 1; }
    }));
    if (rmode === 'block') days.forEach((d, i) => d.items.unshift(...physio([rz], lvl > 1 ? 3 : 2, i * 2).map((it) => Object.assign(it, { sets: 2, reha: 1 }))));
    for (let r = 0; r < rdays; r++) {
      const items = physio(NEAR[rz], 6, r * 3).map((it) => Object.assign(it, { reha: 1 }));
      days.splice(Math.min(days.length, Math.round((r + 1) * total / (rdays + 1)) - 1 + r), 0, { name: 'Reha ' + ZONE[rz], reha: 1, items });
    }
  }
  const rinfo = rz ? ` · 🌿 ${ZONE[rz]}: ${rmode === 'tage' ? rdays + ' Reha-Tag' + (rdays > 1 ? 'e' : '') : 'Reha in jedem Training'}, sonst ${RLOAD[rload][0].toLowerCase()}` : '';
  return Object.assign({ id: 'p' + Date.now().toString(36), name: G.n + (G.focus.length > 1 && F.id !== 'auto' ? ' – ' + F.n.replace('Skill: ', '') : '') + (rz ? ' + Reha ' + ZONE[rz] : ''), goal: o.goal, focus: F.id, lvl, info: `${LVL[lvl]} · ${total}× pro Woche · ${o.set != null ? eqLabel(o.set, o.extra) : 'Eigene Ausstattung'}${rinfo}`, next: 0, days: number(days) },
    rz ? { rz, rmode, rload, rdays } : {});
}
