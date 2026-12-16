# Testkonzept

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 04.12.2026
**Issue:** #17

Das Testkonzept legt Teststrategie, Teststufen und Werkzeuge fest. Es folgt den Folien zur Qualitätssicherung: „QS I“ (06-1, Statische QS und Grundlagen des Testens) und „QS II“ (06-2, Blackbox- und Whitebox-Test). Folienangaben nennen den Foliensatz und die Foliennummer, zum Beispiel „QS II, Folie 13“. Die konkreten Testfälle entstehen in den Issues #18 bis #20, die Ergebnisse stehen im Testbericht (#21).

## 1 Testprozess

Der Testprozess hat vier Aktivitäten (QS I, Folie 54, angelehnt an IEEE 829). Jede ist einem Dokument oder Issue zugeordnet.

| Aktivität | Inhalt | Umsetzung im Projekt |
|---|---|---|
| Planung | Teststrategie, Stufen, Werkzeuge | dieses Dokument (#17) |
| Testentwurf | Testfälle und Testdaten ableiten | Abschnitt 5; Testfälle in `tests/` (#18, #19) und `akzeptanztests.md` (#20) |
| Ausführung | Tests auswählen und durchführen | `npm test` für automatisierte Tests; manuelle Durchführung der Akzeptanztests und der explorativen Session |
| Analyse | Auswertung und Diagnose | Testbericht `testbericht.md` (#21); Fehler als Issues |

## 2 Grundsätze

Die Grundprinzipien der QS I, Folien 48 bis 52 gelten für dieses Projekt wie folgt:

- **Testen zeigt Fehler, nicht ihre Abwesenheit** (Dijkstra). Bestandene Tests sind kein Beweis für Fehlerfreiheit; der Testbericht sagt deshalb, was geprüft wurde und was nicht.
- **Testen ist stichprobenbasiert.** Die Eingaben werden mit Testentwurfstechniken (Abschnitt 5) gezielt gewählt, nicht beliebig.
- **Jeder Test hat ein Testorakel** (QS I, Folie 50). Das erwartete Ergebnis stammt aus den Anforderungen: Akzeptanzkriterien der User Stories, Abläufe der Use Cases, nichtfunktionale Anforderungen und die Regeln der Buchungsfunktionen in `supabase/schema.sql`. Ist ein Orakel unklar oder widersprüchlich, wird zuerst die Anforderung geklärt. Der Code ist nie das Orakel.
- **Testurteil:** Pass, wenn das Ergebnis dem Orakel entspricht, sonst Fail.
- **Testen und Debugging sind getrennt** (QS I, Folie 51). Ein Fail wird als Issue erfasst (Failure mit Eingabe und erwartetem Ergebnis). Die Suche nach der Ursache und die Korrektur folgen danach; danach wird der Test wiederholt (Retest).
- **Aufwand dort, wo das Risiko liegt** (Pareto, QS I, Folie 12). Siehe Abschnitt 3.

## 3 Testobjekt und Prioritäten

Testobjekt ist das Programm in `src/` mit den Datenbankfunktionen in `supabase/schema.sql`. Die Reihenfolge und Gründlichkeit richten sich nach der MoSCoW-Einstufung in `docs/requirements/priorisierung.md`: Must-Anforderungen werden zuerst und am gründlichsten getestet.

| Priorität | Bereich | Begründung |
|---|---|---|
| 1 | Buchungen: Verkauf, Zugang, Korrektur, Storno (US-05, US-06, US-10, US-12; NFR-06) | Ein falscher Bestand macht das Lager wertlos (Vision). Hier liegt auch der einzige bekannte Defekt (TC-01, gleichzeitiges Wegnehmen). |
| 2 | Teile und Kategorien anlegen, ändern, löschen (US-01 bis US-04) | Voraussetzung für alle Buchungen; Prüfregeln und Löschregeln in der Datenbank. |
| 3 | Suche, Filter, Auswertung (US-07, US-08, US-13; NFR-02) | Reine Berechnungen in `util.ts` und `store.ts`, gut automatisiert testbar. |
| 4 | Oberfläche, Darstellung, Handy, Live-Aktualisierung (US-14, US-15; NFR-01, NFR-03, NFR-05) | Schwer automatisierbar; geprüft in Akzeptanztests und explorativer Session. |

## 4 Teststufen

Die fünf Teststufen der QS I, Folie 55 werden wie folgt angewendet. Nicht jede Stufe wird automatisiert; die Wahl ist begründet.

| Stufe | Prüfgegenstand im Projekt | Testorakel | Werkzeug | Issue |
|---|---|---|---|---|
| Unit | einzelne Funktionen: `util.ts` (zum Beispiel `status`, `zahl`, `reifenGroesse`, `passtZuSuche`, `ganzzahl`, `fehlerText`) | Anforderungen und Kommentare der Funktionen | Vitest, automatisiert | #18 |
| Komponente | Module mit Zustand: `Store` mit dem Demo-Backend (Buchen, Korrigieren, Stornieren, Live-Meldungen bündeln) | Regeln der Buchungsfunktionen, Use Cases UC-01 bis UC-04 | Vitest, automatisiert | #18 |
| Integration | Zusammenspiel `ui/buchung.ts` → `Store` → `Backend`; Datenbankfunktionen `buchen`, `korrigieren`, `stornieren` in Supabase | Use-Case-Abläufe, Schema | Vitest (Demo-Backend, Seiten über das DOM bedient: `happy-dom`); SQL gegen Testdatenbank, siehe Abschnitt 6 | #19 |
| System | Programm im Browser im Demo-Modus und gegen Supabase: Bedienung über die Oberfläche | Akzeptanzkriterien, NFR | manuell, ergänzt durch explorative Session | #20 |
| Abnahme | Szenarien aus Sicht der Werkstatt (Verkauf eintragen, Lieferung buchen, Verkauf rückgängig machen) | User Stories und Use Cases | manuell, Beschreibung in `akzeptanztests.md` | #20 |

Die Folien trennen Systemtest und Abnahmetest danach, wer das Szenario definiert und wie es formuliert ist (QS I, Folie 59). Im Projekt formuliert der Entwickler die Szenarien aus den Akzeptanzkriterien der User Stories; sie können im Given-When-Then-Schema beschrieben werden. Eine Durchführung durch den Auftraggeber selbst ist nicht Teil dieses Konzepts.

**Nicht automatisiert** werden die Oberflächentests mit einem Browser (Browser-Automatisierung). Die Integrationstests (IT-xx) bedienen die Seiten dagegen über das DOM in `happy-dom`, ohne Browser und ohne Prüfung von Layout: Der Aufwand stünde in keinem Verhältnis zum Nutzen bei einer Anwendung mit einem Nutzer. Die Oberfläche wird manuell geprüft.

## 5 Testentwurf

Testfälle werden aus Spezifikation (Blackbox), Struktur (Whitebox) und Erfahrung (explorativ) abgeleitet (QS II, Folie 3). Die Ansätze ergänzen sich (QS II, Folie 51): Die Blackbox-Fälle sichern ab, dass die Anforderungen erfüllt sind. Die Überdeckung zeigt, wie gründlich der Code damit getestet wurde.

### 5.1 Blackbox: Äquivalenzklassen und Grenzwerte

Vorgehen für jede Funktion oder jedes Eingabefeld (QS II, Folie 7):

1. Eingaberaum je Merkmal definieren (funktionsbasiert aus der Anforderung, bei Unklarheit schnittstellenbasiert aus der Signatur).
2. Eingaberaum in Klassen zerlegen. Die Klassen müssen disjunkt und vollständig sein (QS II, Folie 9).
3. Gültige Klassen und
4. ungültige Klassen mit einer ID versehen, zum Beispiel `1.1`, `1.a` (QS II, Folie 12).
5. Kombinationen wählen (Abschnitt 5.2).
6. Tests ausführen.

Dazu gelten diese Regeln:

- Die vier Regeln der QS II, Folie 10 liefern die Klassen: Wertebereich, Datenstruktur mit Grenzen, Bedingung, Aufzählung.
- **Jeder Testfall enthält höchstens eine ungültige Klasse** (QS II, Folie 13), damit klar ist, welcher Wert die Fehlermeldung ausgelöst hat.
- Zu jeder Grenze werden der Grenzwert und seine Nachbarn getestet, zusätzlich Sonderwerte wie 0 (QS II, Folie 16). Ein Fehler wie `>` statt `>=` fällt nur an der Grenze auf.

**Beispiel (Verkauf, US-10 und US-11).** Die Funktion `verkaufen(teil, menge)` kennt zwei Merkmale:

| Merkmal | Gültige Klassen | Ungültige Klassen |
|---|---|---|
| 1 · Menge | 1.1: Menge ≥ 1 | 1.a: Menge ≤ 0 (wird ignoriert) |
| 2 · Menge im Verhältnis zum Bestand | 2.1: Menge ≤ Bestand · 2.2: Menge > Bestand (Rückfrage) | – |

Nach Each Choice (QS II, Folie 13) genügen drei Testfälle für Bestand 5: Menge 2 (1.1, 2.1), Menge 7 mit bestätigter Rückfrage (1.1, 2.2) und Menge 0 (1.a). Die Grenzwerte ergänzen Menge 0 und 1 sowie Menge 5 und 6 (Bestand und Bestand plus eins). Die vollständige Tabelle entsteht in #18; dieses Beispiel zeigt das Vorgehen.

### 5.2 Kombinationsstrategie

Bei mehreren Merkmalen wird die Strategie nach Zahl der Kombinationen gewählt (QS II, Folie 19):

| Situation | Strategie | Begründung |
|---|---|---|
| bis etwa zehn Kombinationen, zum Beispiel Breite, Höhe und Zoll des Reifenfilters je gesetzt oder leer (2³ = 8) | All Combinations | Aufwand gering, vollständig. |
| viele Merkmale, Wechselwirkungen vermutet | Pair-wise | Jedes Paar von Blöcken mit wenigen Tests. |
| viele Merkmale, sonst ein häufigster Fall | Base Choice | Basiswahl ist der häufigste Fall aus Sicht der Werkstatt, zum Beispiel Verkauf von 1 Stück bei ausreichendem Bestand. |
| schneller Überblick vor einer Vorführung | Each Choice | Jeder Block mindestens einmal. |

Die Schwelle „etwa zehn“ ist eine Festlegung des Projekts; die Folien nennen sie nicht.

### 5.3 Whitebox: Überdeckung

- Für die Kernlogik (`util.ts`, `store.ts`, Demo-Backend in `backend.ts`) wird die **Zweigüberdeckung (C1)** als Maßstab genommen (QS II, Folie 50: C1 als Minimum). Anweisungen und Zweige, die kein Test erreicht, deuten auf toten Code oder fehlende Testfälle hin (QS II, Folie 36). Sie werden im Testbericht begründet oder durch zusätzliche Tests abgedeckt.
- **MC/DC wird nicht gefordert.** Es ist für sicherheitskritische Software vorgesehen (QS II, Folie 44); das Teilelager ist es nicht. Zusammengesetzte Bedingungen in `passtZuSuche` werden über die Äquivalenzklassen und Grenzwerte abgedeckt.
- **Schleifen** werden nach der partiellen Pfadüberdeckung getestet (QS II, Folie 49): 0, 1, 2, typische Zahl und letzte Iteration. Vollständige Pfadüberdeckung entfällt wegen der Schleifen (QS II, Folie 48).
- Die Überdeckung misst Vitest mit dem Coverage-Anbieter V8. Er meldet Anweisungs-, Zeilen- und Zweigüberdeckung, aber keine Bedingungsüberdeckung. Es gibt keinen festen Prozentwert als Ziel; entscheidend ist die Begründung der nicht erreichten Zweige.

### 5.4 Erfahrungsbasiert: explorative Session

Zusätzlich gibt es eine explorative Session von 60 bis 90 Minuten (QS II, Folie 25) auf der Oberfläche, vor allem auf dem Handy und bei Live-Aktualisierung mit zwei Geräten. Die Stufe der Exploration ist **mittel** (QS II, Folie 26): Ziel und Fokusbereiche sind in einer Test Charter vorgegeben, die Schritte frei. Gewählt wird sie, weil die Oberfläche neu für den Tester ist und der Zweck die Suche nach unerwarteten Fehlern ist, nicht ein Nachweis (QS II, Folie 27). Die Charter (Mission, Fokusbereiche, Zeitrahmen) und die Ergebnisse stehen im Testbericht. Exploratives Testen ersetzt die systematischen Techniken nicht.

## 6 Testumgebung und Werkzeuge

| Zweck | Werkzeug | Anmerkung |
|---|---|---|
| Testausführung und Zweigüberdeckung | [Vitest](https://vitest.dev) mit `@vitest/coverage-v8` | Läuft mit Vite 8 und TypeScript, ohne eigene Konfiguration des Compilers. Aufruf `npm test`; wird mit #18 eingerichtet. |
| Testdaten und Isolation | Demo-Backend (`?demo`-Modus) | Hat dieselben Buchungsregeln wie die Datenbankfunktionen und braucht keine Datenbank. Vor jedem Test wird der Bestand zurückgesetzt. |
| Austausch von Abhängigkeiten | Testdoubles über das Modulsystem | `backend` wird für Tests des `Store` und der Buchungsabläufe ersetzt (Entwurfsprinzipien, DIP). |
| SQL-Funktionen | Supabase-Projekt für Tests, getrennt von den Echtdaten | Nur dort lassen sich `buchen`, `korrigieren` und `stornieren` prüfen, TC-01 bis TC-04 eingeschlossen. |
| Statische Analyse | Biome und TypeScript (`npm run lint`, `npx tsc --noEmit`) | Siehe `docs/implementation/coding-standard.md`. Warnungen werden bewertet, nicht blind behoben (QS I, Folie 45). |
| Statische Prüfung von Hand | Informelles Review jedes Pull Requests | QS I, Folien 18 bis 23. |

Bisher gibt es kein Supabase-Projekt für Tests. Die Datenbankfunktionen bleiben deshalb ungetestet; der Testbericht (Abschnitt 6) nennt dies als Lücke.

## 7 Abschluss und Fehlerbehandlung

- **Vor jedem Pull Request** laufen `npm run lint`, `npx tsc --noEmit` und `npm test`. Alle Tests müssen bestehen (Regressionstest, QS I, Folie 60). Eine automatische Ausführung (CI) ist nicht eingerichtet.
- **Fertig** sind die Tests, wenn alle Must-Anforderungen durch Testfälle abgedeckt sind, alle Tests bestanden haben und jeder Fail als Issue erfasst ist oder durch eine Korrektur samt Retest erledigt wurde.
- **Fehler** erhalten ein Issue mit Eingabe, erwartetem und tatsächlichem Ergebnis. Der Testbericht verlinkt sie.
- **Bekannter Defekt:** TC-01 (gleichzeitiges Wegnehmen, #41) wurde im Demo-Backend beobachtet und am 16.12.2026 behoben; der Testbericht führt ihn als behoben, der Teil gegen die Datenbank bleibt offen.

## 8 Rückverfolgbarkeit

Jeder Testfall verweist auf die User Story oder Anforderung, die er prüft. Die Kennungen sind `UT-xx` für Unit- und Komponententests, `IT-xx` für Integrationstests und `TC-xx` für Akzeptanztests (bereits vergeben). Die Zuordnung zu Anforderungen steht in der Traceability-Matrix (`docs/traceability.md`, #24).

## 9 Abweichungen von den Folien

- **Werkzeug:** Die Folien zeigen Beispiele mit Python (`unittest`, `behave`). Hier kommt Vitest für TypeScript zum Einsatz; die Konzepte (Testorakel, Testurteil, Überdeckung) sind dieselben.
- **Schwelle für Kombinationsstrategien** (Abschnitt 5.2) ist eine Festlegung des Projekts.
- **Keine Automatisierung der Oberflächen- und Abnahmetests** (Abschnitt 4); die Folien schreiben die Automatisierung nicht vor, nennen sie aber als Möglichkeit (Gherkin, `behave`).
