// Hilfe für Einsteiger – ohne DOM: Einstufung, leichtere/schwerere Varianten, Technik-Hinweise.

/** Reihen von leicht nach schwer. Getauscht wird nur innerhalb einer Reihe. */
export const LADDERS = [
  ['erhoehte_liegestuetz', 'knie_liegestuetz', 'liegestuetz', 'decline_liegestuetz', 'archer_liegestuetz', 'pseudo_planche_pu', 'einarm_liegestuetz'],
  ['pike_pu', 'erhoehte_pike_pu', 'hspu_wand', 'hspu_frei'],
  ['scap_pull', 'neg_klimmzug', 'chinup', 'klimmzug', 'weite_klimmzug', 'archer_klimmzug', 'gewichts_klimmzug', 'einarm_klimmzug'],
  ['tisch_rudern', 'australian', 'ring_rudern'],
  ['kniebeuge_kg', 'pistol_box', 'shrimp', 'pistol'],
  ['step_up', 'ausfallschritt', 'bulgarian_kg', 'cossack'],
  ['bank_dips', 'dip_neg', 'dips', 'ring_dips'],
  ['knieheben_haeng', 'beinheben_haeng', 'toes_to_bar'],
  ['dead_bug', 'crunch', 'reverse_crunch', 'beinheben_liegend', 'v_ups', 'dragon_flag'],
  ['glute_bridge', 'einbein_bridge'],
  ['plank', 'hollow'],
  ['sissy', 'nordic_squat'],
];

/** Nächste leichtere (dir −1) oder schwerere (dir +1) Variante, die mit der Ausstattung geht. */
export function variant(id, dir, eq, by) {
  for (const L of LADDERS) {
    const i = L.indexOf(id); if (i < 0) continue;
    for (let j = i + dir; j >= 0 && j < L.length; j += dir) { const e = by[L[j]]; if (e && eq.has(e.e) && !e.t === !by[id].t) return e.id; }
  }
  return null;
}

/** Fragen der Einstufung: je vier Antworten (0–3). */
export const FIT = [
  ['pu', 'Liegestütze am Stück', ['0–2', '3–10', '11–25', 'mehr']],
  ['sq', 'Kniebeugen am Stück', ['unter 10', '10–25', '26–50', 'mehr']],
  ['kz', 'Klimmzüge am Stück', ['keinen', '1–3', '4–10', 'mehr']],
  ['pl', 'Unterarmstütz halten', ['unter 20 s', '20–45 s', '45–90 s', 'länger']],
];
/** Antworten → Stand 1–3. Profi nur, wer auch Klimmzüge schafft. */
export function rate(a) {
  const s = FIT.reduce((n, [k]) => n + (a[k] || 0), 0);
  return s >= 10 && a.kz >= 2 ? 3 : s >= 5 ? 2 : 1;
}
/** Passt einen Plan an die Einstufung an: keine Liegestütze/Klimmzüge → Vorstufen, kurzer Stütz. Liefert die Zahl der Änderungen. */
export function adapt(p, fit, by) {
  let n = 0;
  const cap = (it, d, L, max) => { const i = L.indexOf(it.ex); if (i > L.indexOf(max) && !d.items.some((x) => x.ex === max) && by[max]) { it.ex = max; n++; } };
  for (const d of p.days) for (const it of d.items) {
    if (fit.pu === 0) cap(it, d, LADDERS[0], 'knie_liegestuetz');
    if (fit.kz === 0) cap(it, d, LADDERS[2], 'neg_klimmzug');
    if (fit.pl === 0 && it.ex === 'plank' && it.tgt > 20) { it.tgt = 20; n++; }
  }
  return n;
}

