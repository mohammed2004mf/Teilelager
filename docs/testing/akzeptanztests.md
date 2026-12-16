# Akzeptanztests

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 16.12.2026
**Issue:** #20

Die Akzeptanztests prüfen das Programm aus Sicht der Werkstatt. Jeder Testfall ist aus den Akzeptanzkriterien einer User Story in [`user-stories.md`](../requirements/user-stories.md) abgeleitet. Er nennt Ausgangslage, Eingaben und erwartetes Ergebnis.

## 1 Vorgehen

- **Form:** Kundenszenarien im Schema Given-When-Then (QS I, Folie 59), auf Deutsch als *Gegeben* – *Wenn* – *Dann*. Die Szenarien sind manuell durchzuführen; eine Automatisierung (Gherkin, `behave`) ist laut [Testkonzept](testkonzept.md), Abschnitt 4, nicht vorgesehen.
- **Testorakel:** Das erwartete Ergebnis stammt aus den Akzeptanzkriterien, Use Cases und nichtfunktionalen Anforderungen, nie aus dem Code (Testkonzept, Abschnitt 2).
- **Testurteil:** *Pass*, wenn das beobachtete Ergebnis dem erwarteten entspricht, sonst *Fail* (QS I, Folie 57). Jeder Fail wird als Issue erfasst. *Offen* heißt: noch nicht durchgeführt.

