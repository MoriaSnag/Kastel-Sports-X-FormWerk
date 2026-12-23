# Zusammenarbeit – wer macht was (für Menschen und Claude)

Zwei Leute arbeiten parallel in diesem Repo, jeweils mit eigenem Claude: **Moria** (GitHub `MoriaSnag`) und **Alex** (GitHub `alexdik7`).
Jeder Claude liest diese Datei vor dem ersten Schritt und hält „Laufende Arbeiten“ aktuell.

## Regeln
1. **Vor jedem Schritt** `git fetch origin` und auf dem neuesten `main` aufsetzen; offene PRs und Branches ansehen (`gh api repos/MoriaSnag/Kastel-Sports-X-FormWerk/pulls`).
2. **Nie direkt auf `main` pushen.** Jede Änderung über einen eigenen Branch + Pull Request, in kleinen Schritten (eine Sache pro PR).
3. **Eintragen, bevor man anfängt:** Zeile unter „Laufende Arbeiten“ (Wer, Branch, Dateien/Bereich) – im selben PR oder als kleiner Vorab-Commit. Nach dem Merge wieder austragen.
4. **Fremde Bereiche nur mit Absprache** umbauen (siehe Zuständigkeiten). Kleine, nötige Anpassungen (z. B. ein neuer Aufruf) sind ok, im PR erwähnen.
5. **Versionsnummer:** `VERSION` in `js/app.js` und `CACHE` in `sw.js` ändert nur der PR, der als nächster gemergt wird. Kommt es zum Konflikt, gewinnt `main`; der eigene PR zählt eine Stufe weiter (Patch = Fehler/Design, Minor = Funktion).
6. **Konflikt in `js/app.js`/`style.css`:** nicht die Arbeit des anderen überschreiben – `main` hineinmergen, beide Änderungen behalten, Tests + e2e laufen lassen.
7. Tests vor jedem PR: `node --test tools/test.mjs`, bei Oberflächenänderungen `node tools/e2e.cjs`.
8. **Es wird nichts gelöscht** (Moria, 14.12.2026): keine Dateien, Ordner, Funktionen, Branches oder PRs des anderen entfernen – auch nicht `kastel-sports/` oder offene PRs. Löschen nur, wenn Moria UND Alex es ausdrücklich wollen.
9. **Überschreiben = alte Version ablegen** (Moria, 14.12.2026): Vor einer Änderung, die etwas Bestehendes ersetzt, den alten Stand sichern – als Branch `backup/v<Version>` (Tags lässt die Claude-Umgebung nicht pushen) und, wo es für Nutzer sichtbar ist, als umschaltbare Option („bisherige …“) in der App. Beispiel v2.11: neue Studio-Figur als Standard, die bisherige Figur bleibt unter Profil → Figur → Stil „Sportlich (bisherige Figur)“.

## Zuständigkeiten
| Bereich | Dateien | Zuständig |
|---|---|---|
| Ernährung & Gesundheit | `js/food.js`, `js/eat.js`, `js/scan.js`, `js/health.js`, `js/me.js`, `js/docs.js` | Alex |
| Technik-Check (Kamera/Video) | `js/pose.js`, `js/check.js`, `lib/mp/` | Alex |
| Design Richtung B | `style.css` (Blöcke „v2.8“ ff.), `docs/entwurf/` | Alex |
| Zusammenführung Kastel Sports → Formwerk | `js/plans.js`, `js/level.js`, `js/store.js`, Onboarding/Wizard/Training in `js/app.js`, `js/body.js`, `tools/uebungen.txt` | Moria |
| Gemeinsam (Absprache) | `js/app.js` allgemein, `sw.js`, `CLAUDE.md`, `README.md` | beide |