// Technik je Bewegungsmuster: [darauf achten], [häufige Fehler], Atmung
const T = {
  push: [['Körper von Kopf bis Ferse eine Linie, Bauch und Po fest', 'Schulterblätter beim Ablassen zusammen, Ellbogen etwa 45° zum Körper', 'Ganze Bewegung: tief runter, oben ganz strecken'], ['Hüfte hängt durch oder ragt nach oben', 'Ellbogen stehen im rechten Winkel ab', 'Nur halbe Wiederholungen'], 'Runter einatmen, beim Drücken ausatmen.'],
  over: [['Bauch fest, Rippen unten – kein Hohlkreuz', 'Unterarme senkrecht, Handgelenke gerade', 'Oben Arme ganz strecken, Kopf leicht nach vorn durch'], ['Starkes Hohlkreuz, um das Gewicht hochzubekommen', 'Schwung aus den Beinen holen'], 'Unten einatmen, beim Drücken ausatmen.'],
  dip: [['Schultern tief halten, weg von den Ohren', 'Ellbogen zeigen nach hinten, nicht zur Seite', 'Nur so tief, wie es die Schulter schmerzfrei mitmacht'], ['Schultern rollen nach vorn', 'In die tiefste Stellung fallen lassen'], 'Runter einatmen, hoch ausatmen.'],
  arm: [['Oberarme bleiben ruhig am Körper', 'Langsam ablassen, nicht fallen lassen', 'Voller Weg: ganz strecken und ganz beugen'], ['Mit dem Oberkörper Schwung holen', 'Zu schweres Gewicht, halber Weg'], 'Bei der Anstrengung ausatmen.'],
  iso: [['Wenig Gewicht, saubere Bahn', 'Am Endpunkt kurz halten und den Muskel spüren', 'Langsam zurückführen'], ['Schwung statt Muskelkraft', 'Schultern hochziehen'], 'Bei der Anstrengung ausatmen.'],
  pullv: [['Aus dem ruhigen Hang starten, zuerst Schulterblätter nach unten ziehen', 'Brust zur Stange, Ellbogen Richtung Hüfte', 'Kontrolliert ablassen bis fast gestreckt'], ['Mit den Beinen Schwung holen', 'Kinn nach vorn recken statt hochziehen', 'Oben nur halb hoch, unten nie ganz runter'], 'Beim Hochziehen ausatmen, beim Ablassen einatmen.'],
  pullh: [['Rücken gerade, Brust raus', 'Ellbogen nah am Körper nach hinten ziehen', 'Am Ende die Schulterblätter zusammenführen'], ['Runder Rücken', 'Mit dem Oberkörper reißen', 'Schultern zu den Ohren ziehen'], 'Beim Ziehen ausatmen.'],
  hang: [['Schultern aktiv: leicht nach unten ziehen', 'Griff fest, Körper ruhig', 'Lieber kürzer und sauber halten'], ['Völlig in die Gelenke hängen', 'Pendeln'], 'Ruhig weiteratmen, nicht die Luft anhalten.'],
  knee: [['Füße etwa schulterbreit, ganzer Fuß am Boden', 'Knie zeigen in Richtung der Zehen', 'Rücken gerade, Brust aufrecht, so tief wie sauber möglich'], ['Knie fallen nach innen', 'Fersen heben ab', 'Rücken wird unten rund'], 'Runter einatmen, hoch ausatmen.'],
  lunge: [['Großer Schritt, Oberkörper aufrecht', 'Vorderes Knie über dem Fuß, Ferse bleibt am Boden', 'Gewicht auf dem vorderen Bein'], ['Knie kippt nach innen', 'Zu kurzer Schritt – Ferse hebt ab', 'Vom hinteren Bein abdrücken'], 'Runter einatmen, hoch ausatmen.'],
  hinge: [['Bewegung kommt aus der Hüfte: Po nach hinten schieben', 'Rücken bleibt gerade, Blick schräg nach unten', 'Gewicht nah am Körper führen'], ['Runder Rücken – wichtigster Fehler, dann leichter nehmen', 'Aus den Armen reißen', 'Oben ins Hohlkreuz lehnen'], 'Vor dem Heben einatmen und Bauch anspannen, oben ausatmen.'],
  glute: [['Über die Fersen drücken', 'Oben Po fest anspannen, kurz halten', 'Rippen unten, kein Hohlkreuz'], ['Aus dem unteren Rücken statt aus dem Po heben', 'Zu schnell, ohne Halt oben'], 'Beim Hochdrücken ausatmen.'],
  calf: [['Ganz hoch auf die Zehenspitzen, kurz halten', 'Langsam bis in die Dehnung ablassen'], ['Wippen mit Schwung', 'Nur kleiner Weg'], 'Gleichmäßig weiteratmen.'],
  core: [['Unterer Rücken bleibt am Boden bzw. der Rumpf fest', 'Langsam und kontrolliert, ohne Schwung', 'Die Kraft kommt aus dem Bauch, nicht aus dem Nacken'], ['Am Kopf ziehen', 'Hohlkreuz – dann Beine weniger weit absenken', 'Schwung holen'], 'Bei der Anstrengung ausatmen.'],
  hold: [['Körper eine Linie, Po und Bauch fest', 'Ellbogen unter den Schultern', 'Aufhören, sobald die Haltung zerfällt'], ['Hüfte hängt durch', 'Po ragt nach oben', 'Luft anhalten'], 'Ruhig und flach weiteratmen.'],
  skill: [['Vorher gut aufwärmen: Handgelenke und Schultern', 'Ganzkörperspannung – Bauch, Po, Beine fest', 'Kurze, saubere Versuche mit langen Pausen'], ['Müde weiterüben – die Technik leidet', 'Stufen überspringen'], 'Spannung halten, flach weiteratmen.'],
  cardio: [['Tempo so, dass du noch in kurzen Sätzen sprechen kannst', 'Locker beginnen, erst nach ein paar Minuten steigern', 'Aufrecht bleiben, Schultern locker'], ['Zu schnell starten', 'Jede Einheit am Limit'], 'Gleichmäßig durch Nase und Mund atmen.'],
  hiit: [['Weich landen: über den Vorfuß, Knie leicht gebeugt', 'Rumpf fest, saubere Bewegung geht vor Tempo', 'Pausen wirklich einhalten'], ['Harte, laute Landungen', 'Technik bricht ein, weil es zu schnell ist'], 'Kräftig ausatmen, nicht die Luft anhalten.'],
  animal: [['Hüfte tief, Rücken lang – nicht durchhängen', 'Gegengleich bewegen: rechte Hand mit linkem Fuß', 'Kleine, leise Schritte, Spannung im Bauch halten'], ['Hüfte zu hoch oder im Hohlkreuz', 'Zu schnell – die Form geht verloren'], 'Ruhig weiteratmen, nicht pressen.'],
  physio: [['Langsam und kontrolliert, kleine Bewegung reicht', 'Nur im schmerzfreien Bereich arbeiten', 'Beide Seiten gleich oft'], ['Mit Schwung oder zu viel Widerstand arbeiten', 'In den Schmerz hinein üben'], 'Gleichmäßig atmen. Bei Verletzungen vorher ärztlich oder physiotherapeutisch abklären.'],
  mob: [['Langsam in die Dehnung gehen, nicht federn', 'Leichtes Ziehen ist richtig, Schmerz nicht', 'Mit jedem Ausatmen etwas weiter nachgeben'], ['Wippen', 'Luft anhalten und verkrampfen'], 'Tief und ruhig atmen.'],
  any: [['Langsam und kontrolliert bewegen', 'Voller Bewegungsweg vor mehr Gewicht', 'Aufhören, wenn die Technik nicht mehr sauber ist'], ['Schwung holen', 'Zu schwer einsteigen'], 'Bei der Anstrengung ausatmen.'],
};
const GROUP = { push_h: 'push', push_v: 'over', dip: 'dip', triceps: 'arm', biceps: 'arm', forearm: 'arm', chest_iso: 'iso', delts: 'iso', reardelt: 'iso', traps: 'iso', lat_iso: 'iso', quad_iso: 'iso', ham_iso: 'iso', adduct: 'iso', pull_v: 'pullv', pull_h: 'pullh', hang: 'hang', carry: 'hang', knee: 'knee', lunge: 'lunge', hinge: 'hinge', back_ext: 'hinge', glute: 'glute', calves: 'calf', core: 'core', core_s: 'hold', cardio: 'cardio', hiit: 'hiit', plyo: 'hiit', mob: 'mob', animal: 'animal', physio: 'physio' };
const LOAD = ['kh', 'lh', 'kb', 'masch', 'kabel'];
/** Technik zu einer Übung: { ok: [...], err: [...], br, w } – w = Faustregel fürs Gewicht (nur mit Gewicht). */
export function tips(e) {
  const t = T[GROUP[e.p] || (String(e.p).startsWith('skill') ? 'skill' : 'any')];
  return { ok: t[0], err: t[1], br: t[2], w: LOAD.includes(e.e) ? 'Nimm ein Gewicht, mit dem du am Ende des Satzes noch etwa zwei saubere Wiederholungen geschafft hättest. Im Zweifel leichter anfangen.' : '' };
}
export const hasTips = (e) => !!(GROUP[e.p] || String(e.p).startsWith('skill'));