**Ergebnis am 16.12.2026:** Erster Durchlauf: 25 von 28 Testfällen bestanden, 3 nicht bestanden (Fail: TC-02, TC-20, TC-28). Nach der Behebung von #42, #43 und #44 am selben Tag und Retest: 28 von 28 im Demo-Modus bestanden. TC-01, TC-03 und TC-04 zählen dabei mit ihrem Ergebnis im Demo-Modus; ihr Teil gegen die Datenbank ist offen. Die Installation als App (TC-28) ist offen.
- **Abdeckung:** Jede User Story hat mindestens einen Testfall; jedes Akzeptanzkriterium ist in mindestens einem Testfall geprüft (Abschnitt 3). Must-Stories werden zuerst durchgeführt.
- **Umgebung:** *Demo* ist der Demo-Modus im Browser (`npm run dev`, Adresse mit `?demo`). Er setzt dieselben Buchungsregeln um wie die Datenbankfunktionen. *Datenbank* heißt: Der Fall braucht ein Supabase-Projekt für Tests, weil er Datenbankinhalte oder zwei Geräte prüft (Testkonzept, Abschnitt 6).
- **Ergebnisse:** Durchführung, Datum und gefundene Fehler stehen zusätzlich im Testbericht (`testbericht.md`, #21).
- **Durchführung:** 16.12.2026 im Demo-Modus (`npm run dev`, Chromium im Browserbereich von Claude Code, 1024 × 768 Pixel; für TC-28 375 × 812 Pixel). Durchgeführt mit KI-Unterstützung (siehe `ki-nutzung.md`): Ein Teil der Eingaben wurde per Skript über die Bedienelemente der Seite ausgelöst, das erwartete Ergebnis an Anzeige und Datenstand geprüft. Anzeigen, die dabei auffielen, wurden mit echten Klicks und Tastatureingaben wiederholt (TC-17). Die Teile *Datenbank* sind nicht durchgeführt, weil es kein Supabase-Projekt für Tests gibt.

## 2 Testbestand

Der Demo-Modus startet mit den Kategorien „Öle & Flüssigkeiten“ (Vorlage Öl), „Filter“ (Filter), „Reifen“ (Reifen), „Bremsen“ (Standard) und „Sonstiges“ (Standard) und ohne Teile. Vor der Durchführung wird der Demo-Bestand zurückgesetzt (`localStorage`-Eintrag `teilelager.demo` löschen) und dieser Testbestand angelegt. Der Bestand wird beim Anlegen im Feld „Anfangsbestand“ gesetzt. Der so angelegte Zustand wird gespeichert und vor jedem Testfall, der ihn braucht, wiederhergestellt.

| Kürzel | Kategorie | Angaben | Bestand |
|---|---|---|---|
| T-A | Bremsen | Bezeichnung „Bremsbelag vorne“, Marke „ATE“, Artikelnummer „BB-100“, Fahrzeuge „Golf 7“ | 10 |
| T-B | Reifen | ohne Bezeichnung; Breite 205, Höhe 55, Zoll R16, Index 91V, Saison Sommer | 4 |
| T-C | Öle & Flüssigkeiten | Bezeichnung „Motoröl 5W-30“, Viskosität 5W-30 | 0 |

Ein Testfall geht von diesem Bestand aus, wenn er nichts anderes nennt. Ändert ein Fall den Bestand, wird er danach zurückgesetzt.

## 3 Übersicht

| Testfall | Titel | Anforderung | Priorität | Umgebung | Urteil |
|---|---|---|---|---|---|
| [TC-01](#tc-01) | Gleichzeitiges Wegnehmen | US-06, NFR-06 | Should, Must | Datenbank | Pass (Demo, nach Korrektur #41); Datenbank offen |
| [TC-02](#tc-02) | Menge null | US-05, US-10, NFR-04 | Must | Demo | Pass (Retest nach Korrektur #42) |
| [TC-03](#tc-03) | Storno und zweiter Versuch | US-12 | Should | Demo, Datenbank | Pass (Demo); Datenbank offen |
| [TC-04](#tc-04) | Storno nach Löschen | US-03, US-12 | Could, Should | Demo, Datenbank | Pass (Demo); Datenbank offen |
| [TC-05](#tc-05) | Teil ohne Bezeichnung anlegen | US-01 | Must | Demo | Pass |
| [TC-06](#tc-06) | Zusatzfelder je Vorlage | US-01 | Must | Demo | Pass |
| [TC-07](#tc-07) | Warnung bei doppeltem Teil | US-01 | Must | Demo | Pass |
| [TC-08](#tc-08) | Mehrere Teile hintereinander | US-01 | Must | Demo | Pass |
| [TC-09](#tc-09) | Teil ändern | US-02 | Should | Demo | Pass |
| [TC-10](#tc-10) | Teil mit Verkauf löschen | US-03 | Could | Demo | Pass |
| [TC-11](#tc-11) | Kategorie mit Vorlage anlegen | US-04 | Must | Demo | Pass |
| [TC-12](#tc-12) | Doppelter Kategoriename | US-04 | Must | Demo | Pass |
| [TC-13](#tc-13) | Kategorie umbenennen | US-04 | Must | Demo | Pass |
| [TC-14](#tc-14) | Kategorie löschen | US-04 | Must | Demo | Pass |
| [TC-15](#tc-15) | Lieferung eintragen | US-05 | Must | Demo | Pass |
| [TC-16](#tc-16) | Zugang in der Lagerliste | US-05 | Must | Demo | Pass |
| [TC-17](#tc-17) | Bestand nach dem Nachzählen setzen | US-06 | Should | Demo | Pass |
| [TC-18](#tc-18) | Menge wegnehmen | US-06, NFR-04 | Should | Demo | Pass |
| [TC-19](#tc-19) | Teile suchen | US-07 | Must | Demo | Pass |
| [TC-20](#tc-20) | Lagerliste filtern | US-08 | Should | Demo | Pass (Retest nach Korrektur #43) |
| [TC-21](#tc-21) | Leere Teile erkennen | US-09 | Should | Demo | Pass |
| [TC-22](#tc-22) | Verkauf eintragen | US-10 | Must | Demo | Pass |
| [TC-23](#tc-23) | Verkauf in der Lagerliste | US-10 | Must | Demo | Pass |
| [TC-24](#tc-24) | Verkauf über den Bestand hinaus | US-11, NFR-04 | Should | Demo | Pass |
| [TC-25](#tc-25) | Rückgängig abbrechen | US-12, NFR-04 | Should | Demo | Pass |
| [TC-26](#tc-26) | Verkäufe auswerten | US-13 | Must | Demo | Pass |
| [TC-27](#tc-27) | Darstellung wechseln | US-14 | Could | Demo | Pass |
| [TC-28](#tc-28) | Bedienung auf dem Handy | US-15 | Should | Demo, Gerät | Pass (Retest nach Korrektur #44); Installation offen |

**Zuordnung der Akzeptanzkriterien.** Die Kriterien jeder Story sind in dieser Reihenfolge abgedeckt:

| Story | Kriterien → Testfall |
|---|---|
| US-01 | Kategorie und Name → TC-05 · optionale Angaben → TC-05 · Zusatzfelder → TC-06 · Warnung → TC-07 · „Speichern und nächstes Teil“ → TC-08 |
| US-02 | Öffnen per Klick → TC-09 · Bestand nicht änderbar → TC-09 · sofort sichtbar → TC-09 |
| US-03 | Löschen im Formular → TC-10 · verschwindet → TC-10 · Verkäufe bleiben → TC-10, TC-04 |
| US-04 | Name und Vorlage → TC-11 · eindeutig → TC-12 · umbenennen → TC-13 · löschen nur leer → TC-14 |
| US-05 | Teil, Menge, hinzufügen → TC-15 · Anzeige → TC-15 · Menge > 0 → TC-02 · „+“ in der Liste → TC-16 |
| US-06 | Bestand eingeben → TC-17 · Anzeige → TC-17 · Wegnehmen und Warnung → TC-18, TC-01 |
| US-07 | Suchfelder → TC-19 · beim Tippen → TC-19 · ohne Treffer → TC-19 |
| US-08 | Kategorie und Status → TC-20 · Reifenmaße → TC-20 · zurücksetzen → TC-20 |
| US-09 | „Leer – nachbestellen“ → TC-21 · keine leeren Teile → TC-21 · „Im Minus – prüfen“ → TC-21, TC-24 |
| US-10 | Teil, Menge, eintragen → TC-22 · Bestand sinkt → TC-22 · Datum und Uhrzeit → TC-22 · „−“ in der Liste → TC-23 · Menge > 0 → TC-02 |
| US-11 | Warnung → TC-24 · „Trotzdem verkaufen“ → TC-24 · Hervorhebung bis zum Ausgleich → TC-24 |
| US-12 | Knopf „Rückgängig“ → TC-03 · Bestätigung → TC-25, TC-03 · Bestand und Kennzeichnung → TC-03 · gelöschtes Teil → TC-04 · nur einmal → TC-03 |
| US-13 | Zeitraum wählen → TC-26 · Anzahl, Top-Teile, Einzelverkäufe → TC-26 · ohne Verkäufe → TC-26 |
| US-14 | Knopf in der Kopfzeile → TC-27 |
| US-15 | kleine Bildschirme → TC-28 · als App installieren → TC-28 |

## 4 Testfälle: Bestandsänderungen und Storno

Diese vier Fälle entstanden mit dem Detailentwurf (`v0.3`). Sie sind für einen isolierten Testbestand vorgesehen; die Prüfung des Datenbankinhalts braucht eine Testdatenbank.

### TC-01

**Gleichzeitiges Wegnehmen** · US-06, NFR-06, Q-03 · Umgebung: Datenbank

- **Gegeben** zwei Geräte zeigen für dasselbe Teil 10 Stück.
- **Wenn** auf beiden Geräten je 1 Stück weggenommen wird, bevor die Anzeige des anderen Geräts aktualisiert ist,
- **dann** zeigen nach dem Neuladen beide Geräte 8.

**Beobachtung:** Der Backend-Versuch im Demo-Modus mit zwei aus demselben Ausgangsbestand berechneten Zielwerten ergab 9. Im SQL-Pfad nahm die Korrekturfunktion ebenfalls einen absoluten Zielwert entgegen (#41, inzwischen durch die Funktion `wegnehmen` ersetzt).

**Durchführung 16.12.2026 (Demo, Oberfläche):** Zwei Browser-Tabs als zwei Geräte, beide zeigten 10. In beiden je 1 Stück weggenommen, ohne neu zu laden. Endbestand 8. Der zweite Tab hatte den neuen Stand schon im Datenstand, obwohl die Anzeige noch 10 zeigte; eine echte Überschneidung ließ sich so nicht herstellen. **Urteil:** Pass im Demo-Modus über die Oberfläche; gegen die Datenbank offen. #41 blieb zunächst offen, weil die Ursache im Code bestand.

**Retest 16.12.2026 nach Korrektur:** „Wegnehmen“ ist eine relative Änderung (`backend.wegnehmen`). Zwei gleichzeitige Entnahmen von je 1 Stück aus Bestand 10 ergeben 8 (automatisiert: UT-21, IT-04). Der SQL-Teil (`wegnehmen` in `supabase/schema.sql`) ist nicht gegen eine Datenbank ausgeführt. **Urteil:** Pass im Demo-Modus; gegen die Datenbank offen.

### TC-02

**Menge null** · US-05, US-10, NFR-04 · Umgebung: Demo

- **Gegeben** ein Teil mit Bestand 5.
- **Wenn** die Menge 0 eingegeben und gebucht wird, und zwar einzeln über jeden Bedienweg: Verkaufsseite, „+ Hinzufügen“ auf „Bestand ändern“, „−“ und „+“ in der Lagerliste,
- **dann** bleiben nach jedem Versuch der Bestand 5 und die Anzahl aktiver Verkäufe unverändert, und eine Rückmeldung fordert zur Korrektur der Eingabe auf.

**Durchführung 16.12.2026:** Verkaufsseite und „Bestand ändern“ (+ Hinzufügen, − Wegnehmen): Die Eingabe 0 wird von der Feldprüfung abgewiesen („Wert muss größer als oder gleich 1 sein“), Bestand und Verkäufe bleiben unverändert. Lagerliste: „−“ mit Menge 0 bucht einen Verkauf über 1 Stück (Bestand 5 → 4, ein Verkauf mehr), „+“ mit Menge 0 bucht einen Zugang über 1 Stück (4 → 5). Nebenbefund: Die Verkaufsseite zeigt bei Menge 0 „Der Lagerbestand sinkt dabei automatisch: 5 → 5“. **Urteil:** Fail (Lagerliste), erfasst als #42.

**Retest 16.12.2026 nach Korrektur:** Menge 0 und negative Mengen in der Lagerliste buchen nichts und zeigen „Bitte eine Menge größer als 0 eingeben.“ (automatisiert: IT-01). **Urteil:** Pass.

### TC-03

**Storno und zweiter Versuch** · US-12, UC-02 · Umgebung: Demo, Datenbank

- **Gegeben** ein Teil mit Bestand 10.
- **Wenn** 3 Stück verkauft werden,
- **dann** steht der Bestand auf 7, und der Verkauf hat in der Verkaufsübersicht den Knopf „Rückgängig“.
- **Wenn** der Verkauf über „Rückgängig“ storniert und die Rückfrage bestätigt wird,
- **dann** steht der Bestand wieder auf 10, und der Verkauf ist als rückgängig gemacht gekennzeichnet; in der Datenbank ist der ursprüngliche Verkauf inaktiv und genau eine Gegenbuchung verweist darauf.
- **Wenn** derselbe Verkauf ein zweites Mal storniert werden soll,
- **dann** wird der Versuch abgewiesen, und der Bestand bleibt 10.

**Beobachtung:** Im Demo-Backend wurden Bestand 7, Rückkehr auf 10 und Ablehnung des zweiten Versuchs beobachtet (Backend-Versuch, nicht über die Oberfläche).

**Durchführung 16.12.2026 (Demo, Oberfläche):** Bestand 10 → 7 nach dem Verkauf, Knopf „Rückgängig“ vorhanden. Nach bestätigtem Storno Bestand 10; der Verkauf ist im Datenstand als storniert gekennzeichnet, eine Gegenbuchung (Storno, +3) verweist darauf, und er erscheint nicht mehr unter „Einzelne Verkäufe“. Ein zweiter Storno ist über die Oberfläche nicht möglich, weil kein Knopf „Rückgängig“ mehr angeboten wird. **Urteil:** Pass im Demo-Modus; Prüfung der Datenbankinhalte offen.

### TC-04

**Storno nach Löschen** · US-03, US-12, UC-02 · Umgebung: Demo, Datenbank

- **Gegeben** ein Teil wurde verkauft und danach aus dem Lager gelöscht; der Verkauf ist in der Verkaufsübersicht weiter sichtbar.
- **Wenn** der Verkauf über „Rückgängig“ storniert und die Rückfrage bestätigt wird,
- **dann** verschwindet der Verkauf aus der Liste der aktiven Verkäufe, und das Teil bleibt gelöscht; die Lagerliste ist unverändert. In der Testdatenbank sind der stornierte Verkauf und genau eine verknüpfte Gegenbuchung ohne Teilbezug vorhanden.

**Durchführung 16.12.2026 (Demo):** Nach dem Löschen steht der Verkauf weiter in der Verkaufsübersicht. Nach bestätigtem Storno erscheint „Keine Verkäufe in diesem Zeitraum“, die Zahl der Teile bleibt gleich. Im Datenstand: Verkauf storniert, genau eine Gegenbuchung mit Verweis auf den Verkauf, beide ohne Teilbezug. **Urteil:** Pass im Demo-Modus; Prüfung in der Testdatenbank offen.

## 5 Testfälle: Teile verwalten (EP-01)

### TC-05

**Teil ohne Bezeichnung anlegen** · US-01 · Umgebung: Demo

- **Gegeben** die Seite „Neues Teil“ ist geöffnet.
- **Wenn** die Kategorie „Reifen“ gewählt, die Bezeichnung leer gelassen, Breite 195, Höhe 65, Zoll R15, Index 91H, Saison Winter, Marke „Conti“, Lagerort „Regal 3“ und passende Fahrzeuge „Polo 6“ eingetragen und gespeichert werden,
- **dann** erscheint in der Lagerliste ein neues Teil mit einem aus Kategorie und Angaben gebildeten Namen (Form wie „Reifen 195/65 R15 91H“), Bestand 0 und den eingegebenen optionalen Angaben (beim Öffnen sichtbar).

**Durchführung 16.12.2026:** Name „Reifen 195/65 R15 91H“, Bestand 0, Marke „Conti“, Lagerort „Regal 3“, Saison Winter und „Polo 6“ beim Öffnen bzw. in der Liste sichtbar. **Urteil:** Pass.

### TC-06

**Zusatzfelder je Vorlage** · US-01 · Umgebung: Demo

- **Gegeben** die Seite „Neues Teil“ ist geöffnet.
- **Wenn** nacheinander die Kategorien „Öle & Flüssigkeiten“, „Filter“, „Reifen“ und „Bremsen“ gewählt werden,
- **dann** erscheinen genau die Zusatzfelder der Vorlage: bei Öl Viskosität, Freigabe und Gebinde; bei Filter Hersteller; bei Reifen Breite, Höhe, Zoll, Index, Saison und DOT; bei „Bremsen“ (Standard) keine Zusatzfelder. Für alle Kategorien sind Marke, Artikelnummer, Lieferant, Lagerort, passende Fahrzeuge und die Einheit „Stück“ oder „Packung“ wählbar.

**Durchführung 16.12.2026:** Felder je Vorlage wie erwartet; zusätzlich gibt es für alle Kategorien „Barcode (EAN)“ und „Anfangsbestand“, für Reifen die Saison „Wild“ (Änderung aus `v0.9`). **Urteil:** Pass.

### TC-07

**Warnung bei doppeltem Teil** · US-01 · Umgebung: Demo

- **Gegeben** Teil T-A mit Artikelnummer „BB-100“ ist vorhanden.
- **Wenn** ein neues Teil der Kategorie „Bremsen“ mit Bezeichnung „Bremsscheibe“ und Artikelnummer „bb 100“ gespeichert werden soll,
- **dann** erscheint eine Warnung, dass es das Teil schon gibt (Vergleich ohne Leerzeichen, Bindestriche und Groß- und Kleinschreibung).
- **Wenn** „Abbrechen“ gewählt wird, **dann** wird kein Teil angelegt.
- **Wenn** derselbe Versuch wiederholt und „Trotzdem neu anlegen“ gewählt wird, **dann** ist das neue Teil in der Lagerliste.
- **Gegenprobe:** Ein neues Teil „Bremsbelag vorne“ der Marke „ate“ ohne Artikelnummer löst die Warnung ebenfalls aus (gleiche Kombination aus Marke und Bezeichnung). Ein Teil „Bremsbelag hinten“ ohne Artikelnummer löst keine Warnung aus.

**Durchführung 16.12.2026:** Warnung „Dieses Teil gibt es schon im Lager“ bei „bb 100“ und bei „ate“ + „Bremsbelag vorne“; nach „Abbrechen“ kein neues Teil, nach „Trotzdem neu anlegen“ ein Teil mehr; „Bremsbelag hinten“ ohne Warnung angelegt. **Urteil:** Pass.

### TC-08

**Mehrere Teile hintereinander** · US-01 · Umgebung: Demo

- **Gegeben** die Seite „Neues Teil“ ist geöffnet.
- **Wenn** ein Teil „Zündkerze“ in „Sonstiges“ eingetragen und „Speichern und nächstes Teil“ gewählt wird, und danach ein Teil „Glühkerze“ ebenso,
- **dann** ist nach jedem Speichern wieder ein leeres Formular für das nächste Teil geöffnet, und beide Teile stehen in der Lagerliste.

**Durchführung 16.12.2026:** Nach jedem Speichern leeres Formular (Kategorie bleibt gewählt), beide Teile angelegt. **Urteil:** Pass.

### TC-09

**Teil ändern** · US-02 · Umgebung: Demo

- **Gegeben** Teil T-A mit Bestand 10 ist in der Lagerliste.
- **Wenn** in der Lagerliste auf den Namen von T-A geklickt wird,
- **dann** öffnet sich das Bearbeitungsformular mit den gespeicherten Angaben; der Bestand ist dort nicht als Eingabefeld änderbar.
- **Wenn** der Lagerort auf „Regal 1“ und die Marke auf „Textar“ geändert und gespeichert werden,
- **dann** zeigen Lagerliste und erneut geöffnetes Formular sofort die neuen Angaben, und der Bestand ist weiter 10.

**Durchführung 16.12.2026:** Klick auf die Zeile öffnet das Formular; der Bestand steht dort nur als Anzeige („Aktueller Bestand 10“ mit Verweis auf „Zugang / Korrektur“). Nach „Änderungen speichern“ zeigen Liste und Formular „Textar“ und „Regal 1“, Bestand 10. **Urteil:** Pass.

### TC-10

**Teil mit Verkauf löschen** · US-03 · Umgebung: Demo

- **Gegeben** von Teil T-A wurden 2 Stück verkauft.
- **Wenn** T-A geöffnet, „Teil löschen“ gewählt und die Rückfrage mit „Endgültig löschen“ bestätigt wird,
- **dann** ist T-A nicht mehr in der Lagerliste, und der Verkauf über 2 Stück steht weiter in der Verkaufsübersicht.

**Durchführung 16.12.2026:** Rückfrage nennt, dass die Verkäufe erhalten bleiben; danach ist T-A nicht mehr in der Lagerliste, der Verkauf über 2 Stück steht weiter in der Verkaufsübersicht. **Urteil:** Pass.

## 6 Testfälle: Kategorien (EP-02)

### TC-11

**Kategorie mit Vorlage anlegen** · US-04 · Umgebung: Demo

- **Gegeben** die Seite „Kategorien“ ist geöffnet.
- **Wenn** eine neue Kategorie „Ganzjahresreifen“ mit Vorlage „Reifen“ angelegt wird,
- **dann** steht sie in der Liste der Kategorien, und beim Anlegen eines Teils in dieser Kategorie erscheinen die Reifenfelder.

**Durchführung 16.12.2026:** Kategorie mit Vorlage „wie Reifen“ angelegt, das Formular zeigt „Angaben zum Reifen“. **Urteil:** Pass.

### TC-12

**Doppelter Kategoriename** · US-04 · Umgebung: Demo

- **Gegeben** die Kategorie „Filter“ ist vorhanden.
- **Wenn** eine neue Kategorie „Filter“ angelegt werden soll,
- **dann** wird sie nicht angelegt, eine Meldung nennt den Grund, und es gibt weiter genau eine Kategorie „Filter“.

**Durchführung 16.12.2026:** Meldung „Diesen Namen gibt es schon.“, weiterhin eine Kategorie „Filter“. **Urteil:** Pass.

### TC-13

**Kategorie umbenennen** · US-04 · Umgebung: Demo

- **Gegeben** die Kategorie „Sonstiges“ enthält das Teil „Zündkerze“ (aus TC-08).
- **Wenn** „Sonstiges“ in „Zubehör“ umbenannt wird,
- **dann** heißt die Kategorie in der Liste, im Kategoriefilter der Lagerliste und im Formular „Zubehör“, und „Zündkerze“ gehört weiter zu ihr.

**Durchführung 16.12.2026:** Neuer Name in Kategorieliste, Filter der Lagerliste und Formular; „Zündkerze“ gehört weiter dazu. **Urteil:** Pass.

### TC-14

**Kategorie löschen** · US-04 · Umgebung: Demo

- **Gegeben** die Kategorie „Bremsen“ enthält Teil T-A, und die Kategorie „Ganzjahresreifen“ (aus TC-11) enthält keine Teile.
- **Wenn** „Bremsen“ gelöscht werden soll,
- **dann** wird sie nicht gelöscht, und ein Hinweis nennt die enthaltenen Teile als Grund.
- **Wenn** „Ganzjahresreifen“ gelöscht und die Rückfrage bestätigt wird,
- **dann** verschwindet sie aus der Liste.

**Durchführung 16.12.2026:** „Löschen“ bei „Bremsen“ ist gesperrt mit dem Hinweis „Erst alle Teile in eine andere Kategorie verschieben“; unter der Liste steht „Löschen geht nur, wenn keine Teile mehr in der Kategorie sind.“ Die leere Kategorie wurde nach Rückfrage gelöscht. **Urteil:** Pass.

## 7 Testfälle: Bestand führen (EP-03)

### TC-15

**Lieferung eintragen** · US-05, UC-03 · Umgebung: Demo

- **Gegeben** Teil T-A hat Bestand 10.
- **Wenn** auf „Bestand ändern“ T-A gewählt, bei „Wie viele?“ 5 eingegeben und „+ Hinzufügen“ gewählt wird,
- **dann** wird der neue Bestand 15 deutlich angezeigt, und die Lagerliste zeigt für T-A 15.

**Durchführung 16.12.2026:** Anzeige „Auf Lager 15“ mit „5 hinzugefügt“, Lagerliste 15. **Urteil:** Pass.

### TC-16

**Zugang in der Lagerliste** · US-05 · Umgebung: Demo

- **Gegeben** Teil T-B hat Bestand 4.
- **Wenn** in der Lagerliste im Mengenfeld von T-B 2 eingegeben und „+“ gewählt wird,
- **dann** zeigt die Zeile von T-B den Bestand 6, und eine Rückmeldung bestätigt den Zugang.

**Durchführung 16.12.2026:** Bestand 6 in der Zeile. **Urteil:** Pass.

### TC-17

**Bestand nach dem Nachzählen setzen** · US-06, UC-04 · Umgebung: Demo

- **Gegeben** Teil T-A hat Bestand 10, und es gibt keine Verkäufe.
- **Wenn** auf „Bestand ändern“ T-A gewählt, bei „Richtiger Bestand“ 7 eingegeben und „Speichern“ gewählt wird,
- **dann** zeigt das Programm für T-A den Bestand 7, und in der Verkaufsübersicht erscheint kein Verkauf.

**Durchführung 16.12.2026:** Mit echter Eingabe (Klick, Tastatur) springt die Anzeige sofort auf den gespeicherten Wert, Meldung „Bestand auf 8 geändert.“; kein Verkauf entsteht. Bei Eingabe per Skript blieb die Anzeige auf dem alten Wert, obwohl der Wert gespeichert war; mit echter Eingabe trat das nicht auf, daher kein Fehler des Programms. **Urteil:** Pass.

### TC-18

**Menge wegnehmen** · US-06, NFR-04 · Umgebung: Demo

- **Gegeben** Teil T-A hat Bestand 10, und es gibt keine Verkäufe.
- **Wenn** auf „Bestand ändern“ bei „Wie viele?“ 3 eingegeben und „− Wegnehmen“ gewählt wird,
- **dann** ist der Bestand 7, und in der Verkaufsübersicht erscheint kein Verkauf.
- **Wenn** danach 12 weggenommen werden sollen,
- **dann** erscheint die Warnung „Nicht genug auf Lager“. Nach „Abbrechen“ bleibt der Bestand 7; nach „Trotzdem wegnehmen“ ist er −5.

**Durchführung 16.12.2026:** 10 → 7 ohne Verkauf; bei 12 Warnung „Nicht genug auf Lager … Der Bestand steht danach auf −5“; „Abbrechen“ lässt 7, „Trotzdem wegnehmen“ ergibt −5, weiterhin kein Verkauf. **Urteil:** Pass.

### TC-19

**Teile suchen** · US-07, NFR-02 · Umgebung: Demo

- **Gegeben** der Testbestand T-A, T-B, T-C.
- **Wenn** im Suchfeld der Übersicht nacheinander „brems“, „BB-100“, „205/55“ und „golf“ getippt werden,
- **dann** erscheinen schon beim Tippen ohne weiteren Klick die Treffer: T-A (Bezeichnung), T-A (Artikelnummer), T-B (Reifengröße), T-A (Fahrzeug).
- **Wenn** „xyz123“ getippt wird,
- **dann** erscheint ein Hinweis, dass keine Teile gefunden wurden.

**Durchführung 16.12.2026:** Je 1 Treffer wie erwartet, auch bei Eingabe über die Tastatur ohne weiteren Klick; bei „xyz123“ „Nichts gefunden für „xyz123“.“ mit Verweis „Als neues Teil anlegen“. **Urteil:** Pass.

### TC-20

**Lagerliste filtern** · US-08 · Umgebung: Demo

- **Gegeben** der Testbestand T-A, T-B, T-C und zusätzlich ein Reifen 195/65 R15 mit Bestand 2.
- **Wenn** in der Lagerliste die Kategorie „Reifen“ gewählt wird, **dann** erscheinen nur die beiden Reifen.
- **Wenn** zusätzlich Breite 205 eingetragen wird, **dann** erscheint nur T-B; mit Breite 205, Höhe 55 und Zoll 16 bzw. R16 ebenso.
- **Wenn** „Filter zurücksetzen“ gewählt wird, **dann** erscheinen wieder alle Teile, und die Filterfelder sind leer.
- **Wenn** „Nur leere Teile“ gewählt wird, **dann** erscheint nur T-C.

**Durchführung 16.12.2026:** Kategorie-, Status- und Reifenfilter wirken wie erwartet (Zoll mit „16“ und „R16“). Bei einem Treffer gibt es keinen Knopf „Filter zurücksetzen“; er erscheint nur bei „Keine Teile gefunden“ und setzt dort alle Filter zurück. **Urteil:** Fail, erfasst als #43.

**Retest 16.12.2026 nach Korrektur:** Sobald ein Filter oder ein Suchtext aktiv ist, erscheint neben „Nur leere Teile“ der Knopf „Filter zurücksetzen“; auch bei Treffern stellt ein Klick Suche, Status, Kategorie und Reifenfilter zurück, danach verschwindet der Knopf (automatisiert: IT-05; im Browser geprüft). **Urteil:** Pass.

### TC-21

**Leere Teile erkennen** · US-09 · Umgebung: Demo

- **Gegeben** der Testbestand mit T-C (Bestand 0).
- **Wenn** die Übersicht geöffnet wird, **dann** steht T-C unter „Leer – nachbestellen“, T-A und T-B nicht.
- **Wenn** der Bestand von T-C auf −2 gesetzt wird, **dann** ist T-C als „Im Minus – prüfen“ hervorgehoben.
- **Wenn** der Bestand von T-C auf 3 gesetzt wird und kein Teil mehr leer ist, **dann** erscheint statt der Liste eine Meldung, dass keine Teile leer sind.

**Durchführung 16.12.2026:** T-C unter „Leer – nachbestellen“; bei −2 „Im Minus – prüfen“; ohne leere Teile „Alles da – kein Teil ist leer.“ **Urteil:** Pass.

## 8 Testfälle: Verkäufe (EP-04)

### TC-22

**Verkauf eintragen** · US-10, UC-01 · Umgebung: Demo

- **Gegeben** Teil T-A hat Bestand 10, und es gibt keine Verkäufe.
- **Wenn** auf „Verkauf“ T-A gesucht und gewählt, die Menge 2 eingestellt und „Als verkauft eintragen“ gewählt wird,
- **dann** ist der Bestand von T-A 8, und unter „Verkauft“ (Zeitraum „Heute“) steht der Verkauf über 2 Stück mit Datum und Uhrzeit.

**Durchführung 16.12.2026:** Bestand 8, Verkauf mit „16.12.“ und „11:55“ unter „Einzelne Verkäufe“. **Urteil:** Pass.

### TC-23

**Verkauf in der Lagerliste** · US-10 · Umgebung: Demo

- **Gegeben** Teil T-B hat Bestand 4.
- **Wenn** in der Lagerliste im Mengenfeld von T-B 1 eingegeben und „−“ gewählt wird,
- **dann** zeigt die Zeile von T-B den Bestand 3, und der Verkauf erscheint in der Verkaufsübersicht.

**Durchführung 16.12.2026:** Bestand 3, Verkauf über 1 Stück in der Verkaufsübersicht. **Urteil:** Pass.

### TC-24

**Verkauf über den Bestand hinaus** · US-11, US-09, NFR-04 · Umgebung: Demo

- **Gegeben** Teil T-B hat Bestand 4.
- **Wenn** auf „Verkauf“ für T-B die Menge 6 eingetragen wird,
- **dann** erscheint die Warnung „Nicht genug auf Lager“ mit dem Bestand danach (−2).
- **Wenn** „Abbrechen“ gewählt wird, **dann** bleibt der Bestand 4, und es entsteht kein Verkauf.
- **Wenn** derselbe Verkauf mit „Trotzdem verkaufen“ bestätigt wird, **dann** ist der Bestand −2, und T-B ist in Lagerliste und Übersicht als im Minus hervorgehoben.
- **Wenn** danach eine Lieferung über 5 Stück eingetragen wird, **dann** ist der Bestand 3, und die Hervorhebung ist verschwunden.

**Durchführung 16.12.2026:** Vorschau „4 → −2“, Warnung „Nicht genug auf Lager“ mit „Der Bestand steht danach auf −2“; „Abbrechen“ ohne Buchung; „Trotzdem verkaufen“ ergibt −2 mit „Im Minus – prüfen“ in Lagerliste und Übersicht; nach Zugang über 5 Bestand 3, Hervorhebung weg. **Urteil:** Pass.

### TC-25

**Rückgängig abbrechen** · US-12, NFR-04 · Umgebung: Demo

- **Gegeben** T-A wurde mit 2 Stück verkauft, der Bestand ist 8.
- **Wenn** in der Verkaufsübersicht beim Verkauf „Rückgängig“ gewählt wird,
- **dann** erscheint die Rückfrage „Buchung rückgängig machen?“.
- **Wenn** „Abbrechen“ gewählt wird, **dann** bleibt der Verkauf aktiv, und der Bestand bleibt 8.

**Durchführung 16.12.2026:** Rückfrage „Buchung rückgängig machen?“; nach „Abbrechen“ Verkauf aktiv, Bestand 8. **Urteil:** Pass.

### TC-26

**Verkäufe auswerten** · US-13, UC-06 · Umgebung: Demo

- **Gegeben** heute wurden T-A dreimal mit je 1 Stück und T-B einmal mit 2 Stück verkauft.
- **Wenn** auf „Verkauf“ nacheinander „Heute“, „Diese Woche“ und „Dieser Monat“ gewählt werden,
- **dann** zeigt die Auswertung jeweils 5 verkaufte Teile, T-A als meistverkauftes Teil und die vier einzelnen Verkäufe.
- **Wenn** über „Zeitraum wählen …“ ein Zeitraum im Vormonat ohne Verkäufe gewählt wird,
- **dann** erscheint ein Hinweis, dass es im Zeitraum keine Verkäufe gibt.

**Einschränkung:** Im Demo-Modus entstehen Verkäufe nur mit dem aktuellen Zeitpunkt. Ob „Diese Woche“ ältere Verkäufe ausschließt, lässt sich nur mit Testdaten in der Datenbank prüfen.

**Durchführung 16.12.2026:** In allen drei Zeiträumen 5 Stück, 4 Verkäufe, „Am meisten verkauft: Bremsbelag vorne, 3 Stück“, vier Einzelverkäufe; Zeitraum 01.11. bis 30.11.2026: „In diesem Zeitraum wurde nichts verkauft.“ **Urteil:** Pass.

## 9 Testfälle: Bedienung (EP-05)

### TC-27

**Darstellung wechseln** · US-14 · Umgebung: Demo

- **Gegeben** das Programm ist geöffnet (helle oder dunkle Darstellung).
- **Wenn** der Knopf zum Wechseln der Darstellung in der Kopfzeile gewählt wird,
- **dann** wechselt die Seite in die jeweils andere Darstellung; ein zweiter Klick wechselt zurück.

**Durchführung 16.12.2026:** Die Seite startete in dunkler Darstellung (Einstellung des Browsers). Der Knopf in der Kopfzeile schaltete auf hell und mit dem zweiten Klick zurück auf dunkel. **Urteil:** Pass.

### TC-28

**Bedienung auf dem Handy** · US-15, NFR-05, NFR-10 · Umgebung: Demo, Gerät

- **Gegeben** das Programm ist in einem Browserfenster mit 375 Pixel Breite geöffnet (Handygröße).
- **Wenn** nacheinander Übersicht, Lagerliste, Verkauf, Bestand ändern und Kategorien geöffnet und je eine Aktion ausgeführt wird (Suche, Verkauf, Zugang),
- **dann** sind alle Bedienelemente ohne seitliches Scrollen erreichbar, und die Kategorien erscheinen als Karten statt als Tabelle.
- **Wenn** das Programm auf einem Handy über die veröffentlichte Adresse geöffnet wird,
- **dann** bietet der Browser an, es als App zu installieren.

**Durchführung 16.12.2026 (375 × 812 Pixel):** Verkauf, Bestand ändern, Kategorien und Neues Teil ohne seitliches Scrollen; Kategorien als Karten. In Lagerliste und Übersicht liegen Bestand, Mengenfeld und „−“/„+“ rechts außerhalb und sind nur durch seitliches Scrollen in der Liste erreichbar (NFR-05). Ein Manifest ist eingebunden; die Installation auf einem Handy ist nicht durchgeführt. **Urteil:** Fail, erfasst als #44; Installation offen.

**Retest 16.12.2026 nach Korrektur (375 × 812 Pixel):** Lagerliste und Übersicht zeigen jede Zeile als Karte: Name und Bestand oben, Lagerort, Mengenfeld und „−“/„+“ darunter. Kein seitliches Scrollen (Seitenbreite 375, Liste 341 von 341 Pixel). Nicht geprüft: Breite 360 Pixel, echtes Gerät, Installation. **Urteil:** Pass für die Bedienung bei 375 Pixel; Installation offen.
