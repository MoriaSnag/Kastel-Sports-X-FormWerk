// Ziele, Schwerpunkte, Skill-Pfade und der Plan-Vorschlag. Reine Daten + Logik, kein DOM.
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
/** Wie stark überschneiden sich zwei Übungen? 2 = gleiche primäre Muskeln, 1 = primär der einen arbeitet bei der anderen mit, 0 = getrennt.
 *  Gedacht für „in der Pause eine andere Übung machen“: geeignet ist eine Übung mit overlap 0. */
export function overlap(a, b) {
  const x = musclesOf(a), y = musclesOf(b), has = (l, m) => l.some((k) => m.includes(k));
  if (has(x.p, y.p)) return 2;
  return has(x.p, y.s) || has(y.p, x.s) ? 1 : 0;
}
export const EQ = { none: 'Ohne Gerät', bar: 'Klimmzugstange', dip: 'Barren', ring: 'Ringe', kh: 'Kurzhanteln', kb: 'Kettlebell', lh: 'Langhantel', masch: 'Maschinen', kabel: 'Kabelzug', band: 'Bänder', rad: 'Bauchroller', seil: 'Springseil', ausd: 'Cardiogerät' };
export const CAT = { c: 'Calisthenics', k: 'Kraft', a: 'Ausdauer', m: 'Mobility', p: 'Physio' };
// Ziel Mobility → Animal Walks & Sprünge: Fortbewegung auf allen vieren und Sprünge (leicht → schwer)
export const ANIMAL = {
  walk: ['baer_halten', 'bear_crawl', 'krebsgang', 'entengang', 'inchworm', 'gorilla', 'robbengang', 'echsengang'],
  jump: ['froschsprung', 'weitsprung', 'seitsprung', 'sprungkniebeuge', 'skater', 'hocksprung', 'einbeinsprung', 'burpees'],
  warm: ['hueft_kreisen', 'katze_kuh', 'weltbeste', 'sprunggelenk_kniend', 'handgelenke', 'tiefe_hocke'],
};
// Körperpartien der Physio-Übungen (Feld z)
export const ZONE = { schulter: 'Schulter', nacken: 'Nacken', ruecken: 'Rücken', huefte: 'Hüfte', knie: 'Knie', fuss: 'Sprunggelenk & Fuß' };
export const LVL = ['', 'Einsteiger', 'Fortgeschritten', 'Profi'];
export const EQ_SETS = [
  { id: 'nix', n: 'Ohne Geräte', d: 'Nur der eigene Körper', eq: [] },
  { id: 'park', n: 'Calisthenics-Park', d: 'Stange und Barren', eq: ['bar', 'dip'] },
  { id: 'heim', n: 'Zuhause', d: 'Stange, Kurzhanteln, Bänder', eq: ['bar', 'kh', 'band'] },
  { id: 'studio', n: 'Fitnessstudio', d: 'Alles vorhanden', eq: ['bar', 'dip', 'kh', 'kb', 'lh', 'masch', 'kabel', 'band', 'ausd', 'seil', 'rad'] },
];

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
  LEGS: ['Beine', [['knee', 'main'], ['hinge', 'main'], ['lunge', 'acc'], ['ham_iso glute', 'iso'], ['calves', 'iso'], ['core_s', 'core']]],
};
const SPLIT = { 2: 'AB', 3: 'ABC', 4: 'ULUL', 5: ['PUSH', 'PULL', 'LEGS', 'U', 'L'], 6: ['PUSH', 'PULL', 'LEGS', 'PUSH', 'PULL', 'LEGS'] };
const CARDIO_MIN = [0, 20, 30, 40];

/** Pausen in Sekunden je Kategorie für [–, Einsteiger, Fortgeschritten, Profi].
 *  Grundlage: ACSM Position Stand 2009, NSCA Essentials (4. Aufl.), Grgic 2017/2018, Schoenfeld 2016,
 *  Singer 2024 (Meta-Analyse Hypertrophie), Buchheit & Laursen 2013 (HIIT), ACSM 2011 (Dehnen).
 *  Kraft: je erfahrener/schwerer, desto länger. Zirkel/HIIT/Animal: je fitter, desto kürzer. */
export const REST = {
  kraftMain: [0, 120, 180, 210], kraftAcc: [0, 90, 120, 150],
  grund: [0, 90, 120, 150], iso: [0, 60, 75, 90], skill: [0, 120, 150, 180],
  fit: [0, 60, 75, 90], zirkel: [0, 45, 30, 30], hiit: [0, 60, 30, 15], plyo: [0, 60, 90, 120],
  animal: [0, 45, 30, 30], mob: [0, 10, 10, 10], physio: [0, 30, 30, 45], cardio: [0, 0, 0, 0],
};
/** Zuschlag, wenn die Übung für die gewählte Stufe schwer ist (nur Kraft-Kategorien). */
const HARD_REST = 30;

