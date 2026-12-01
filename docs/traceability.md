# Traceability-Matrix

Erster Stand für Bestandsänderungen und Storno. Die verlinkten Prüffälle nennen den erwarteten Zustand und den Umfang bisheriger Prüfungen.

| Anforderung | Architektur und Entwurf | Implementierung | Prüffall |
|---|---|---|---|
| US-06, NFR-06 · Menge wegnehmen | [ADR-003](architecture/adr/ADR-003-bestand-ueber-datenbankfunktionen.md), Q-03 | [Bestandsseite](../src/views/zugang.ts), SQL-Funktion [korrigieren](../supabase/schema.sql) | [TC-01](testing/akzeptanztests.md#tc-01) |
| US-05, US-10, NFR-04 · Eingabemenge | [Buchungsablauf](design/sequenzdiagramme.md), UC-01 und UC-03 | [Schnellbuchung](../src/ui/buchung.ts), [Verkaufsseite](../src/views/verkauf.ts), [Bestandsseite](../src/views/zugang.ts) | [TC-02](testing/akzeptanztests.md#tc-02) |
| US-12 · Verkauf stornieren | [UC-02](requirements/use-cases.md), [Storno-Sequenz](design/sequenzdiagramme.md) | [Bestätigung](../src/ui/buchung.ts), SQL-Funktion [stornieren](../supabase/schema.sql) | [TC-03](testing/akzeptanztests.md#tc-03) |
| US-03, US-12 · Verkauf nach Löschen | [Datenmodell](design/datenmodell.md), UC-02 | [Löschregel und Stornofunktion](../supabase/schema.sql) | [TC-04](testing/akzeptanztests.md#tc-04) |
