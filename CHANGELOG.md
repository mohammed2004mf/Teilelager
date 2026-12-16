# Changelog

Alle wesentlichen Änderungen am Teilelager-Programm. Pro Meilenstein gibt es ein Release (Tag): `v0.1`, `v0.2`, `v0.3`, `v0.9`, `v1.0`.

## [1.0] – 2026-12-16 – Abgabe

### Hinzugefügt
- Reflexion (`docs/reflexion.md`) und vervollständigte KI-Offenlegung (`ki-nutzung.md`).
- Unit-Tests UT-21 für `backend.wegnehmen`.
- Integrationstests (`tests/integration/seiten.test.ts`, IT-01 bis IT-05): Lagerliste, Bestand ändern und Verkauf mit Store, Buchungsablauf und Demo-Backend; gleichzeitiges Wegnehmen (#41) ist als Regressionstest abgesichert.
- Testbericht (`docs/testing/testbericht.md`): Ergebnisse aller Teststufen, Abdeckung, gefundene Fehler #41 bis #44 und Lücken (Datenbank, explorative Session).
- Vollständige Traceability-Matrix (`docs/traceability.md`): Pre-Traceability von Zielen und Quellen zu allen Anforderungen, Post-Traceability aller User Stories und NFR über Use Case, Qualitätsszenario, Architektur und Entwurf bis zu Code und Testfall mit Testurteil, Rückverfolgung jedes Moduls zu seinen Anforderungen, Abhängigkeiten zwischen Anforderungen sowie Abdeckung und Lücken.
- IDs `Z-01` bis `Z-05` für die Ziele der Produktvision.
- Akzeptanztests für alle User Stories (`docs/testing/akzeptanztests.md`, TC-05 bis TC-28) im Schema Gegeben–Wenn–Dann, mit Testbestand, Übersicht der Testurteile und Zuordnung jedes Akzeptanzkriteriums zu einem Testfall.
- Durchführung aller Akzeptanztests im Demo-Modus am 16.12.2026: 25 von 28 bestanden; Teile gegen die Datenbank und die Installation als App offen.
- Fehler-Issues #41 (gleichzeitiges Wegnehmen, TC-01), #42 (Menge 0 in der Schnellbuchung, TC-02), #43 (Filter zurücksetzen nur ohne Treffer, TC-20) und #44 (Listen auf dem Handy nur mit seitlichem Scrollen, TC-28).

### Behoben
- #41: „Wegnehmen“ ist eine relative Änderung (neue Datenbankfunktion `wegnehmen`, `backend.wegnehmen`); gleichzeitiges Wegnehmen auf zwei Geräten verliert keine Buchung mehr. Bestehende Datenbanken brauchen `supabase/schema.sql` einmal im SQL-Editor.
- #42: Menge 0 oder negative Menge in der Schnellbuchung der Lagerliste bucht nichts mehr und zeigt einen Hinweis.
- #43: In der Lagerliste gibt es bei aktivem Filter oder Suchtext den Knopf „Filter zurücksetzen“, auch wenn es Treffer gibt.
- #44: Lagerliste und Übersicht zeigen die Teile auf schmalen Bildschirmen (bis 700 Pixel) als Karten; Bestand und Buchungsknöpfe sind ohne seitliches Scrollen erreichbar.

### Geändert
- TC-01 bis TC-04 in das Schema Gegeben–Wenn–Dann überführt; Inhalt unverändert.

## [0.9] – 2026-12-16 – Implementierung und Tests

### Hinzugefügt
- Unit- und Komponententests (`tests/unit/`, UT-01 bis UT-20) mit Vitest: Hilfsfunktionen, Demo-Backend, Datenstand und Buchungsablauf; Befehle `npm test` und `npm run test:coverage`.
- Reifen: vierte Saison-Option „Wild“ im Formular „Neues Teil“ und im Datenbankschema (Check-Constraint, Migration für bestehende Datenbanken).
- Testkonzept (`docs/testing/testkonzept.md`): Testprozess, Prioritäten, Teststufen, Testentwurf (Äquivalenzklassen, Grenzwerte, Kombinationsstrategien, Überdeckung, explorative Session), Werkzeuge und Abschlusskriterien nach den Folien zur Qualitätssicherung.
- Coding-Standard (`docs/implementation/coding-standard.md`): Formatierung, Namen, Kommentare, TypeScript-Regeln und Code Smells nach dem Kapitel Implementierung der Vorlesung.
- Linter und Formatierer Biome (`biome.json`) mit den Befehlen `npm run lint` und `npm run format`; `.gitattributes` für einheitliche Zeilenenden (LF).
- Modulkommentare (Zweck, Autor, Erstellungsdatum) in allen Dateien unter `src/` und Doc-Kommentare (TSDoc) an allen exportierten Funktionen, Typen, Klassen und den Schnittstellen `Backend` und `View`.
- Hilfsfunktion `element()` in `src/ui/dom.ts`: holt ein Element aus dem Seitenaufbau und meldet fehlende Elemente mit dem Selektor.

### Geändert
- Variablen nach den Vorlesungsfolien benannt (keine Einzelbuchstaben, keine verdeckten Namen); magische Zahlen durch benannte Konstanten mit Begründung ersetzt; Modulkommentare um die Zeile „Modul“ und alle Funktionen auf Modulebene um Doc-Kommentare ergänzt.
- Abweichungen des Coding-Standards von den Folien (Zeilenlänge, Namen von Umwandlungsfunktionen, TSDoc, Werkzeug) in Abschnitt 7 des Standards festgehalten.
- Gesamter Quellcode einheitlich formatiert; alle Befunde des Linters behoben, ohne Regeln abzuschalten (unter anderem Non-Null-Assertions durch `element()` bzw. Prüfungen ersetzt).

### Entfernt
- Platzhalter `docs/change-request.md`: Laut Mitteilung des Dozenten vom 01.12.2026 gibt es keine Änderungsanforderungen; der Umgang damit ist nicht Teil der Bewertung.

## [0.3] – 2026-12-04 – Detailentwurf

### Hinzugefügt
- Entwurfsdokumente in `docs/design/`:
  - `klassendiagramm.md`: Klassendiagramme der Anwendungsstruktur und der Fachklassen (UML, PlantUML) mit Abbildung der TypeScript-Module auf UML
  - `sequenzdiagramme.md`: Sequenzdiagramme zu UC-01 „Verkauf erfassen“ und UC-02 „Verkauf rückgängig machen“ sowie zur Live-Aktualisierung
  - `datenmodell.md`: Datenmodell als UML-Klassendiagramm mit Beziehungen, Löschregeln, Prüfregeln, Indizes und Zugriffsrechten
  - `entwurfsprinzipien.md`: Bewertung nach den sechs Designprinzipien, KISS und SOLID; Muster Observer und Strategy; Verbesserungen für `v0.9`
- Use-Case-Diagramm als PlantUML-Quelltext (`docs/requirements/diagramme/anwendungsfaelle.puml`).
- Erste Akzeptanztests für Bestandsänderungen und Storno (`TC-01` bis `TC-04` in `docs/testing/akzeptanztests.md`) und erster Stand der Traceability-Matrix.

### Geändert
- Anforderungen und Architektur mit dem tatsächlichen Buchungsverhalten abgeglichen (User Stories, Use Cases, NFRs, Priorisierung, ADR-003 und weitere Architekturdokumente).
- Komponenten-, Verteilungs- und Paketdiagramm mit dem Quellcode und der Notation der Vorlesungsfolien abgeglichen.
- Reifen: Zoll als Freitext (z. B. `R16C`, `ZR17`) statt Zahl, einschließlich Datenbankspalte und Filter.
- Bezeichnung beim Anlegen eines Teils optional; ohne Angabe wird sie aus Kategorie und Angaben gebildet.

## [0.2] – 2026-11-27 – Architektur

### Hinzugefügt
- Architekturdokumente in `docs/architecture/`:
  - `qualitaetsszenarien.md`: Utility Tree und 10 messbare Qualitätsszenarien (`Q-01` bis `Q-10`), ATAM-Kurzanalyse
  - `architekturstil.md`: Herleitung des Architekturstils mit Attribute-Driven Design (Schichten im Client, Client-Server, ereignisgesteuerte Live-Aktualisierung), Alternativen und Konsequenzen
  - `strukturen.md`: Modul-, dynamische und Allokationsstrukturen
  - `komponenten.md` und `diagramme/`: Komponenten-, Verteilungs- und Paketdiagramm in UML-Notation (PlantUML)
  - `adr/`: sechs Architecture Decision Records (`ADR-001` bis `ADR-006`)
  - `entscheidungen-und-nfr.md`: Zuordnung der Entscheidungen zu den nichtfunktionalen Anforderungen mit Trade-offs
  - `sichten.md`: Zuordnung der Dokumente zu den Sichten des 4+1-Modells
- Issues und Meilensteine für die weitere Planung sowie ein Projekt-Board auf GitHub.

### Bekannt
- Technische Schuld im Code, dokumentiert in `architekturstil.md`: `backup.ts` verletzt die Schichtung und wird nicht mehr genutzt; Reste der früheren Anmeldung sind noch vorhanden. Bereinigung im Meilenstein `v0.9` geplant.

## [0.1] – 2026-11-25 – Anforderungen

### Hinzugefügt
- Projektstruktur für die Dokumentation und Tests: `docs/`, `tests/`, `CHANGELOG.md`, `ki-nutzung.md`.
- Anforderungsdokumente in `docs/requirements/`:
  - `vision.md`: Produktvision mit Leitsatz, Problem, Zielgruppe, Nutzen und Zielen
  - `stakeholder.md`: Stakeholder (`SH-01` bis `SH-04`) und Nutzerrolle Inhaber (`R-01`)
  - `user-stories.md`: 5 Epics und 15 User Stories (`US-01` bis `US-15`) mit Akzeptanzkriterien
  - `use-cases.md`: Use-Case-Diagramm und 6 Use Cases (`UC-01` bis `UC-06`) in der Kursvorlage
  - `nichtfunktionale-anforderungen.md`: 10 messbare Qualitätsanforderungen (`NFR-01` bis `NFR-10`) und Randbedingungen (`RB-01` bis `RB-05`)
  - `priorisierung.md`: Priorisierung nach MoSCoW mit Begründung
- `ki-nutzung.md`: Offenlegung des KI-Einsatzes je Artefakt.

### Geändert
- `README.md` neu strukturiert: Installation, Start und Bedienung, Tests, Projektstruktur und Dokumentation; Betrieb (Supabase, Vercel) ans Ende verschoben; auf einen Nutzer angepasst.

### Entfernt
- Veraltete Angaben zu Anmeldung und Benutzerverwaltung aus der `README.md`.

## Frühere Entwicklung (vor `v0.1`, 26.10. bis 16.11.2026)

Die Anwendung entstand vor der Dokumentation. Die Änderungen sind hier aus der Git-Historie zusammengefasst.

### Hinzugefügt
- Erste Version des Teilelagers mit Lager, Verkauf, Supabase-Anbindung und heller/dunkler Darstellung (26.10.).
- Installierbar als App: Manifest und App-Symbole (27.10.).
- „Bestand ändern“: Hinzufügen und Wegnehmen auf einer Seite, neuer Bestand groß sichtbar (02.11.).
- Marke als eigenes Feld für alle Teile, in Liste, Verkauf und Bestandsänderung über der Bezeichnung (15.11.).
- Warnung, wenn ein neues Teil schon im Lager existiert (15.11.).
- Kategorien: Handy-Ansicht als Karten statt abgeschnittener Tabelle (16.11.).

### Geändert
- Anmeldung nur mit Passwort, danach ganz ohne Anmeldung: Das Programm öffnet sich direkt (02.11.).
- Kein Verlauf mehr: Es werden nur Verkäufe gespeichert (02.11.).

### Entfernt
- Knopf „Sicherung herunterladen“ (02.11.).