/** Pausen-Kategorie einer Übung im Plan (kind = main/acc/iso/core, goal = Ziel-Id). */
export function restCat(ex, kind = 'acc', goal = 'muskel') {
  const p = ex.p || '';
  if (p === 'physio') return 'physio';
  if (p === 'cardio') return 'cardio';
  if (p === 'mob') return 'mob';
  if (p === 'animal') return 'animal';
  if (p === 'hiit') return 'hiit';
  if (p === 'plyo') return 'plyo';
  if (p.startsWith('skill')) return 'skill';
  if (goal === 'fett') return 'zirkel';
  if (goal === 'fit') return 'fit';
  if (kind === 'iso' || kind === 'core') return 'iso';
  if (goal === 'kraft') return kind === 'main' ? 'kraftMain' : 'kraftAcc';
  if (ex.t) return 'fit';
  return 'grund';
}

/** Voreingestellte Pause (s) nach Kategorie und Stufe. */
export function restFor(ex, lvl = 2, kind = 'acc', goal = 'muskel') {
  const c = restCat(ex, kind, goal), l = Math.min(3, Math.max(1, lvl || 2));
  let r = REST[c][l];
  if (['kraftMain', 'kraftAcc', 'grund', 'iso', 'skill'].includes(c) && ex.l >= l && ex.l > 1) r += HARD_REST;
  return r;
}

