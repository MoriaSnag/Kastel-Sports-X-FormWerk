# Kastel Sports – Training & Ernährung (früher „Formwerk“)

Web-App fürs iPhone (über „Zum Home-Bildschirm“): Ziel wählen, Trainingsplan vorschlagen lassen, anpassen, Satz für Satz durchs Training führen lassen und die eigene Entwicklung verfolgen. Schwerpunkt: **Calisthenics**. Alles läuft offline, die Daten liegen nur auf dem Gerät.

Live: https://moriasnag.github.io/Kastel-Sports-X-FormWerk/

## Was die App kann (v2.2.0)
- **Neu in v2.2:** Technik-Check mit der Kamera (im Training und im Übungsblatt, vorerst Kniebeugen und Liegestütze): Körperpunkt-Erkennung MediaPipe Pose läuft nur auf dem Gerät, zählt Wiederholungen, sagt Hinweise an („Tiefer“, „Hüfte hoch“) und zeigt nach dem Satz eine Auswertung mit Standbild. Es wird kein Video gespeichert oder gesendet.
- **Neu in v2.1:** mit „Kastel Sports“ (Abzweig von Formwerk v0.3, github.com/moriasnag/Kastel-Sports-, Stand v0.17) zusammengeführt: 291 Übungen (25 Physio nach Körperpartie, Mobility, Animal Walks, Sprünge), Haupt- und Hilfsmuskeln je Übung (25 feine Muskeln), Varianten per ⇄ im Plan und im Training, einseitige Übungen links/rechts getrennt, Pausen-Vorgaben nach Kategorie und Stufe, Baukasten für eigene Animationen, Bibliotheks-Übungen anpassen und zurücksetzen, Ziel Recovery. Schalter im Profil: Übungsnamen auf Englisch (Standard deutsch, Suche findet beide), strenge Pause (Standard aus).
- **Neu in v2.0:** „Mein Profil“ (Profil → Du): Geschlecht, Alter, Größe, Gewicht, Alltag, Trainingsziel, Trainingstage pro Woche, Stand und Ernährungsziel an einer Stelle – daraus Kalorien, Eiweiß, Wasser, BMI und ein Plan-Vorschlag. „Blutwerte & Dokumente“: Befunde als PDF oder Foto ablegen (bleiben auf dem Gerät), 17 Werte (Vitamin D, Ferritin, Hämoglobin, B12, Folsäure, Magnesium, Zink, Calcium, TSH, Blutzucker, HbA1c, Cholesterin, LDL, HDL, Triglyceride, CRP, CK) eintragen oder aus einem Text-PDF automatisch erkennen lassen, Einordnung gegen Richtbereiche, Hinweise für Essen und Training; der Tagesplan bevorzugt passende Lebensmittel. Keine Diagnose, keine Dosierungen.
- **Neu in v1.9:** Schätzen ohne Waage – beim Eintragen stehen passende Handmaße (Handfläche, Faust, Handvoll, Daumen, Esslöffel) mit Gramm-Angabe; die App wählt sie nach den Nährwerten, also auch für gescannte Produkte.
- **Neu in v1.8 (Einsteiger-Hilfe 3):** Geführte erste Woche auf der Startseite – 16 kleine Aufgaben über 7 Tage (Plan, Ernährungsziel, drei Trainings, Essen eintragen, Wasser, Schlaf, Gewicht, kurze Lesestücke), die sich selbst abhaken; Verpasstes bleibt unter „Noch offen“. Einfache Ernährungs-Ansicht: im Tagebuch nur Kalorien und Eiweiß (im Einsteiger-Modus an, beim Ernährungsziel umschaltbar). Neuer Begriff „Was ist normal?“ (4/8/12 Wochen).
- **Neu in v1.7 (Einsteiger-Hilfe 2):** 21 Begriffe in einem Satz erklärt – über „?“-Knöpfe und „Was heißt …?“-Zeilen im Plan, beim Ernährungsziel, im Tagebuch und als Seite im Profil. Einsteiger-Modus (bei neuen Nutzern an, im Profil umschaltbar): blendet Tempo, Supersätze, Zirkel, Erholungswoche, Trainingspartner und Herausforderungen aus; nach 12 Trainings fragt die Startseite, ob alles freigeschaltet werden soll.
- **Neu in v1.6 (Einsteiger-Hilfe):** Kurze Einstufung beim Plan-Vorschlag (vier Schätzfragen → Stand, Plan nutzt bei Bedarf Vorstufen wie Knie-Liegestütze). Im Training „Zu schwer“ / „Zu leicht“: tauscht auf die nächste Variante (auch im Plan) oder passt Gewicht bzw. Ziel an, mit Rückgängig. „Technik“ zeigt je Übung: darauf achten, häufige Fehler, Atmung, Faustregel fürs Gewicht.
- **Neu in v1.5:** Die App schlägt vor, das Kalorienziel um 150 kcal anzupassen, wenn dein Gewicht über mindestens 10 Tage nicht zum Ziel passt (du entscheidest), und es gibt 10 Abzeichen für Ernährung, Wasser und Schlaf.
- **Neu in v1.4:** Einkaufsliste für den Wochenplan (nach Regalen sortiert, zum Abhaken und Teilen) und Wochenrückblick (Training, Kalorien, Eiweiß, Wasser, Schlaf, Gewicht – mit Einschätzung, ob du auf Kurs bist).
- **Neu in v1.3:** eigene Rezepte (Zutaten als Mahlzeit eintragen, ☆ antippen, Portionen angeben – danach portionsweise eintragen) und Mehrfach-Scan (mehrere Produkte hintereinander scannen).
- **Neu in v1.2 – schneller eintragen, besserer Plan:** „Wie gestern“ übernimmt eine Mahlzeit vom Vortag, Lieblingsmahlzeiten (☆) trägst du mit einem Tipp ein, Löschen lässt sich rückgängig machen. Der Tagesplan trifft jetzt auch das Eiweißziel, einzelne Gerichte lassen sich tauschen (⇄), und du kannst Fleisch, Fisch, Milchprodukte, Eier oder Nüsse weglassen.
- **Neu in v1.1 – flüssiger:** Seiten gleiten beim Reiterwechsel, Blätter lassen sich nach unten wegziehen, Ringe und Zahlen laufen mit, Ziele werden gefeiert, im Tagebuch wischen (links = löschen, seitlich = anderer Tag), Scanner bestätigt mit grünem Rahmen und Ton.
- **Neu in v1.0 – Ernährung und Gesundheit:** fünf Reiter (Heute, Training, Essen, Fortschritt, Profil), Tagesübersicht mit Ringen für Kalorien, Eiweiß und Training. Ernährungsziel Abnehmen / Halten / Lean Bulk / Bulk → Kalorien und Makros (Mifflin-St Jeor, Schätzwerte). Ernährungstagebuch mit Grammangabe, Suche in rund 70 Grundlebensmitteln, eigene Lebensmittel, Barcode-Scanner per Kamera (Produktdaten: Open Food Facts, braucht Internet), Tagesplan mit Portionen passend zum Ziel, Wasser und Schlaf.
- **Ziel-Hierarchie:** Ziel → Schwerpunkt → Rahmen (Stand, Tage pro Woche, Ausstattung) → Planvorschlag.
  Ziele: Calisthenics (mit Skill-Schwerpunkten Muscle-up, Handstand, Front Lever, Planche, L-Sit, Pistol Squat), Muskelaufbau, Maximalkraft, Fettabbau, Ausdauer, Beweglichkeit, Allgemeine Fitness.
