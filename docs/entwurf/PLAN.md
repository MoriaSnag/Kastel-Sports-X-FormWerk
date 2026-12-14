# Formwerk – Design- und Funktionsprüfung (Dezember, nach v2.7)

Vier Prüfer haben die App angesehen (Design, Bedienung, Funktionslücken, iPhone/Technik), jeder Befund wurde von einem
zweiten Prüfer am Code und an den Bildern gegengeprüft. Die eindeutigen Fehler sind in v2.7.1 behoben.
Entwürfe: `vorher-nachher-1..3.jpg` (Vorher | A „Ruhig & klar“ | B „Kraftvoll & sportlich“) und die HTML/CSS-Entwürfe
in `a-klar/` und `b-kraft/` (Token und Bausteine in `style.css`; Figurbilder fehlen hier, sie lagen im Scratchpad).

## Schon gut (erhalten)
- Dunkel/Orange, gute Textkontraste, Tab-Leiste mit Linien-Icons, große Tippflächen, Bewegung durchdacht.
- 3D-Figur + Technik-Check = Alleinstellungsmerkmal; Muskel-Karte, Skill-Pfade, Ernährung mit Scanner – alles offline.

## Design (gleicher Aufbau für beide Richtungen)
1. **Heute neu ordnen** – Hero „Heute dran“ mit Figur, Wochenstreifen und „Training starten“ im ersten Bildschirm;
   Tageswerte als drei Ringe mit Schnellerfassung (+250 ml, Gewicht, Schlaf); Erste Woche/Wochenrückblick als schmale Zeilen;
   Kacheln + Muskel-Karte nur noch in Fortschritt. (M)
2. **Orange-Disziplin** – volles Orange nur für die Hauptaktion je Bildschirm + aktiven Reiter; Auswahl sanft
   (rgba(255,122,47,.16) + oranger Text); Zahlen weiß mit tabellarischen Ziffern; Makros in eigenen Farben. (M)
3. **Design-System** – Farbtoken (Flächen deutlicher gestuft), Typo-Skala (34/22/17/16/14/12, Zahlen 48–72),
   Abstände 4/8/12/16/24, drei Radien. Heute 25 Schriftgrößen und 16 Radien. (M)
4. **Linien-Icons statt Emoji** – zuerst die ~20 Bedien-Icons (Kamera, Suche, Supersatz, Waage, Tropfen …). (M)
5. **iOS-Schalter** statt Kästchen, Auswahlfelder mit Pfeil. (S)
6. **Toasts dunkel und oben** statt weiß über dem Hauptknopf. (S)
7. **Training** – feste Daumenleiste ‹ | Satz fertig | ›, Satzreihe „1 ✓ 10 · 2 ✓ 9 · 3 ● 10“ mit „zuletzt“,
   großer Wdh-Stepper, Zusatzgewicht eingeklappt; Pause als großer Ring mit −15/+15/Pause beenden und „Als Nächstes“;
   ✕ → ⌄ minimieren + Mini-Leiste „Training läuft“ auf allen Seiten. (M)
8. **Plan-Editor kompakt** – eine Zeile je Übung (Ziehgriff, Bild, Name, „4 × 8 · 1:30“), Details im Blatt,
   Supersatz als Klammer; 6 Übungen pro Bildschirm statt 1,5. (M)
9. **Profil als iOS-Liste** – Kopf mit Figur + Name, Gruppen mit Icon-Kästchen; Gewicht nur an einer Stelle eintragen;
   ein Code-Feld für alle Codes. (M)
10. **Fortschritt** – Segmente Übersicht/Übungen/Körper/Abzeichen, Calisthenics-Kennzahlen (Sätze, Wiederholungen,
    Halte-Sek. statt „0 Tonnen“), Rekorde-Karte, Verlauf begrenzt. (M)
11. Skill-Pfade als echter Pfad mit Figurbildern + „Nächstes Ziel“; Trainingsabschluss mit Bestleistungen und
    Vergleich zum letzten Mal; App-Icon randlos + Startbild; Hintergrund unter der Statusleiste. (M/S)

## Funktionen (nach Nutzen für Calisthenics auf dem iPhone)
1. **Nächste Variante vorschlagen**, wenn die Wdh-Spanne in allen Sätzen geschafft ist (aus `LADDERS`). (M)
2. **Sicherung als Datei** (Teilen → „In Dateien sichern“/iCloud Drive, Wiederherstellen per Datei,
   `navigator.storage.persist()`, Erinnerung). (S)
3. **Einheiten bearbeiten/nachtragen** (Wdh korrigieren, vergessenes Training, Dauer). (M)
4. **Freies Training / Übung im Training hinzufügen oder tauschen.** (M)
5. **Erinnerungen über Kalender-Datei** (.ics mit Wochentagen, Uhrzeit, Alarm). (S–M)
6. **Körpermaße + Fortschrittsfotos** (bleiben auf dem Gerät, Vergleich). (M)
7. Stillstand erkennen → Vorschlag (Negativ, Tempo, Erholungswoche). (S)
8. Band-Unterstützung/−kg und Notiz je Übung. (S–M)
9. Teilen-Bild nach dem Training. (M)
10. Pausenende auch bei stummem iPhone hörbar machen (Audio-Session), Haptik ab iOS 18 über den Schalter-Trick. (S)

## Technik
- Service Worker: Netz mit Zeitlimit, große Dateien (Technik-Check 15,6 MB, Modelle) in eigenem Cache, nicht bei jedem Update löschen. (S)
- 3D-Figur: nur rendern, wenn eine bewegte Figur sichtbar ist; Standbilder nicht dauernd neu (Akku/Wärme); Speicher der Standbilder begrenzen. (M)
- 3D erst nach der Oberfläche laden (Start schneller). (M)
- Tippflächen ≥ 44 pt (Sprungleiste, Chips), 10-px-Schrift → 12, Schalter „Große Schrift“, VoiceOver-Namen. (S)

## Als Web-App nicht möglich (ehrlich sagen)
Pausen-Timer auf dem Sperrbildschirm/Live-Aktivität, Widgets, Push ohne Server, direkte Apple-Health-Anbindung
(höchstens über einen selbst gebauten Kurzbefehl).