/** Standard-Vorgabe für eine einzelne Übung (auch beim Hinzufügen von Hand). */
export function defItem(ex, lvl = 2, kind = 'acc', goal = 'muskel') {
  const it = { ex: ex.id, t: ex.t, sets: 3, tgt: 10, w: 0, rest: restFor(ex, lvl, kind, goal) };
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
  const G = GOALS.find((g) => g.id === o.goal), F = G.focus.find((f) => f.id === o.focus) || G.focus[0];
  const body = o.goal === 'calis', eq = new Set(['none', ...o.eq.filter((x) => !body || ['bar', 'dip', 'ring'].includes(x))]), lvl = o.lvl, by = Object.fromEntries(all.map((e) => [e.id, e]));
  const used = new Set(); let day = new Set();
  const ok = (e) => eq.has(e.e) && e.l <= lvl;
  const pick = (pats, f) => {
    const ps = pats.split(' ');
    let best = null, bs = -1e9;
    all.forEach((e, i) => {
      if (!ps.includes(e.p) || !ok(e) || day.has(e.id)) return;
      let s = e.l * 10 - i * 0.001 - ps.indexOf(e.p) * 3;
      if (body ? e.c === 'c' : e.e !== 'none') s += 100;
      if (!body && o.goal !== 'fett' && (e.e === 'lh' || e.e === 'kh')) s += 4;
      if (used.has(e.id)) s -= 60;
      if (s > bs) bs = s, best = e;
    });
    if (best) used.add(best.id), day.add(best.id);
    return best;
  };
  const build = (key, extra) => {
    const [name, slots] = T[key], items = []; day = new Set();
    for (const [pats, kind] of slots) { const e = pick(pats); if (e) items.push(defItem(e, lvl, kind, o.goal)); }
    return { name, items: items.concat(extra || []) };
  };
  const cardio = (min) => { const e = pick('cardio'); const it = defItem(e, lvl); if (min) it.tgt = min * 60; return it; };
  const hiit = (n) => { const r = []; for (let i = 0; i < n; i++) { const e = pick('hiit plyo'); if (e) r.push(defItem(e, lvl)); } return r; };
  const number = (days) => { const c = {}; days.forEach((d) => c[d.name] = (c[d.name] || 0) + 1); const k = {}; days.forEach((d) => { if (c[d.name] > 1) { k[d.name] = (k[d.name] || 0) + 1; d.name += ' ' + k[d.name]; } }); return days; };
  let days = [];
  const keys = [...SPLIT[o.days]];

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
    const pool = all.filter((e) => e.p === 'mob' && ok(e) && (!want || want.includes(e.m)));
    const n = Math.min(o.days, 3), per = Math.min(8, Math.max(6, Math.ceil(pool.length / n)));
    for (let d = 0; d < o.days; d++) {
      const items = []; for (let k = 0; k < per; k++) items.push(defItem(pool[(d * per + k) % pool.length], lvl));
      days.push({ name: 'Beweglichkeit', items: items.filter((x, i, a) => a.findIndex((y) => y.ex === x.ex) === i) });
    }
  } else if (o.goal === 'recovery') {
    const MOB = { unten: ['quad', 'beinb', 'po', 'waden', 'ruecken_u', 'ganz'], oben: ['schulter', 'brust', 'trizeps', 'unterarm', 'ruecken_u', 'bauch', 'ganz'] };
    const pool = (w) => all.filter((e) => e.p === 'mob' && ok(e) && (!w || MOB[w].includes(e.m)));
    const mob = (w, n, off) => { const p = pool(w), r = []; for (let k = 0; r.length < Math.min(n, p.length); k++) { const e = p[(off + k) % p.length]; if (!r.some((x) => x.ex === e.id)) r.push(defItem(e, lvl)); } return r; };
    const easy = ['gehen', 'radfahren', 'schwimmen', 'ergometer', 'crosstrainer'].map((id) => by[id]).filter((e) => e && ok(e));
    const walk = (d, min) => Object.assign(defItem(easy[d % easy.length], lvl), { tgt: min * 60 });
    const parts = [['unten', 'Hüfte & Beine lockern'], ['oben', 'Schultern & Rücken lockern'], [null, 'Ganzkörper lockern']];
    // Physio: erst die gewählte Partie, dann die Nachbarn; die Übungen wechseln von Tag zu Tag
    const NEAR = { schulter: ['schulter', 'nacken'], nacken: ['nacken', 'schulter', 'ruecken'], ruecken: ['ruecken', 'nacken', 'huefte'], huefte: ['huefte', 'ruecken', 'knie'], knie: ['knie', 'huefte', 'fuss'], fuss: ['fuss', 'knie'] };
    const physio = (zs, n, off) => {
      const r = [];
      for (const z of zs) { const p = all.filter((e) => e.p === 'physio' && e.z === z && ok(e)); for (let k = 0; k < p.length && r.length < n; k++) { const e = p[(off + k) % p.length]; if (!r.some((x) => x.ex === e.id)) r.push(defItem(e, lvl)); } }
      return r;
    };
    const ROUND = [[['schulter', 'nacken'], 'Schulter & Nacken'], [['ruecken', 'huefte'], 'Rücken & Hüfte'], [['knie', 'fuss'], 'Knie & Sprunggelenk']];
    for (let d = 0; d < o.days; d++) {
      const [w, name] = parts[d % 3], [zs, zn] = ROUND[d % 3];
      if (NEAR[F.id]) days.push({ name: 'Physio ' + G.focus.find((f) => f.id === F.id).n, items: physio(NEAR[F.id], 6, d * 2) });
      else if (F.id === 'physio') days.push({ name: 'Physio: ' + zn, items: physio(zs, 6, Math.floor(d / 3) * 2) });
      else if (F.id === 'aktiv' && d % 2 === 0) days.push({ name: 'Lockere Bewegung', items: [walk(d, [0, 20, 25, 30][lvl]), ...physio(zs, 4, d)] });
      else days.push({ name: F.id === 'aktiv' ? 'Mobility & Dehnen' : name, items: mob(F.id === 'aktiv' ? null : w, 7, d * 3) });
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
      else days.push(Object.assign(build('ABC'[d % 3], hiit(2)), { name: 'Zirkel ' + 'ABC'[d % 3] }));
    }
  } else if (body && F.id !== 'grund') {
    const ch = SKILLS[F.id].chain.map((id) => by[id]).filter((e) => eq.has(e.e));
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
    days = keys.map((k) => { const d = build(k);
      if (F.id === 'ok' && o.days < 4) ['biceps', 'triceps'].forEach((p) => { const e = pick(p); if (e) d.items.splice(-1, 0, defItem(e, lvl, 'iso', o.goal)); });
      if (F.id === 'uk' && o.days < 4) ['glute', 'calves'].forEach((p) => { const e = pick(p); if (e) d.items.splice(-1, 0, defItem(e, lvl, 'iso', o.goal)); });
      if (o.goal === 'fit') d.items.push(cardio(10));
      return d; });
  }
  const eqn = EQ_SETS.find((s) => s.eq.length === o.eq.length && s.eq.every((x) => o.eq.includes(x)));
  return { id: 'p' + Date.now().toString(36), name: G.n + (G.focus.length > 1 && F.id !== 'auto' ? ' – ' + F.n.replace('Skill: ', '') : ''), goal: o.goal, focus: F.id, lvl, info: `${LVL[lvl]} · ${o.days}× pro Woche · ${eqn ? eqn.n : 'Eigene Ausstattung'}`, next: 0, days: number(days) };
}