/** Begriffe in einem Satz erklärt: Schlüssel → [Titel, Text]. */
export const GLOSS = {
  satz: ['Satz', 'Mehrere Wiederholungen am Stück, danach Pause. „3 Sätze × 10“ heißt: zehnmal machen, Pause, das Ganze dreimal.'],
  wdh: ['Wiederholung (Wdh)', 'Eine vollständige Ausführung der Übung – zum Beispiel einmal runter und wieder hoch.'],
  pause: ['Pause', 'Erholung zwischen zwei Sätzen. Für Kraft eher 90–180 Sekunden, für Ausdauer und Fettabbau 30–60. Lieber etwas länger als unsauber weitermachen.'],
  steigerung: ['Steigerung', 'Der Körper wird nur stärker, wenn die Aufgabe langsam wächst. Schaffst du alle Sätze mit dem Ziel, gibt es beim nächsten Mal eine Wiederholung, ein paar Sekunden oder etwas Gewicht mehr.'],
  aufwaermen: ['Aufwärmen', 'Ein paar Minuten leichte Bewegung vor dem Training. Bringt den Kreislauf in Gang, macht die Gelenke bereit und senkt das Verletzungsrisiko.'],
  rpe: ['Anstrengung (1–10)', 'Dein Gefühl nach dem Training: 1 = kaum gemerkt, 10 = alles gegeben. Gute Trainings liegen meist bei 6–8. Jedes Mal 10 ist auf Dauer zu viel.'],
  belastung: ['Belastung', 'Anstrengung × Minuten. Eine grobe Zahl dafür, wie viel du deinem Körper zugemutet hast – praktisch, um Wochen zu vergleichen.'],
  muskelkater: ['Muskelkater', 'Dumpfes Ziehen im Muskel ein bis zwei Tage nach ungewohntem Training – harmlos, leichte Bewegung hilft. Stechender Schmerz im Gelenk ist kein Muskelkater: dann Pause machen.'],
  ruhetag: ['Ruhetag', 'Muskeln wachsen in der Erholung, nicht im Training. Als Einsteiger reichen drei Einheiten pro Woche mit je einem freien Tag dazwischen.'],
  tempo: ['Tempo', 'Wie schnell du dich bewegst, in Sekunden: Ablassen – Halten – Hoch. „3-1-1“ heißt drei Sekunden ablassen, eine halten, eine hoch. Langsamer ist schwerer und sauberer.'],
  supersatz: ['Supersatz', 'Zwei Übungen ohne Pause im Wechsel, erst danach Pause. Spart Zeit, ist aber anstrengender. Im Plan verbindest du zwei Übungen mit ⛓ zu einer Klammer.'],
  zirkel: ['Zirkel', 'Mehrere Übungen nacheinander, je ein Satz, dann die nächste Runde. Hält den Puls hoch – gut für Ausdauer und Fettabbau. Im Plan verbindest du ab drei Übungen mit ⛓ zu einer Klammer; die übrigen Übungen bleiben Satz für Satz.'],
  deload: ['Erholungswoche', 'Eine bewusst leichtere Woche mit weniger Sätzen und weniger Gewicht. Sinnvoll alle vier bis acht Wochen oder wenn du dich dauerhaft müde fühlst.'],
  kcal: ['Kalorien (kcal)', 'Die Energie im Essen. Dein Körper verbraucht jeden Tag eine bestimmte Menge – isst du auf Dauer mehr, nimmst du zu, isst du weniger, nimmst du ab.'],
  bedarf: ['Kalorienziel', 'Die App schätzt aus Größe, Gewicht, Alter und Alltag, was du am Tag verbrauchst, und zieht je nach Ziel etwas ab oder schlägt etwas drauf. Es ist ein Richtwert: ±100 kcal am Tag sind egal, der Wochenschnitt zählt.'],
  defizit: ['Defizit', 'Du isst weniger, als du verbrauchst – der Körper holt den Rest aus den Fettreserven. 300–500 kcal unter dem Verbrauch sind ein gutes Maß, mehr kostet Kraft und Muskeln.'],
  ueberschuss: ['Überschuss', 'Du isst mehr, als du verbrauchst. Nötig für Muskelaufbau. Lean Bulk = kleiner Überschuss (wenig Fett dazu), Bulk = großer Überschuss (schneller, aber mehr Fett).'],
  makros: ['Makros', 'Die drei Nährstoffe, aus denen Kalorien kommen: Eiweiß, Kohlenhydrate und Fett. Am wichtigsten für den Anfang: Kalorien und Eiweiß treffen.'],
  eiweiss: ['Eiweiß (Protein)', 'Der Baustoff für Muskeln. Steckt in Fleisch, Fisch, Eiern, Quark, Hülsenfrüchten und Tofu. Wer trainiert, braucht etwa 1,6–2 g pro Kilo Körpergewicht am Tag.'],
  kh: ['Kohlenhydrate', 'Der schnelle Treibstoff: Brot, Reis, Nudeln, Kartoffeln, Obst, Hafer. Geben Kraft fürs Training. Sie machen nicht von sich aus dick – es zählt die Kalorienmenge.'],
  fett: ['Fett', 'Wichtig für Hormone und Vitamine. Steckt in Öl, Nüssen, Avocado, Käse. Hat pro Gramm mehr als doppelt so viele Kalorien wie Eiweiß oder Kohlenhydrate.'],
};

