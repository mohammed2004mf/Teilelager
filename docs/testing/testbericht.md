# Testbericht

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 16.12.2026
**Issue:** #21
**Bezug:** [Testkonzept](testkonzept.md), [Akzeptanztests](akzeptanztests.md), [Traceability-Matrix](../traceability.md)

Der Testbericht fasst zusammen, was getestet wurde, mit welchem Ergebnis, welche Fehler gefunden wurden und was ungetestet blieb. Er schließt den Testprozess nach dem Testkonzept ab (Abschnitt 1 Testprozess, Abschnitt 7 Abschluss). Aufbau nach QS I, Folie 54: Testplanung und -steuerung, Testentwurf, Testausführung, Testabschluss.

## 1 Zusammenfassung

| Teststufe | Testfälle | Durchgeführt | Bestanden | Nicht bestanden |
|---|---|---|---|---|
| Unit und Komponente (automatisiert) | UT-01 bis UT-20 (76 Tests) | 76 | 76 | 0 |
| Integration (automatisiert) | IT-01 bis IT-04 (14 Tests) | 14 | 12 | 2 (bekannte Fehler #41, #42, siehe Abschnitt 4) |
| Akzeptanz (manuell, Demo-Modus) | TC-01 bis TC-28 | 28 | 25 | 3 (TC-02, TC-20, TC-28) |

- Alle automatisierten Tests laufen durch (`npm test`: 88 bestanden, 2 erwartete Fehlschläge). Die beiden erwarteten Fehlschläge sind bekannte Fehler, die mit `it.fails` markiert sind. Sie melden einen Fehler, sobald der Defekt behoben ist und die Markierung entfernt werden muss.
- Insgesamt vier Fehler sind gefunden und als Issues erfasst: #41, #42, #43, #44. Keiner ist behoben.
- Nicht geprüft sind die SQL-Funktionen in Supabase, die Anbindung an die echte Datenbank, die Installation als App, eine Messung der Antwortzeiten und die explorative Session (Abschnitt 6).

## 2 Testumgebung

| Punkt | Angabe |
|---|---|
| Werkzeug | Vitest 5.1.2 mit `@vitest/coverage-v8`, Testumgebung `happy-dom` (DOM ohne Browser) |
| Datenbank | Demo-Backend (`localStorage` und `BroadcastChannel`). `tests/setup.ts` bricht ab, wenn Supabase-Zugangsdaten geladen sind, damit kein Test die echte Datenbank berührt. |
| Statische Prüfung | Biome (`npm run lint`), TypeScript (`npx tsc --noEmit`); beide ohne Meldung |
| Akzeptanztests | Chromium im Browserbereich der Entwicklungsumgebung, 1024 × 768 Pixel, für TC-28 375 × 812 Pixel; Demo-Modus (`npm run dev`, Adresse mit `?demo`) |
| Datum der Durchführung | 16.12.2026 |
| Version | Stand `main` nach Pull Request #46 (Basis für Tag v1.0) |

## 3 Was wurde getestet

### 3.1 Unit- und Komponententests (UT-01 bis UT-20)

Beschreibung und Kennungen stehen in [`tests/README.md`](../../tests/README.md). Geprüft sind die reinen Hilfsfunktionen (`util.ts`), die Buchungsregeln des Demo-Backends (`buchen`, `korrigieren`, `stornieren`, Löschregel), der Datenstand mit Live-Aktualisierung (`store.ts`) und der Buchungsablauf (`ui/buchung.ts`) mit Rückfrage als Testdouble. Die Testfälle sind nach dem Testkonzept aus Äquivalenzklassen und Grenzwerten abgeleitet.

### 3.2 Integrationstests (IT-01 bis IT-04)

Die Integrationstests setzen die echten Seiten `lagerliste`, `zugang` und `verkauf` zusammen mit `ui/buchung.ts`, `Store` und Demo-Backend ein. Nur die Rückfrage (`ui/modal.ts`) und die Meldung (`ui/toast.ts`) sind durch Testdoubles ersetzt. Die Tests bedienen die Seiten über das DOM (Klick, Eingabe, Absenden) und prüfen die Anzeige, den Datenstand im `Store` und den Stand im Backend. Datei: [`tests/integration/seiten.test.ts`](../../tests/integration/seiten.test.ts).

| Testfall | Prüfgegenstand | Anforderung | Ergebnis |
|---|---|---|---|
| IT-01 | Schnellbuchung in der Lagerliste: Anzeige, Verkauf, Zugang mit Menge, Verkauf über den Bestand mit bestätigter und abgelehnter Rückfrage | US-05, US-10, US-11; UC-01, UC-03 | 5 bestanden |
| IT-01 (Menge 0) | Menge 0 bucht nichts | US-05, US-10, NFR-04 | **erwartet fehlgeschlagen**, Fehler #42 |
| IT-02 | Seite „Bestand ändern“: Hinzufügen, Wegnehmen (nicht als Verkauf gezählt), Nachzählen; Bestand = Zugänge − Verkäufe | US-05, US-06; NFR-06; UC-03, UC-04 | 4 bestanden |
| IT-03 | Verkauf auf der Verkaufsseite erscheint in der Auswertung; Rückgängig mit bestätigter und abgelehnter Rückfrage | US-10, US-12, US-13; UC-01, UC-02, UC-06 | 3 bestanden |
| IT-04 | Gleichzeitiges Wegnehmen auf zwei Geräten verliert keine Buchung | NFR-06, US-06; Q-03 | **erwartet fehlgeschlagen**, Fehler #41 |

Die Stufe „Integration“ des Testkonzepts nennt zusätzlich die SQL-Funktionen in Supabase. Diese sind nicht getestet (Abschnitt 6).

### 3.3 Akzeptanztests (TC-01 bis TC-28)

Jede der 15 User Stories hat mindestens einen Testfall, jedes Akzeptanzkriterium ist in mindestens einem Testfall geprüft (siehe [Akzeptanztests, Abschnitt 3](akzeptanztests.md#3-übersicht)). Die Durchführung ist dort je Testfall mit Eingabe, erwartetem und beobachtetem Ergebnis festgehalten. Von 28 Testfällen bestanden 25. TC-01, TC-03 und TC-04 zählen mit dem Ergebnis im Demo-Modus; ihr Teil gegen die Datenbank ist offen.

## 4 Gefundene Fehler

| Issue | Titel | Gefunden in | Anforderung | Schwere | Status |
|---|---|---|---|---|---|
| [#41](https://github.com/mohammed2004mf/Teilelager/issues/41) | Gleichzeitiges Wegnehmen auf zwei Geräten verliert eine Buchung | TC-01, IT-04 | NFR-06 (Must), US-06 | hoch: Bestand weicht von der Summe der Buchungen ab | offen |
| [#42](https://github.com/mohammed2004mf/Teilelager/issues/42) | Schnellbuchung in der Lagerliste bucht bei Menge 0 ein Stück | TC-02, IT-01 | US-05, US-10, NFR-04 | mittel: falsche Buchung nach Fehleingabe | offen |
| [#43](https://github.com/mohammed2004mf/Teilelager/issues/43) | Lagerliste: Filter lassen sich nur ohne Treffer mit einem Klick zurücksetzen | TC-20 | US-08 | niedrig: Komfort | offen |
| [#44](https://github.com/mohammed2004mf/Teilelager/issues/44) | Handy: Bestand und Buchungsknöpfe nur per seitlichem Scrollen erreichbar | TC-28 | US-15, NFR-05 | mittel: Hauptfunktion auf dem Handy umständlich | offen |

Die Schwere ist eine Einschätzung des Entwicklers nach den Prioritäten der betroffenen Anforderung. #41 und #42 sind zusätzlich durch je einen automatisierten Test belegt. Wird einer der Fehler behoben, schlägt der zugehörige Test mit `it.fails` fehl und die Markierung wird entfernt (Regressionstest).

## 5 Testabdeckung

Gemessen mit `npm run test:coverage` (V8) über `util.ts`, `store.ts`, `backend.ts` und `ui/buchung.ts`:

| Datei | Anweisungen | Zweige | Funktionen | Zeilen |
|---|---|---|---|---|
| `util.ts` | 100 % | 100 % | 100 % | 100 % |
| `store.ts` | 100 % | 86,7 % | 100 % | 100 % |
| `ui/buchung.ts` | 83,8 % | 64,4 % | 90,9 % | 91,2 % |
| `backend.ts` | 72,8 % | 66,3 % | 59,2 % | 71,8 % |
| **Gesamt** | **84,5 %** | **79,9 %** | **75,0 %** | **84,9 %** |

`util.ts` taucht in der Ausgabe von Vitest nicht auf, weil Dateien mit vollständiger Abdeckung ausgeblendet sind; der Wert stammt aus der Auswertung der Unit-Tests.

**Bewertung der nicht erreichten Teile** (Testkonzept, Abschnitt 5.3: Begründung statt fester Zielwert):

- `backend.ts`: Der nicht erreichte Teil ist der Supabase-Zweig (Aufrufe an die echte Datenbank, `pruefe`-Hilfen, Anmeldung). Er läuft nur gegen ein Supabase-Projekt. Der Demo-Zweig ist über die Unit- und Integrationstests abgedeckt.
- `ui/buchung.ts`: Offen sind der Klick auf die Teilezeile (Navigation per `location.hash`, Zeilen 170 bis 172) und die Sperre der Enter-Taste im Mengenfeld (Zeilen 192 bis 193); beides ist im Browser sinnvoller prüfbar.
- `store.ts`: Ein Zweig in `beiSichtbar` (Tab wird sichtbar) und der Fall „Buchung ohne Teil oder Bestand“ in `uebernehmeBuchung`.
- Nicht in der Messung enthalten sind die Seiten unter `src/views/`. Sie werden durch die Integrationstests nur an den Stellen durchlaufen, die die Tests bedienen, und sind im Übrigen durch die Akzeptanztests geprüft.

Die Abdeckung beweist nicht die Fehlerfreiheit. Die Fehler #41 und #42 liegen in Code, der durchlaufen wird; sie zeigen sich erst durch das Testorakel (die Anforderung), nicht durch die Überdeckung (QS II, Folie 51).

## 6 Nicht getestet und offene Punkte

| Lücke | Grund | Auswirkung |
|---|---|---|
| SQL-Funktionen `buchen`, `korrigieren`, `stornieren` und Zugriffsregeln (RLS) in Supabase | Kein Supabase-Projekt für Tests; die Zugangsdaten in `.env.local` verweisen auf die echten Daten, deshalb sperrt `tests/setup.ts` den Datenbankzugriff | NFR-06 und NFR-08 gegen die Datenbank ungeprüft; TC-01, TC-03, TC-04 nur im Demo-Modus durchgeführt |
| Live-Aktualisierung zwischen zwei Geräten gegen Supabase Realtime | wie oben; im Demo-Modus per `BroadcastChannel` geprüft (UT-16, UT-17) | NFR-01 teilweise |
| Messung nach Qualitätsszenario Q-01 (20 Buchungen, ≤ 2 s) | Keine Messung durchgeführt | NFR-01 offen |
| Installation als App und Nutzung auf einem echten Handy (TC-28, NFR-10) | Nur Emulation der Bildschirmgröße im Browserbereich | NFR-05 und NFR-10 teilweise |
| Test mit Nutzern (NFR-03) | Nicht durchgeführt | NFR-03 offen |
| **Explorative Session** (Testkonzept, Abschnitt 5.4, Charter: Oberfläche auf dem Handy und Live-Aktualisierung mit zwei Geräten, 60 bis 90 Minuten) | Nicht durchgeführt | Keine Befunde aus erfahrungsbasierten Tests; sie bleibt eine Lücke des Testprozesses |
| Prüfung der ausgelieferten Kopfzeilen und Browser-Matrix (NFR-08, NFR-10) | Nicht durchgeführt | siehe Traceability, Abschnitt 7 |

## 7 Bewertung

Das Fertig-Kriterium des Testkonzepts (Abschnitt 7) ist **teilweise erfüllt**:

- Erfüllt: Alle automatisierten Tests bestehen. Jede User Story hat mindestens einen Testfall. Jeder Fehlschlag ist als Issue erfasst und im Testbericht verlinkt. Lint und Typprüfung sind ohne Meldung.
- Nicht erfüllt: Die Fehler #41 bis #44 sind nicht behoben; ein Retest steht daher aus. Die Tests gegen die Datenbank und die explorative Session fehlen.

**Einschätzung des Risikos:** Für die Abgabe sind die bekannten Fehler dokumentiert und nachvollziehbar. Der wichtigste offene Punkt ist #41, weil er eine Must-Anforderung (NFR-06) verletzt. Er tritt auf, wenn zwei Geräte dasselbe Teil über „Wegnehmen“ ändern, bevor die Anzeige des jeweils anderen aktualisiert ist. Die Lösungsidee steht im Issue (relative Buchung statt absoluter Korrektur).

## 8 Abweichungen von den Folien und vom Testkonzept

- **Integrationstests über das DOM:** Das Testkonzept schließt eine Browser-Automatisierung aus. Die Integrationstests nutzen kein Browser-Werkzeug, sondern eine DOM-Simulation (`happy-dom`) im selben Testlauf. Das ist kein Oberflächentest im Sinne der Browser-Automatisierung; Layout und Darstellung sind damit nicht geprüft.
- **Bekannte Fehler als erwartete Fehlschläge:** Die Folien beschreiben keine Markierung wie `it.fails`. Sie ist eine Festlegung des Projekts: Bekannte Fehler bleiben als Test im Regressionslauf (QS I, Folie 60), ohne den Lauf rot zu färben, und werden sichtbar, sobald sie behoben sind.
- **Explorative Session:** Im Testkonzept vorgesehen, aber nicht durchgeführt (Abschnitt 6).
