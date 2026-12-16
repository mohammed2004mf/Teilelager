# Tests

Ordner für die automatisierten Tests des Teilelager-Programms (Unit-Tests der Kernlogik sowie Integrations- bzw. Systemtests).

Aufruf: `npm test` (mit Abdeckung: `npm run test:coverage`). Kennungen und Vorgehen stehen im [Testkonzept](../docs/testing/testkonzept.md), die Akzeptanztests in `../docs/testing/`.

| Datei | Testfälle | Prüfgegenstand | User Stories / NFR |
|---|---|---|---|
| `unit/util.test.ts` | UT-01 bis UT-10 | reine Funktionen in `src/util.ts` | US-01, US-04, US-07 bis US-11, US-13, NFR-04, NFR-08 |
| `unit/backend.test.ts` | UT-11 bis UT-15 | Buchungsregeln und Stammdaten im Demo-Backend | US-02 bis US-06, US-10, US-12, US-13 |
| `unit/store.test.ts` | UT-16, UT-17 | Datenstand und Live-Aktualisierung | NFR-01 |
| `unit/buchung.test.ts` | UT-18 bis UT-20 | Ablauf von Verkauf, Zugang und Storno (Rückfrage als Testdouble) | US-05, US-10 bis US-12 |

| `integration/seiten.test.ts` | IT-01 bis IT-05 | Seiten Lagerliste, Bestand ändern und Verkauf mit Store, Buchungsablauf und Demo-Backend (über das DOM bedient); der bekannte Fehler #41 ist mit `it.fails` festgehalten, #42 und #43 sind durch Regressionstests abgesichert | US-05, US-06, US-10 bis US-13, NFR-04, NFR-06 |

`setup.ts` bricht ab, falls Zugangsdaten zu einer echten Datenbank geladen sind. `hilfen.ts` enthält die Testdaten.