GLOSS.erwartung = ['Was ist normal?', 'Nach 4 Wochen: Die Übungen fühlen sich sicherer an und du schaffst mehr Wiederholungen – das ist vor allem Übung. Nach 8 Wochen: spürbar mehr Kraft, Kleidung sitzt etwas anders. Nach 12 Wochen: Auch andere sehen es. Die Waage schwankt täglich um 1–2 kg durch Wasser und Essen – schau nur auf den Trend über Wochen. Eine verpasste Einheit ändert nichts, Aufhören schon.'];
/** Geführte erste Woche: [Tag, Schlüssel, Aufgabe, Hinweis]. Ob eine Aufgabe erledigt ist, prüft app.js (`gDone`). */
export const WEEK1 = [
  [1, 'plan', 'Trainingsplan erstellen', 'Ziel wählen, kurzer Test, fertig'],
  [1, 'nut', 'Ernährungsziel festlegen', 'Die App rechnet deine Kalorien aus'],
  [1, 'g_satz', 'Lesen: Was ist ein Satz?', '20 Sekunden'],
  [2, 't1', 'Erstes Training', 'Langsam und sauber – es muss nicht perfekt sein'],
  [2, 'water', '2 Liter Wasser trinken', 'Unten bei Gesundheit antippen'],
  [3, 'food1', 'Eine Mahlzeit eintragen', 'Suchen oder Barcode scannen'],
  [3, 'g_muskelkater', 'Lesen: Muskelkater oder Schmerz?', 'Heute ist Ruhetag'],
  [4, 't2', 'Zweites Training', 'Zu schwer? Im Training auf „Zu schwer“ tippen'],
  [4, 'tip', 'Technik einer Übung ansehen', 'Darauf achten und häufige Fehler'],
  [5, 'food3', 'Einen ganzen Tag Essen eintragen', 'Mindestens drei Einträge'],
  [5, 'g_eiweiss', 'Lesen: Wozu Eiweiß?', 'Ruhetag'],
  [6, 't3', 'Drittes Training', 'Vergleiche mit dem ersten Mal'],
  [6, 'sleep', 'Schlaf eintragen', 'Unten bei Gesundheit'],
  [7, 'weight', 'Körpergewicht eintragen', 'Morgens, immer zur gleichen Zeit'],
  [7, 'week', 'Wochenrückblick ansehen', 'Was lief gut?'],
  [7, 'g_erwartung', 'Lesen: Was ist nach 4, 8, 12 Wochen normal?', 'Damit du dranbleibst'],
];
export const WEEK1_DAYS = ['', 'Startklar machen', 'Erstes Training', 'Ruhetag', 'Zweites Training', 'Ruhetag: Essen im Blick', 'Drittes Training', 'Rückblick'];
GLOSS.handmass = ['Schätzen mit der Hand', 'Ohne Waage hilft die eigene Hand: Handfläche (ohne Finger) = eine Portion Fleisch, Fisch oder Tofu, etwa 120 g. Faust = Reis, Nudeln, Kartoffeln oder Gemüse, etwa 150 g. Hohle Hand = Nüsse oder Haferflocken, 30–40 g. Daumen = Käse, etwa 30 g; Daumenspitze = Öl oder Butter, etwa 5 g. Das ist grob, aber besser als nichts einzutragen – wiege ruhig ein paar Mal nach, dann wird dein Auge genauer.'];