- **Plan anpassen:** Tage, Übungen, Reihenfolge, Sätze, Wiederholungen **oder** Zeit, Gewicht, Pause. Eigene leere Pläne möglich.
- **211 Übungen** auf Deutsch mit Filter (Bereich, Muskel, Gerät, Suche). **Jede** hat eine einheitliche 3D-Animation: eine menschliche Figur führt die Bewegung aus, der Zielmuskel leuchtet orange, Geräte (Hantel, Bank, Stange, Kabel …) sind dabei; Figur mit dem Finger drehbar, Mann/Frau in den Einstellungen
- **Trainings-Übersicht im Kreis** (im Training „◎ Übersicht“): alle Übungen der Einheit, antippen vergrößert sie – Animation ansehen, Sätze/Wiederholungen oder Dauer/Gewicht/Pause ändern, überspringen, vorziehen oder umsortieren
- **Eigene Übungen mit Animation**: Name und Beschreibung werden nach Schlüsselwörtern ausgewertet und der passendsten der 202 Bewegungen zugeordnet (Vorschläge antippbar). Das ist kein Sprachmodell – eine echte KI bräuchte einen Server oder einen eigenen Schlüssel
- **Muskel-Karte**: 3D-Körper von vorn und hinten, eingefärbt nach den Sätzen je Muskel (7 Tage / 4 Wochen / 3 Monate), zeigt auch, was noch offen ist
- **Wochenziel und Serie** auf der Startseite, **automatische Steigerung** (alle Sätze geschafft → nächstes Mal +1 Wdh, +5 s oder +2,5 kg; abschaltbar)
- Im Training: wischen wechselt die Übung, 3-Sekunden-Countdown vor Halteübungen, Sprachansagen (abschaltbar), Vibration auf Android
- **Skill-Pfade:** Stufen von leicht nach schwer zum Abhaken – neue Calisthenics-Pläne setzen an der richtigen Stufe an.
- **Trainingsbegleitung:** eine Übung pro Bildschirm, „Satz fertig“, Wiederholungen/Gewicht mit Plus/Minus, Pausen-Timer, Halte-Timer mit Signalton („Ziel erreicht“), Überspringen, Zurück, Zusatzsatz. Ein laufendes Training übersteht das Schließen der App.
- **Auswertung:** jede Einheit wird gespeichert. Kalorien (Schätzung), Anstrengung 1–10, Belastung (Anstrengung × Minuten), bewegtes Gewicht, Wochen-Balken mit Tendenz, Kurve und Bestwert je Übung (besser/gleich/schwächer).
- **Sicherung:** Code kopieren und auf einem anderen Gerät laden.

