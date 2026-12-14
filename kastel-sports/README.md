# Formwerk – Trainingsplaner

Web-App fürs iPhone (über „Zum Home-Bildschirm“): Ziel wählen, Trainingsplan vorschlagen lassen, anpassen, Satz für Satz durchs Training führen lassen und die eigene Entwicklung verfolgen. Schwerpunkt: **Calisthenics**. Alles läuft offline, die Daten liegen nur auf dem Gerät.

Live: https://alexdik7.github.io/Gaming-Gang/formwerk/

## Was die App kann (v0.3.0)
- **Ziel-Hierarchie:** Ziel → Schwerpunkt → Rahmen (Stand, Tage pro Woche, Ausstattung) → Planvorschlag.
  Ziele: Calisthenics (mit Skill-Schwerpunkten Muscle-up, Handstand, Front Lever, Planche, L-Sit, Pistol Squat), Muskelaufbau, Maximalkraft, Fettabbau, Ausdauer, Mobility (auch Animal Walks & Sprünge), Allgemeine Fitness.
- **Plan anpassen:** Tage, Übungen, Reihenfolge, Sätze, Wiederholungen **oder** Zeit, Gewicht, Pause. Eigene leere Pläne möglich.
- **266 Übungen** (+ 25 Physio), darunter viele Mobility-Übungen für Hüfte, Adduktoren, Beinbeuger und Sprunggelenk sowie Animal Walks (Bärengang, Krebsgang, Entengang, Gorilla, Echse, Robbe) und Sprünge (Frog Jumps, Hocksprünge, Standweitsprung …), auf Deutsch, viele mit **Varianten** (einbeinig, ohne Gewicht, mit Band/Hantel, leichter/schwerer), die sich im Plan und im Training per ⇄ austauschen lassen. Jede Übung aus der Bibliothek lässt sich **anpassen** (Name, Details, Gerät, Animation) und jederzeit auf das Original zurücksetzen.
- **Muskeln je Übung:** jede Übung kennt ihre primären und sekundären Muskeln in 25 feinen Gruppen (vordere/seitliche/hintere Schulter, Rotatorenmanschette, Nacken, oberer Trapez, mittlerer/unterer Rücken, Quadrizeps, Beinbeuger, großes/seitliches Gesäß, Adduktoren, Hüftbeuger, Waden, Schienbein …). `overlap(a, b)` in plans.js sagt, ob sich zwei Übungen die Muskeln teilen (Grundlage für „in der Pause etwas anderes trainieren“).
- Übungsnamen einheitlich auf Englisch (Oberfläche und Hinweise deutsch), mit Filter (Bereich, Muskel, Gerät, Suche – findet englische und deutsche Namen, z. B. „Entengang“ → Duck Walk). **Jede** hat eine einheitliche 3D-Animation: eine menschliche Figur führt die Bewegung aus, der Zielmuskel leuchtet orange, Geräte (Hantel, Bank, Stange, Kabel …) sind dabei; Figur mit dem Finger drehbar, Mann/Frau in den Einstellungen
- **Trainings-Übersicht im Kreis** (erscheint beim Start jeder Einheit zuerst, im Training „◎ Übersicht“; die Figuren sind vollständig samt Gerät zu sehen): alle Übungen der Einheit, antippen öffnet das Menü der Übung mit „Jetzt diese Übung ▶“ (während der Pause gesperrt, außer andere Muskeln) und den Einstellungen – Animation ansehen, Sätze/Wiederholungen oder Dauer/Gewicht/Pause ändern, überspringen, vorziehen oder umsortieren. Für **Supersätze** lässt sich einstellen, dass es nach jedem Satz (oder nach jeder fertigen Übung) zurück in die Übersicht geht; dort steht an jeder Übung „x von y Sätzen · n übrig“, und ▶ startet direkt die gewünschte Übung
- **Eigene Übungen mit Animation**: Name und Beschreibung werden nach Schlüsselwörtern ausgewertet und der passendsten der 202 Bewegungen zugeordnet (Vorschläge antippbar). Das ist kein Sprachmodell – eine echte KI bräuchte einen Server oder einen eigenen Schlüssel
- **Skill-Pfade:** Stufen von leicht nach schwer zum Abhaken – neue Calisthenics-Pläne setzen an der richtigen Stufe an.
- **Trainingsbegleitung:** eine Übung pro Bildschirm, „Satz fertig“, Wiederholungen/Gewicht mit Plus/Minus, Pausen-Timer (muss ablaufen, bevor eine Übung für dieselben Muskeln weitergeht – eine Übung für andere Muskeln darf währenddessen starten und ist in der Übersicht grün gestrichelt umrandet; ±15 s zum Anpassen, in der Übersicht groß in der Mitte), Halte-Timer mit Signalton („Ziel erreicht“), Überspringen, Zurück, Zusatzsatz. **Einseitige Übungen** (ein Arm/Bein, Dehnungen je Seite) zählen jeden Satz links und rechts getrennt: erst links, direkt danach rechts, die Pause kommt erst nach beiden Seiten. Welche Übungen das sind, steht in `UNI` (plans.js); im Formular „Übung anpassen“ lässt es sich unter „Seiten“ umstellen. Ein laufendes Training übersteht das Schließen der App.
- **Auswertung:** jede Einheit wird gespeichert. Kalorien (Schätzung), Anstrengung 1–10, Belastung (Anstrengung × Minuten), bewegtes Gewicht, Wochen-Balken mit Tendenz, Kurve und Bestwert je Übung (besser/gleich/schwächer).
- **Sicherung:** Code kopieren und auf einem anderen Gerät laden.

