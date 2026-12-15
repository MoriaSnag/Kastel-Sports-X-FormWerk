# Plan: Baukasten, Animationen, Video → Übung

Wunsch des Nutzers (15.12.2026, diktiert). Reihenfolge = Priorität. Jeder Schritt ein eigener Pull Request.
Zurückgestellt: Thema Krankenkassen.

## Leitlinie
Der Baukasten muss **sehr intuitiv** und **zielführend** sein – kein Schnickschnack. Zielperson: z. B. eine
Physiotherapeutin, die ohne Erklärung in wenigen Minuten eine eigene Übung baut. Maßstab sind die üblichen
Usability-Regeln: ein klarer nächster Schritt, sichtbarer Zustand, Rückgängig, Fehler verhindern statt melden,
große Tippflächen (≥ 44 pt), verständliche Wörter statt Fachkürzel, sofortige Vorschau.

## Schritt 1 – Baukasten: Bedienung neu denken (`js/editor.js`)
- Geführter Ablauf in wenigen Stufen: **1 Ausgangsübung wählen** (ähnliche Übung als Vorlage) → **2 Gerät** →
  **3 Start- und Endhaltung** → **4 Vorschau & Name**. Jederzeit zurück, nichts geht verloren.
- Strichfigur-Zeichnen prüfen: was wird gezogen, was bewegt sich mit, Rückgängig/Wiederholen, „Haltung spiegeln“,
  „Start = Ende kopieren“, Fangpunkte (Boden, Gerät), 3D-Vorschau läuft sofort mit.
- Weniger Regler auf einmal: Seltenes hinter „Mehr“, Standardwerte sinnvoll.
- Am Ende messen: Aufgabe „Physio-Übung mit Band bauen“ im Browser-Test in möglichst wenigen Schritten.

## Schritt 2 – Geräte mit mehr Spielraum
- Gerät frei wählbar und kombinierbar (Band, Hantel, Ball, Bank, Wand, Stange …).
- **Gummiband:** Befestigungspunkt wählbar – Höhe (Boden / Knie / Hüfte / Brust / über Kopf oder stufenlos),
  Seite (vorn / hinten / seitlich) oder „unter dem Fuß“ / „in beiden Händen“. Band wird in 2D und 3D gezeichnet.
- Gleiches Prinzip für Kabelzug-Höhe, Bankneigung, Stangenhöhe.

## Schritt 3 – Figur glatter, Bewegung weicher (`js/body.js`, `js/anim.js`)
- Kantige Muskeln (z. B. Bizeps): Netz glätten (Normalen, ggf. Unterteilung), Beleuchtung/Material prüfen.
- Bewegungen: weiche Übergänge (Beschleunigen/Abbremsen), kein Rucken an den Umkehrpunkten,
  Zwischenhaltungen als Kurve statt Knick.
- Leistung auf dem iPhone im Blick behalten.

## Schritt 4 – Nur anatomisch mögliche Bewegungen
- Verbindliche Tabelle der Gelenk-Bewegungsbereiche (Neutral-Null-Methode: Schulter, Ellbogen, Handgelenk,
  Hüfte, Knie, Sprunggelenk, Wirbelsäule) als Daten im Code.
- Alle eingebauten Bewegungen dagegen prüfen (baut auf `tools/gelenke.cjs` aus v2.15 auf), Ausreißer korrigieren.
- Der Baukasten hält dieselben Grenzen ein: Ziehen stoppt am Gelenk-Anschlag, mit kurzem Hinweis.
- Test schlägt künftig fehl, wenn eine Übung den Bereich verlässt.

## Schritt 5 – Video → Übung („sich aufnehmen, Animation entsteht“)
- Im Baukasten: „Mit Kamera aufnehmen“. Nutzt die Erkennung des Technik-Checks (`js/pose.js`, MediaPipe, nur auf
  dem Gerät, kein Video wird gespeichert).
- Aus der Aufnahme: eine saubere Wiederholung finden → Start-, End- und Zwischenhaltungen ableiten →
  auf die Gelenkgrenzen aus Schritt 4 begrenzen → in den Baukasten übernehmen, dort von Hand nachbessern.
- Geräte: zunächst vom Nutzer wählen lassen (Vorschlag aus der Haltung, z. B. Hände über Kopf fest = Stange).
  Automatische Objekterkennung ist ein späterer Ausbau und wird ehrlich als unsicher gekennzeichnet.
- Mit echten Videos prüfen (wie beim Technik-Check), auf dem iPhone testen lassen.