## Aufbau
| Datei | Inhalt |
|---|---|
| `tools/uebungen.txt` | **Quelle der Übungen** (eine Zeile je Übung). Danach `tools/build.py` laufen lassen. |
| `js/exercises.js` | erzeugt – nicht von Hand ändern |
| `js/plans.js` | Ziele `GOALS`, Ausstattung `EQ_SETS`, Skill-Pfade `SKILLS`, Tages-Vorlagen `T`/`SPLIT`, Vorschlag `generate(o, alle)`, Vorgabe je Übung `defItem` |
| `js/stats.js` | Kalorien `kcal` (MET × kg × Stunden, mit Anstrengung gewichtet), `load`, `volume`, Bestwert `metric`, `series`, `trend` |
| `js/anim.js` | animierte Figur: Haltungen `MOVES` (Hüfte, Schulter, Hand, Fuß – Gelenke werden berechnet), Zuordnung `BY_ID`/`BY_PAT` |
| `js/store.js` | Spielstand `formwerk.save` in localStorage |
| `js/app.js` | Oberfläche: Seiten in `PAGES`, Klicks in `A` (über `data-a`), Eingaben in `C` (über `data-c`) |

Felder einer Übung: `id`, `n` Name, `p` Bewegungsmuster (z. B. `push_h`, `pull_v`, `knee`, `core_s`, `skill_fl`), `m` Muskel, `e` Gerät, `t` 1 = auf Zeit, `l` Stufe 1–3, `c` Bereich (`c` Calisthenics, `k` Kraft, `a` Ausdauer, `m` Beweglichkeit), `h` Hinweis, `img` Anzahl Fotos.