## Aufbau
| Datei | Inhalt |
|---|---|
| `tools/uebungen.txt` | **Quelle der Übungen** (eine Zeile je Übung). Danach `tools/build.py` laufen lassen. |
| `js/exercises.js` | erzeugt – nicht von Hand ändern |
| `js/plans.js` | Ziele `GOALS`, Ausstattung `EQ_SETS`, Skill-Pfade `SKILLS`, Tages-Vorlagen `T`/`SPLIT`, Vorschlag `generate(o, alle)`, Vorgabe je Übung `defItem` |
| `js/level.js` | Fitness-Check: Tests je Bereich `AREAS`, Punkte `points`, Auswertung `evaluate` → Level 1–3, `skillsFrom` |
| `js/stats.js` | Kalorien `kcal` (MET × kg × Stunden, mit Anstrengung gewichtet), `load`, `volume`, Bestwert `metric`, `series`, `trend` |
| `js/anim.js` | animierte Figur: Haltungen `MOVES` (Hüfte, Schulter, Hand, Fuß – Gelenke werden berechnet), Zuordnung `BY_ID`/`BY_PAT` |
| `js/store.js` | Spielstand `formwerk.save` in localStorage |
| `js/app.js` | Oberfläche: Seiten in `PAGES`, Klicks in `A` (über `data-a`), Eingaben in `C` (über `data-c`) |

Felder einer Übung: `id`, `n` Name, `p` Bewegungsmuster (z. B. `push_h`, `pull_v`, `knee`, `core_s`, `skill_fl`), `m` Muskelgruppe (Filter, Rückfall), `m1` primäre und `m2` sekundäre Muskeln (feine Liste `MUSF` in plans.js, Quelle `tools/muskeln.txt`), `e` Gerät, `t` 1 = auf Zeit, `l` Stufe 1–3, `c` Bereich (`c` Calisthenics, `k` Kraft, `a` Ausdauer, `m` Beweglichkeit), `h` Hinweis, `img` Anzahl Fotos.

## Prüfen
```
node --test formwerk/tools/test.mjs          # Daten, alle 1.400+ Plan-Kombinationen, Auswertung
cd formwerk && python3 -m http.server 8057   # dann:
node formwerk/tools/e2e.cjs [Bildordner]     # Durchlauf im Browser, optional mit Bildschirmfotos
```
Figuren ansehen: `http://localhost:8057/tools/figuren3d.html` (`?von=0&n=72&cols=8`, `?ids=a,b`, `?sex=f`), 2D-Rückfall `tools/figuren.html`.
3D-Figur: `js/body.js` (three.js r160 in `lib/`, Modelle `models/mann.glb`/`frau.glb`). Eine Bewegung in `js/anim.js` → `MOVES` besteht aus zwei Haltungen (Hüfte `h`, Schulter `s`, Hand `ha`, Fuß `f`, optional zweite Seite `ha2`/`f2`; dritte Zahl = seitlicher Abstand in Metern), dazu Geräte `p`, Anker `an` (`f`/`ha`/`h`), Blick `view`. Zuordnung über `BY_ID`, Schlüsselwörter für eigene Übungen in `WORDS` (`guess(text)`).
Übungen neu bauen: `python3 tools/build.py <exercises.json der free-exercise-db> [--bilder]`, Symbole: `node tools/icon.cjs`.
Bei Änderungen `CACHE` in `sw.js` erhöhen, neue Dateien in `FILES`.