## Laufende Arbeiten
| Wer | Branch | Was | Dateien |
|---|---|---|---|
| Moria | `claude/project-thread-3q6dfh` (PR 2, bleibt offen) | Erster Zusammenführungs-Versuch; Inhalt doppelt zu v2.10.0, die vier fehlenden Teile kommen mit PR `claude/uebungen-figur`. | – |
| Moria | `claude/uebungen-figur` | v2.11.0: eine Übungsbibliothek (muskeln.txt ergänzt), Studio-Figur mit Hauttönen als Standard, Figuren-Stabilität, Pausen-Markierung, Kastel-Körperdaten übernehmen | `js/body.js`, `js/store.js`, `js/app.js` (figCard, look, Übersicht), `style.css` (Block v2.11), `tools/` |
| Moria | `claude/workout-ablauf` | v2.12.0: Workout-Ablauf wie Kastel Sports: Übersicht mit Fortschritt in Prozent und Timer; alter Ablauf bleibt umschaltbar | `js/app.js` (Training), `style.css` |
| Moria | `claude/heute-dashboard` | v2.14.0: Heute als Dashboard (Training + Ernährung), Erklär-Hinweise nur auf Wunsch. Berührt Alex' `js/eat.js` nur mit einer neuen Funktion `dashCard` + Blatt `microSheet`/`A.micro`; neue Datei `js/micro.js` | `js/app.js` (Startseite, Einstellungen), `js/eat.js` (nur Zusatz), `js/micro.js`, `style.css` (Block v2.14) |
| Moria | `claude/kastel-fortschritt` | v2.16.0: Fortschritt aus der alten Kastel-Sports-App per Sicherungs-Code dazumischen | `js/store.js` (`mergeCode`/`mergeInto`), `js/app.js` (`kastelCard`, `A.kmerge`), `style.css` (Block v2.16) |
| Alex | `claude/technik-check-training` (PR 4) | v2.10.1: Technik-Check repariert und im Training startbar | `js/check.js`, `js/onb.js`, `js/app.js` |
| Moria | `claude/training-nachtragen` | v2.17.0: Vergangene Trainings nachtragen (Fortschritt + Kalender), Plan zählt dabei nicht weiter | `js/app.js` (Fortschritt, neue Seite `past`), `style.css` (Block v2.17), `tools/e2e.cjs` |
| Moria | `claude/supersatz-gruppen` | v2.19.0: Supersatz/Zirkel per Klammer (einzelne Übungen verbinden), ganzer Tag als Zirkel bleibt als Option | `js/app.js` (Plan-Seite, `logSet`, Training, Übersicht), `js/coach.js` (Begriffe), `style.css` (Block v2.19), `tools/e2e.cjs` |
| Alex | `claude/kleidung` | v2.23.0: Auftrag „Baukasten 2.0“ Paket A – Sportkleidung für beide Figuren auch im Studio-Stil (danach B Anatomie, C Aufnahme, D Gerätemodell, E Bewegungsarten, F 3D-Bearbeitung, G Text → Übung; je eigener PR) | `js/body.js` (`dress`), `js/app.js` (`look`, `figCard`) |
| Alex | `claude/anatomie` (baut auf `claude/kleidung` auf) | v2.24.0: Paket B – Gelenk-Tabelle `js/rom.js`, Schulter-Reichweite, Kreis-Bewegungen | `js/rom.js` (neu), `js/body.js` (`limb`, `pose`), `js/anim.js` (`armcirc`, `wrist`, `wallball`, `phase`), `js/editor.js` (Anschlag), `tools/gelenke.*` |
| Alex | `claude/aufnahme` (baut auf `claude/anatomie` auf) | v2.25.0: Paket C – Aufnahme startet/endet von selbst, Fehler „stehend wird liegend“ | `js/capture.js`, `js/check.js` (Aufnahme-Fenster), `style.css` (`.capm`) |
| Alex | `claude/geraete` (baut auf `claude/aufnahme` auf) | v2.26.0: Paket D – Geräte-Verzeichnis `js/gear.js` | `js/gear.js` (neu), `js/editor.js` (Schritt „Gerät“), `js/body.js` (Ball-Position) |
| Alex | `claude/schritte` (baut auf `claude/geraete` auf) | v2.27.0: Paket E – Bewegungsarten, Schritte als Kacheln, Vorlagen, Übung anhängen | `js/editor.js` (Schritt „Ablauf“, `fromMove`), `js/anim.js` (`keyPos`, `keyTimes`), `style.css` (`.edtl`, `.edtile`, `.edpk`) |
| Alex | `claude/baukasten-3d` (baut auf `claude/schritte` auf) | v2.28.0: Paket F – 3D-Bearbeitung im Baukasten (Körperteil antippen, Regler), 2D bleibt umschaltbar | `js/editor.js` (Schritt „Haltung“), `js/body.js` (`data-pick`, `data-t`, Werte `sb/wr/pr/fr`), `style.css` (`.ed3*`), `tools/e2e-baukasten.cjs` | offen (PR) |
| Alex | `claude/text-uebung` (baut auf `claude/baukasten-3d` auf) | v2.29.0: Paket G – Text → Übung (feste Regeln) | `js/spec.js` (neu), `js/editor.js` (Schritt „Vorlage“), `js/anim.js` (Export `norm`/`stem`), `js/gear.js` (Wörter „Wasser“), `style.css` (`.edspec*`) | offen (PR) |
| Alex | `claude/vier-uebungen` (baut auf `claude/text-uebung` auf, enthält A–G) | v2.30.0: vier neue Übungen | `tools/uebungen.txt`, `tools/muskeln.txt`, `js/exercises.js` (gebaut), `js/anim.js` (`MOVES`, `BY_ID`, `WORDS`), `js/body.js` + `js/gear.js` (Ball am Boden) | offen (PR) |
| Alex | `claude/baukasten-bedienung` | v2.31.0: Auftrag „Echter Mensch“, Paket 1 – Bedienung des Baukastens (− / +, Knopfleiste, bleibt gleich, ⓘ, Muskel-Stufen) | `js/editor.js` (3D-Bearbeitung), `style.css` (`.ed3*`, `.chips.mus`), `js/app.js` (Legende im Formular, `opt.easy`), `tools/e2e-baukasten.cjs` | offen (PR) |
| Alex | `claude/koerper-modell` (baut auf `claude/baukasten-bedienung` auf) | v2.32–v2.35: Auftrag „Echter Mensch“, Pakete 2–5 in einem PR (#30) – Körper-Modell, Bewegungsarten, Drehen, Geräte in echten Maßen, Muskelmodell | neu `js/koerper.js`, `js/muskel.js`, `js/muskel-worker.js`; `js/gear.js` (Spalte `set`), `js/anim.js` (Bewegungsarten), `js/app.js` (nur Version, `setHeat`, `nxMusSet`, Optionen für den Baukasten); `js/editor.js` (3D-Bearbeitung), `js/body.js` (nur `cv._pts.proj` und `done()`), `style.css` (Block v2.32), `tools/gelenke.*`, `tools/test.mjs`, `tools/e2e-baukasten.cjs` |
| Moria | `claude/project-thread-7244c0` | v2.36.0: Übungen im laufenden Training anpassen/tauschen/hinzufügen, Takt bzw. Timer je Übung an/aus | `js/app.js` (Training, Übersicht, Plan-Eintrag, `lib`-Auswahl), `js/stats.js` (`metric`, `chalVal` nach Zählweise), `style.css` (Block v2.36), `tools/e2e-workout.cjs` (neu) | offen (PR) |

## Wichtig zu wissen
- Beide Apps liegen auf derselben Herkunft `moriasnag.github.io`: localStorage-Schlüssel `formwerk.save` und die Service-Worker-Caches `formwerk-v*` teilen sich Hauptordner, `kastel-sports/` und das alte Repo `kastel-sports-`. Darum Änderungen an `js/store.js` immer abwärtskompatibel halten (Felder beider Apps erhalten).