## Prüfen
```
node --test formwerk/tools/test.mjs          # Daten, alle 1.400+ Plan-Kombinationen, Auswertung
cd formwerk && python3 -m http.server 8057   # dann:
node formwerk/tools/e2e.cjs [Bildordner]     # Durchlauf im Browser, optional mit Bildschirmfotos
```
Figuren ansehen: `http://localhost:8057/tools/figuren3d.html` (`?von=0&n=72&cols=8`, `?ids=a,b`, `?sex=f`), 2D-Rückfall `tools/figuren.html`.
3D-Figur: `js/body.js` (three.js r160 in `lib/`, Modelle `models/mann.gltf`/`frau.gltf` + Frisuren `haar_<art>`, gebaut mit `tools/figur.py` aus dem CC0-Paket „Universal Base Characters“ von Quaternius; Sportkleidung und Muskel-Markierung malt der Shader in `dress()`). Eine Bewegung in `js/anim.js` → `MOVES` besteht aus zwei Haltungen (Hüfte `h`, Schulter `s`, Hand `ha`, Fuß `f`, optional zweite Seite `ha2`/`f2`; dritte Zahl = seitlicher Abstand in Metern), dazu Geräte `p`, Anker `an` (`f`/`ha`/`h`), Blick `view`. Zuordnung über `BY_ID`, Schlüsselwörter für eigene Übungen in `WORDS` (`guess(text)`).
Übungen neu bauen: `python3 tools/build.py <exercises.json der free-exercise-db> [--bilder]`, Symbole: `node tools/icon.cjs`.
Bei Änderungen `CACHE` in `sw.js` erhöhen, neue Dateien in `FILES`.

## Quellen
Die 3D-Figur stammt von Quaternius (Universal Animation Library, CC0), three.js steht unter MIT. Die Übungsauswahl orientiert sich an der gemeinfreien **free-exercise-db** (github.com/yuhonas/free-exercise-db, Unlicense). Namen, Hinweise, Einteilung und die Calisthenics-Stufen sind eigene Arbeit.