## Quellen
Die 3D-Figuren stammen von Quaternius (Universal Base Characters und Universal Animation Library, CC0), three.js steht unter MIT. Die Übungsauswahl orientiert sich an der gemeinfreien **free-exercise-db** (github.com/yuhonas/free-exercise-db, Unlicense). Namen, Hinweise, Einteilung und die Calisthenics-Stufen sind eigene Arbeit.

## Fahrplan (Wünsche des Nutzers)
- [x] v0.1/0.2: Ziele, Planvorschlag, Anpassen, Bibliothek, Begleitung mit Timer, Auswertung, Figuren-Animation
- [x] v0.3: einheitliche 3D-Animation für jede Übung mit Geräten, Trainings-Übersicht im Kreis (überspringen, umsortieren, ändern), eigene Übungen mit Animation aus der Beschreibung
- [x] v0.12: Übersicht zuerst, Pause muss ablaufen, einseitige Übungen links/rechts getrennt, ganze Figuren in der Übersicht
- [x] v0.15: Figuren in der Übersicht mittig, Menü beim Antippen, Pause groß in der Mitte, andere Muskeln dürfen während der Pause
- [x] v0.16: Voreingestellte Pausen nach Kategorie und Stufe (ACSM, NSCA, Meta-Analysen)
- [x] v0.18: Pistol Squats, Handstand-Liegestütze, One-Arm-Übungen u. a. bekommen Skill-Pausen
- [x] v0.20: Onboarding beim ersten Öffnen (Über dich, Ziel, Training bisher, Fitness-Check, Level → Plan), Fitness-Check mit Level 1–3 aus vier Grundübungen (überspringbar, Erinnerung nach 6 Wochen), neue Startseite „Heute“ mit einer Hauptaktion und Wochenleiste, vier Tabs Heute · Training (Pläne, Übungen, Skills) · Fortschritt · Ich, neue Pläne übernehmen Level/Tage/Geräte aus dem Profil
- [x] v0.22: Geräte individuell – Ort (Zuhause ohne Stangen, Fitnesspark mit Stange und Dip-Stangen, Studio mit allen gängigen Geräten) plus optionale Zusatzgeräte (Widerstandsbänder, Theraband/Miniband, Plyo-Box, Faszienrolle, Kurzhanteln …); neu: 5 Faszienrollen-Übungen, Box Squats, Depth Jumps
- [x] v0.21: Recovery im normalen Plan: im Plan-Assistenten einen Bereich (Schulter, Nacken, Rücken, Hüfte, Knie, Sprunggelenk) dazunehmen – eigene Reha-Tage, Physio-Block in jedem Training oder nur Recovery; der Bereich wird im übrigen Training geschont (Übungen getauscht, „statt …“), leicht oder normal belastet. Beschwerden im Profil; der Fitness-Check lässt belastende Tests weg und berechnet das Level aus den übrigen Bereichen
- [x] v0.19.1: Studio (einfarbig) als Standard, sechs Hauttöne für Sportlich
- [x] v0.19: Menschliche Figuren statt Gliederpuppe (Haut, Haare, Sportkleidung), Aussehen im Profil wählbar (Sportlich, Studio, Gliederpuppe)
- [ ] Animationen verfeinern (Griffhaltung, Zwischenhaltungen für Burpee/Muscle-up), freier Bewegungs-Baukasten
- [ ] Ernährungs-/Kalorien-Tracker als **eigene** App (später)
- [ ] Feinschliff nach iPhone-Test (Kalorien-Schätzung, Vorschläge, Töne)