## Fahrplan (Wünsche des Nutzers)
- [x] v0.1/0.2: Ziele, Planvorschlag, Anpassen, Bibliothek, Begleitung mit Timer, Auswertung, Figuren-Animation
- [x] v0.3: einheitliche 3D-Animation für jede Übung mit Geräten, Trainings-Übersicht im Kreis (überspringen, umsortieren, ändern), eigene Übungen mit Animation aus der Beschreibung
- [x] v0.4: Muskel-Karte am 3D-Körper, Wochenziel + Serie, automatische Steigerung, Mehrphasen-Animationen (`k` = Zwischenhaltungen), Wischen im Training, Countdown, Sprachansagen, Vibration, Konfetti
- [x] v0.5: Aufwärmen passend zum Tag (abschaltbar), Notiz je Einheit, Körpergewicht-Verlauf, Plan teilen per Code (`FWP.…`, eigene Übungen kommen mit)
- [x] v0.6: Supersätze (⛓ im Plan: zwei Übungen im Wechsel ohne Pause), Trainingskalender, 16 Abzeichen
- [x] v0.7: Zirkel (Tag reihum, je ein Satz pro Runde), Erholungswoche (bis Sonntag: 60 % der Sätze, 10 % leichter, keine Steigerung)
- [x] v0.8: Tempo-Vorgaben je Übung (Ablassen–Halten–Hoch, z. B. 3-1-1): Taktgeber mit Tönen, Zähler und Figur im selben Takt, Satz trägt sich selbst ein
- [x] v0.9: Trainingspartner – Vergleich per Code (letzte 4 Wochen + Bestwerte in gemeinsamen Übungen), ohne Server
- [x] v0.10: Wochen-Herausforderung mit Partnern (Einheiten, Minuten, kcal oder Sätze in 7 Tagen; Code teilen, Stände über den Vergleichs-Code)
- [x] v0.11: Übungs-Herausforderung (z. B. 200 Klimmzüge oder 600 s Plank in 7 Tagen)
- [x] v0.12: Abzeichen für geschaffte und gewonnene Herausforderungen (jetzt 20 Abzeichen)
- [x] v1.0: neues Design, Kalorienzähler mit Barcode-Scanner, Ernährungsziele und Tagespläne, Wasser/Schlaf
- [x] v1.1: Übergänge, Wisch-Gesten, mitlaufende Ringe, Scanner-Rückmeldung
- [x] v1.2: Wie gestern, Lieblingsmahlzeiten, Rückgängig, Tagesplan mit Eiweißziel, Tauschen und Ausschlüssen
- [x] v1.3: Rezepte, Mehrfach-Scan
- [x] v1.4: Einkaufsliste, Wochenrückblick
- [x] v1.5: Vorschlag zur Ziel-Anpassung, Ernährungs-Abzeichen
- [x] v1.6: Einsteiger-Hilfe 1 – Einstufung, Zu schwer/Zu leicht, Technik-Hinweise
- [x] v1.7: Einsteiger-Hilfe 2 – Begriffe erklären, Einsteiger-Modus
- [x] v1.8: Einsteiger-Hilfe 3 – geführte erste Woche, einfache Ernährungs-Ansicht, Erwartungen
- [x] v1.9: Handmaße zum Schätzen ohne Waage (Einsteiger-Liste damit abgearbeitet)
- [x] v2.0: Mein Profil, Blutwerte & Dokumente
- [x] v2.1: Zusammenführung mit Kastel Sports
- [x] v2.2: Technik-Check mit der Kamera (Kniebeuge, Liegestütz)
- [x] v2.3: menschliche Figur (Mann/Frau mit Gesicht, Frisur, Sportkleidung) statt Gliederpuppe, Atmen, weicher Lichtkreis
- [x] v2.5: Technik-Check toleranter (Füße/Knie dürfen fehlen, schräge Kamera, kurze Aussetzer), an echten Videos geprüft
- [x] v2.6: Technik-Check auch für Klimmzug, Ausfallschritt, Kreuzheben und Plank (Haltezeit), an 16 echten Videos geprüft
- [x] v2.7: Technik-Check für Dips, Rudern, Schulterdrücken und Hip Thrust/Beckenheben; Plank-Zeit wird als Satz eingetragen
- [x] v2.7.1: Fehler aus der Design-Prüfung behoben – schwarzer Kasten auf „Fortschritt“ (Partner/Herausforderung), „Plan anpassen“ öffnet den richtigen Tag, Wochenrückblick-Karte, Gewichts-Hinweis bei Lean Bulk/Bulk, leeres Gewichtsfeld, Tendenz ohne laufende Woche, Löschen mit Rückgängig, Rückfrage vor „Code laden“, dunkle iOS-Bedienelemente, kein Neuladen beim ersten Öffnen
- [x] v2.8: Neues Design Teil 1 (Richtung „Kraftvoll & sportlich“) – Startseite mit großer „Heute dran“-Karte (Figur, Übungen/Minuten/Sätze, Wochenleiste Mo–So, ein Startknopf, Übungsliste zum Aufklappen), Tageskarte mit Ringen und Schnelleingaben (Wasser, Gewicht, Schlaf per Blatt), Training mit Daumen-Leiste unten (zurück · Hauptaktion · weiter), Satz-Chips (erledigt antippen = zurücknehmen), Zusatzgewicht bei Körpergewicht-Übungen erst auf Wunsch, größere Pause; Linien-Symbole statt Emoji in Kopf und Leiste, Schalter statt Kästchen, Meldungen oben, ausgewählte Chips weich statt orange Fläche.
- [x] v2.8.1: Design Teil 2 (Anfang) – Essen, Plan, Profil, Fortschritt im selben Stil: kräftige Überschriften, ruhige Karten, Makro-Farben (Eiweiß blau, Kohlenhydrate grün, Fett lila), Schalter, ausgewählte Pläne mit orangem Rand.
- [x] v2.9.0: Zusammenführung Teil 1 – App heißt jetzt „Kastel Sports“, sechs Akzentfarben im Profil umschaltbar (Orange, Gold, Eisblau, Limette, Rot, Violett; färbt auch den Zielmuskel der 3D-Figur). Bild: `docs/v2.9-farben.png`. Als Nächstes: Einstieg, Fitness-Check, Trainingsort/Geräte, Erholung im Plan und neue Übungen aus `kastel-sports/` übernehmen.
- [x] v2.10.0: Zusammenführung Teil 2 – aus Kastel Sports übernommen: Einstieg in 5 Schritten (Über dich, Ziel, Training bisher, Fitness-Check, Level), Fitness-Check mit Level 1–3 und Balken je Bereich (im Profil wiederholbar, Verlauf unter Fortschritt), Trainingsort (Zuhause/Fitnesspark/Studio) + Zusatzgeräte, Recovery für einen Bereich im Plan-Assistenten (eigene Reha-Tage, in jedem Training oder nur Recovery), neue Übungen mit Faszienrolle und Plyo-Box, Skill-Pausen. Bild: `docs/v2.10-einstieg.png`.
- [x] v2.11.0: Eine gemeinsame Übungsbibliothek (298 Übungen aus beiden Apps, Muskeln für alle). Figur wie in Kastel Sports: einfarbiger Studio-Stil als Standard, Hautton in sieben Abstufungen, trainierte Muskeln in der Akzentfarbe; die bisherige Figur bleibt als Stil „Sportlich“ wählbar. Dazu: Figuren hängen nicht mehr (iOS-Leinwand-Budget), Übersicht markiert Übungen, die in die Pause passen, Körperdaten aus Kastel Sports werden übernommen. Bild: `docs/v2.11-figur.png`.
- [x] v2.12.0: Trainingsablauf wie in Kastel Sports – Start in der Übersicht im Kreis, nach jeder fertigen Übung zurück dorthin. Neu: Fortschritt in Prozent (Balken oben und Ring um die Mitte), in der Pause läuft der Timer groß in der Mitte der Übersicht (±15 s, ▶ weiter). Der bisherige Ablauf bleibt in den Einstellungen wählbar. Bild: `docs/v2.12-ablauf.png`.
- [x] v2.13.0: Pause nach Belastung und klare Sperre. Pausen: schwer 3:00 (Profi-Übungen, anspruchsvolle Skills wie Pistol Squats, Langhantel-Grundübungen, Hauptübung beim Ziel Kraft, Übungen über der eigenen Stufe), normal 1:30, leicht 0:45 (Isolation und Rumpf); im Plan „Pausen nach Belastung neu setzen“. In der Pause sind Übungen für dieselben Muskeln oder dieselbe Körperregion (Beine, Drücken, Ziehen, Rumpf) jetzt standardmäßig gesperrt (🔒) – nach Pistol Squats also alle Beinübungen; Dehnen bleibt frei. Einstellung „In der Pause Übungen für dieselben Muskeln sperren“.
- [x] v2.14.0: „Heute“ ist ein Dashboard wie in Kastel Sports, ergänzt um Ernährung: Trainingsziel des Tages (erreicht/offen), Ringe für Kalorien, Eiweiß, Ballaststoffe, Wasser und Mikronährstoffe (Vitamin C, Calcium, Eisen, Magnesium, B12 – antippen zeigt die Balken), darunter das heutige Workout mit Figuren und Start-Knopf. Die „Was heißt …?“-Hinweise sind aus und lassen sich in den Einstellungen wieder einschalten; die bisherige Startseite bleibt wählbar. Bild: `docs/v2.14-heute.png`.
- [x] v2.15.0: Animationen geprüft und korrigiert. Alle 281 Bewegungen automatisch auf unnatürliche Gelenke geprüft (`node tools/gelenke.cjs`) und als Bildbögen durchgesehen. Korrigiert: Liegestütze unten (Beine gerade statt eingeknickt), Glute Bridges (Kopf liegt auf statt im Boden, Arme am Boden), Kindhaltung, Advanced Tuck Planche (Füße in der Luft), World's Greatest Stretch (stand unter dem Boden), Burpee, Muscle-up und negative Muscle-ups (Ellbogen klappte um), Sprungkniebeuge, Hampelmann und Armkreisen (Arme gerade), Wadenheben; Füße, Zehen und Hände sinken nicht mehr in den Boden. Neu: Nordic Squats (Reverse Nordics), Profi, 3:00 Pause. Bild: `docs/v2.15-animationen-vorher-nachher.png`.
- [x] v2.16.0: Fortschritt aus der alten Kastel-Sports-App übernehmen – unter Profil den Sicherungs-Code der alten App einfügen; Trainingsverlauf mit allen Sätzen und Gewichten, Pläne, Fitness-Checks, Skills und eigene Übungen kommen dazu, nichts wird ersetzt oder doppelt eingetragen. Vorher wird automatisch gesichert, die alte App bleibt unverändert. Bild: `docs/v2.16-kastel-uebernahme.png`.
- [x] v2.17.0: Vergangene Trainings nachtragen. Im Fortschritt über „＋ Nachtragen“ oder durch Antippen eines leeren Tags im Kalender: Datum und Uhrzeit, Vorlage aus dem Plan (oder leer), Sätze mit Wiederholungen/Sekunden und Gewicht anpassen, Übungen hinzufügen oder entfernen, Dauer, Anstrengung, Notiz. Die Einheit zählt für Statistik, Kurven, Abzeichen und Herausforderungen, der Plan springt aber nicht zum nächsten Tag. Bild: `docs/v2.17-nachtragen.png`.
- [x] v2.18.0: Zwei neue Schulter-Physio-Übungen: Band-Zug mit gestreckten Armen (Band vorn über Kopfhöhe, Arme im Bogen bis zur Hüfte) einmal mit Drehung nach außen und einmal nach innen. Die Figur dreht die Arme sichtbar mit.
- [x] v2.19.0: Supersätze und Zirkel einzeln im Plan: zwei oder mehr Übungen mit ⛓ zu einer Klammer verbinden (2 = Supersatz, ab 3 = Zirkel). Im Training laufen sie reihum je ein Satz ohne Pause, Pause erst nach der Runde; alle anderen Übungen weiter Satz für Satz. Der bisherige Schalter „Ganzer Tag als Zirkel“ bleibt als Option. Bild: `docs/v2.19-klammer.png`.
- [x] v2.20.0: Vier neue Schulter-Physio-Übungen: Band-Rudern vor der Brust (stehend), Gymnastikball an der Wand kreisen, Gymnastikball an der Wand hochrollen und einarmiges Band-Rudern im Ausfallschritt mit Band am Boden (Säge). Neues Gerät „Gymnastikball“ in der Geräte-Auswahl.
- [x] v2.20.1 (vorher als v2.10.1/v2.12.1 geplant): Technik-Check repariert (seit v2.10 öffnete der Kamera-Knopf versehentlich den Fitness-Check) und im Training besser erreichbar: großer Knopf „Satz mit Kamera-Check machen“ unter der Übung, im Kamerabild steht der aktuelle Satz mit Ziel, nach „Satz fertig – auswerten“ trägt „N Wdh als Satz eintragen“ den Satz direkt ein und startet die Pause. Bild: `docs/v2.10.1-kamera.png`. App-Symbol: KS-Logo des Nutzers (`icon-180/192/512.png`, im HTML mit `?v=2`, damit das iPhone es neu lädt).
- [x] v2.22.0: Baukasten in vier geführten Schritten (Vorlage suchen → Gerät → Haltung → Ablauf) mit „Weiter“-Knopf, Rückgängig/Wiederholen, Geräte in Gruppen mit klaren Namen, seltene Einstellungen hinter „Mehr“. Band und Kabelzug: Befestigung wählbar (Boden/Knie/Hüfte/Brust/Über Kopf, vor oder hinter dir) oder als Raute im Bild frei ziehbar. Plan: `docs/PLAN-BAUKASTEN.md` (Schritt 1 und der Band-Teil von Schritt 2). ![](docs/v2.22-baukasten.png)
  - Figur und Bewegung weicher (Plan Schritt 3): Schulter, Ellbogen, Hüfte und Knie knicken runder (links vorher, rechts nachher: ![](docs/v2.22-glatter.png)), Bewegungen fahren weich an und bremsen weich ab, Übungen mit Zwischenhaltungen laufen durch statt an jeder Haltung kurz zu stoppen.
  - Nur anatomisch mögliche Bewegungen (Plan Schritt 4): Die Figur hält jetzt bei jeder Bewegung Gelenkgrenzen ein – Ellbogen und Knie knicken nur in die Richtung, die Schulter und Hüfte hergeben, und beugen höchstens 155°. Gilt für alle eingebauten und selbst gebauten Übungen. Auffällige Bewegungen laut Prüfwerkzeug: 28 → 14, keine „verdrehten“ Arme mehr (je links vorher, rechts nachher: ![](docs/v2.22-gelenke.png)). Im Baukasten stoppt das Ziehen am Gelenk-Anschlag.
  - Aufnahme → Übung (Plan Schritt 5): Im Baukasten „📹 Mich aufnehmen“ – Starthaltung einnehmen, nach dem Countdown 2–3 Wiederholungen vormachen, „Fertig“. Aus den erkannten Körperpunkten entstehen Start- und Endhaltung (bei wenig Bewegung eine Halteübung), das Tempo kommt aus den Wiederholungen; danach im Baukasten nachbessern und das Gerät wählen. Läuft nur auf dem Gerät, es wird kein Video gespeichert. Grenzen: Geräte werden nicht erkannt, nur zwei Haltungen (keine Zwischenschritte), Übungen im Hängen/ohne Bodenkontakt werden auf den Boden gesetzt; mit echter Kamera noch nicht geprüft. ![](docs/v2.22-aufnahme.png)
- [x] v2.23.0: Sportkleidung für beide Figuren auch im Standard-Stil „Studio“ – Sporthose, bei der Frau zusätzlich ein Sport-Top, im dunkleren Ton der Körperfarbe; die Muskel-Markierung bleibt sichtbar. Die bisherige Figur ohne Kleidung bleibt unter Profil → Deine Figur → Kleidung wählbar. (Auftrag „Baukasten 2.0“, Paket A.) Oben Mann, Mitte Frau, unten bisherige Figur: ![](docs/v2.23-kleidung.png)
- [x] v2.24.0: Anatomie – eine gemeinsame Gelenk-Tabelle (`js/rom.js`, Neutral-Null-Methode) für Figur, Baukasten und Prüfwerkzeug. Die Schulter kommt nicht mehr weiter hinter oder vor den Körper, als ein Mensch kann; der Baukasten hält am selben Anschlag an. Armkreisen ist jetzt ein echter Kreis mit gestreckten Armen, Handgelenke kreisen wirklich, der Ball an der Wand läuft rund.
- [x] v2.4: eigene Figur – Statur aus Größe und Gewicht (oder fest gewählt), Hautton, Frisur, Haarfarbe, Bart; Vorschau im Profil
- [ ] Ideen: Verlauf mehrerer Blutabnahmen, Mikronährstoffe im Tagebuch (bräuchte Nährstoff-Daten je Lebensmittel), Einschränkungen/Verletzungen im Plan, Fotos per Texterkennung lesen
- [ ] Ideen: Erinnerungen
- [ ] Animationen verfeinern (Griffhaltung, Zwischenhaltungen für Burpee/Muscle-up), freier Bewegungs-Baukasten
- [ ] Feinschliff nach iPhone-Test (Kalorien-Schätzung, Vorschläge, Töne)
