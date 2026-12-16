# Traceability-Matrix

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 16.12.2026
**Issue:** #24

Die Matrix verknüpft jede Anforderung mit ihrer Herkunft und mit allen Ergebnissen, die aus ihr entstanden sind: Architektur, Entwurf, Code und Testfall. Sie folgt den Arten der Nachverfolgbarkeit nach Davis (Kursbuch, Abschnitt 2.9.1; Folien Requirements, 88 und 89):

| Art | Richtung | Abschnitt |
|---|---|---|
| Pre-Traceability | Ziel bzw. Quelle → Anforderung | 2 |
| Post-Traceability, vorwärts | Anforderung → Architektur → Entwurf → Code → Test | 3 und 4 |
| Post-Traceability, rückwärts | Modul im Code → Anforderung | 5 |
| Zwischen Anforderungen | Verfeinerung und Bezug (User Story ↔ Use Case ↔ NFR) | 6 |

## 1 Kennungen

| Präfix | Artefakt | Dokument |
|---|---|---|
| Z | Ziel der Vision | [`requirements/vision.md`](requirements/vision.md) |
| SH, R, RB | Stakeholder, Nutzerrolle, Randbedingung | [`requirements/stakeholder.md`](requirements/stakeholder.md), [`requirements/nichtfunktionale-anforderungen.md`](requirements/nichtfunktionale-anforderungen.md) |
| US | User Story | [`requirements/user-stories.md`](requirements/user-stories.md) |
| UC | Use Case | [`requirements/use-cases.md`](requirements/use-cases.md) |
| NFR | Nichtfunktionale Anforderung | [`requirements/nichtfunktionale-anforderungen.md`](requirements/nichtfunktionale-anforderungen.md) |
| Q | Qualitätsszenario | [`architecture/qualitaetsszenarien.md`](architecture/qualitaetsszenarien.md) |
| ADR | Architekturentscheidung | [`architecture/adr/`](architecture/adr/README.md) |
| UT | Unit- oder Komponententest (automatisiert) | [`../tests/unit/`](../tests/unit) |
| IT | Integrationstest (automatisiert) | [`../tests/integration/`](../tests/integration) |
| TC | Akzeptanztest (manuell) | [`testing/akzeptanztests.md`](testing/akzeptanztests.md) |

**Komponenten** nach [`architecture/komponenten.md`](architecture/komponenten.md): *Seiten* (`main.ts`, `views/*`, `ui/layout.ts`, `ui/modal.ts`, `ui/toast.ts`, `ui/theme.ts`), *Buchungsablauf* (`ui/buchung.ts`), *Datenstand* (`store.ts`), *Datenzugriff* (`backend.ts`, `supabase.ts`, `config.ts`), *PostgreSQL* (`supabase/schema.sql`).

**Entwurf:** Klassendiagramm der [Anwendungsstruktur](design/klassendiagramm.md#2-anwendungsstruktur) und der [Fachklassen](design/klassendiagramm.md#3-fachklassen), Sequenzdiagramme zu [UC-01](design/sequenzdiagramme.md#2-uc-01-verkauf-erfassen), [UC-02](design/sequenzdiagramme.md#4-uc-02-verkauf-rückgängig-machen) und zur [Live-Aktualisierung](design/sequenzdiagramme.md#3-live-aktualisierung), [Datenmodell](design/datenmodell.md).

**Testurteile** stammen aus der Durchführung am 16.12.2026 ([Akzeptanztests](testing/akzeptanztests.md#3-übersicht)) und dem Lauf von `npm test` (UT-01 bis UT-21, 81 Tests, alle bestanden; IT-01 bis IT-05, 16 Tests, alle bestanden; siehe [Testbericht](testing/testbericht.md)). **Status** einer Anforderung: *erfüllt*, wenn alle zugeordneten Tests bestanden haben; *teilweise*, wenn ein zugeordneter Test fehlschlug oder ein Teil der Prüfung offen ist; *offen*, wenn noch kein Test durchgeführt wurde.

## 2 Pre-Traceability: Ziele und Quellen

| Ziel bzw. Quelle | Anforderungen |
|---|---|
| Z-01 Teile zentral erfasst und auffindbar | US-01, US-02, US-03, US-04, US-07, US-08 |
| Z-02 Bestand jederzeit einsehbar | US-05, US-06, US-09, NFR-01, NFR-06, NFR-07 |
| Z-03 Lieferungen und Verkäufe schnell eintragen, Fehler rückgängig machen | US-05, US-10, US-11, US-12, NFR-03, NFR-04 |
| Z-04 Verkäufe eines Zeitraums nachvollziehen | US-13 |
| Z-05 Webanwendung im Browser ohne Installation | US-15, NFR-05, NFR-10 |
| SH-02 Inhaber (Rolle R-01), Wunsch nach Komfort | US-14 |
| SH-01 Auftraggeber, öffentlicher Betrieb ohne Anmeldung (ADR-006) | NFR-08 |
| SH-03, SH-04 Projektaufgabe (RB-03, RB-04) | NFR-09 |

Jede User Story und jede NFR hat damit mindestens eine Quelle. Umgekehrt hat jedes Ziel mindestens eine Anforderung. Die Herkunft der NFR (Auftraggeber, Programm, Annahme) steht zusätzlich in deren Übersichtstabelle.

## 3 Post-Traceability: User Stories

| Anforderung | Prio. | Use Case | Architektur | Entwurf | Code | Tests | Status |
|---|---|---|---|---|---|---|---|
| **US-01** Neues Teil anlegen | Must | UC-05 | Seiten, Datenzugriff; ADR-005 | Fachklassen `Teil`, `Kategorie`, `Vorlage`; Datenmodell `teile` | [`views/teilForm.ts`](../src/views/teilForm.ts) (`teilFormView`, Warnung bei doppeltem Teil), [`backend.ts`](../src/backend.ts) (`teilAnlegen`), [`schema.sql`](../supabase/schema.sql) (Tabelle `teile`) | UT-07; TC-05, TC-06, TC-07, TC-08 | erfüllt |
| **US-02** Teil ändern | Should | – | Seiten, Datenzugriff | Anwendungsstruktur; Datenmodell `teile` | `views/teilForm.ts`, `backend.ts` (`teilAendern`) | UT-14; TC-09 | erfüllt |
| **US-03** Teil löschen | Could | – | Seiten, Datenzugriff | Datenmodell, Löschregel `buchungen.teil_id` (`on delete set null`) | `views/teilForm.ts`, `backend.ts` (`teilLoeschen`), `schema.sql` (Fremdschlüssel) | UT-14; TC-10, TC-04 | erfüllt (TC-04 Datenbankteil offen) |
| **US-04** Kategorien verwalten | Must | – | Seiten, Datenzugriff | Fachklassen `Kategorie`, `Vorlage`; Datenmodell `kategorien` (Name eindeutig) | [`views/kategorien.ts`](../src/views/kategorien.ts), `backend.ts` (`kategorieAnlegen`, `kategorieUmbenennen`, `kategorieLoeschen`), `schema.sql` | UT-06, UT-14; TC-11, TC-12, TC-13, TC-14 | erfüllt |
| **US-05** Lieferung eintragen | Must | UC-03 | Buchungsablauf, Datenzugriff; ADR-003 | Ablauf wie [UC-01](design/sequenzdiagramme.md#2-uc-01-verkauf-erfassen) mit Art `zugang` | [`ui/buchung.ts`](../src/ui/buchung.ts) (`zugang`, `verbindeBuchen`), [`views/zugang.ts`](../src/views/zugang.ts), `backend.ts` (`buchen`), `schema.sql` (`buchen`) | UT-11, UT-19; IT-01, IT-02; TC-15, TC-16, TC-02 | erfüllt (TC-02 nach Korrektur von #42 bestanden) |
| **US-06** Bestand korrigieren | Should | UC-04 | Datenzugriff; ADR-003 | Datenmodell `buchungen` (Art `korrektur`) | `views/zugang.ts`, `backend.ts` (`korrigieren`), `schema.sql` (`korrigieren`) | UT-12, UT-21; IT-02, IT-04; TC-17, TC-18, TC-01 | erfüllt im Demo-Modus (TC-01 nach Korrektur von #41 bestanden), Datenbankteil offen |
| **US-07** Teile suchen | Must | – | Datenstand; ADR-005 | Anwendungsstruktur (`util`) | [`util.ts`](../src/util.ts) (`passtZuSuche`, `reifenGroesse`), [`views/uebersicht.ts`](../src/views/uebersicht.ts), [`views/lagerliste.ts`](../src/views/lagerliste.ts), [`views/verkauf.ts`](../src/views/verkauf.ts) | UT-03, UT-05; TC-19 | erfüllt |
| **US-08** Lagerliste filtern | Should | – | Datenstand; ADR-005 | Anwendungsstruktur (`util`) | `views/lagerliste.ts` (Kategorie, „Nur leere Teile“), `util.ts` (`zollPasst`, `passtZuSuche`) | UT-03, UT-04; IT-05; TC-20 | erfüllt (TC-20 nach Korrektur von #43 bestanden) |
| **US-09** Leere Teile erkennen | Should | – | Seiten, Datenstand | Fachklasse `Teil` (Bestand) | `util.ts` (`status`, `statusText`), `views/uebersicht.ts` | UT-01; TC-21 | erfüllt |
| **US-10** Verkauf erfassen | Must | UC-01 | Buchungsablauf, Datenzugriff; ADR-003, ADR-004 | [Sequenz UC-01](design/sequenzdiagramme.md#2-uc-01-verkauf-erfassen); Datenmodell `buchungen` | `ui/buchung.ts` (`verkaufen`, `verbindeBuchen`), `views/verkauf.ts`, `backend.ts` (`buchen`), `schema.sql` (`buchen`) | UT-10, UT-11, UT-18; IT-01, IT-03; TC-22, TC-23, TC-02 | erfüllt (TC-02 nach Korrektur von #42 bestanden) |
| **US-11** Verkauf über den Bestand hinaus | Should | UC-01 (Alternative) | Buchungsablauf | Sequenz UC-01, Rückfrage | `ui/buchung.ts` (`verkaufen`), [`ui/modal.ts`](../src/ui/modal.ts) (`frage`), `util.ts` (`status`) | UT-01, UT-18; IT-01; TC-24 | erfüllt |
| **US-12** Verkauf rückgängig machen | Should | UC-02 | Buchungsablauf, Datenzugriff; ADR-003 | [Sequenz UC-02](design/sequenzdiagramme.md#4-uc-02-verkauf-rückgängig-machen); Datenmodell `storniert`, `storno_von` | `ui/buchung.ts` (`stornierenMitMeldung`), `views/verkauf.ts`, `backend.ts` (`stornieren`), `schema.sql` (`stornieren`) | UT-13, UT-20; IT-03; TC-03, TC-04, TC-25 | erfüllt (TC-03, TC-04 Datenbankteil offen) |
| **US-13** Verkäufe auswerten | Must | UC-06 | Datenzugriff | Datenmodell `buchungen` | `views/verkauf.ts`, `backend.ts` (`buchungen` mit Filter), `util.ts` (`datum`, `zeit`) | UT-10, UT-15; IT-03; TC-26 | erfüllt |
| **US-14** Darstellung wählen | Could | – | Seiten | – | [`ui/theme.ts`](../src/ui/theme.ts) (`umschalten`, `themeKnopfHtml`) | TC-27 | erfüllt |
| **US-15** Auf dem Handy nutzen | Should | – | Verteilung (Webbrowser auf dem Gerät) | – | [`styles.css`](../src/styles.css) (Media Queries), [`manifest.webmanifest`](../public/manifest.webmanifest), [`index.html`](../index.html) (`viewport`) | TC-28 | teilweise: TC-28 nach Korrektur von #44 bestanden (375 Pixel), Installation offen |

## 4 Post-Traceability: Nichtfunktionale Anforderungen

Die NFR sind über die Qualitätsszenarien mit der Architektur verbunden. Die Wirkung der ADR (+ oder −) steht in [`architecture/entscheidungen-und-nfr.md`](architecture/entscheidungen-und-nfr.md).

| Anforderung | Prio. | Szenario | Architektur | Entwurf | Code | Tests | Status |
|---|---|---|---|---|---|---|---|
| **NFR-01** Buchungen schnell sichtbar | Should | Q-01 | ADR-001, ADR-003, ADR-004, ADR-005 | [Sequenz Live-Aktualisierung](design/sequenzdiagramme.md#3-live-aktualisierung); Observer | [`store.ts`](../src/store.ts) (`uebernehmeBuchung`, `starteLive`), `backend.ts` (`aufAenderungen`) | UT-16, UT-17; TC-15, TC-22 (Anzeige sofort) | teilweise: Messung nach Q-01 (20 Buchungen, ≤ 2 s) offen |
| **NFR-02** Suche liefert Treffer sofort | Should | Q-02 | ADR-005 | Anwendungsstruktur (`util`, `Store`) | `util.ts` (`passtZuSuche`), `store.ts` | UT-05; TC-19 | teilweise: Messung mit 1.000 Teilen offen |
| **NFR-03** Erlernbarkeit ohne Einweisung | Should | Q-06 | ADR-006 | – | [`ui/layout.ts`](../src/ui/layout.ts), alle Seiten | – | offen: Nutzertest mit dem Inhaber |
| **NFR-04** Schutz vor Fehlbedienung | Should | Q-07 | ADR-003 | Sequenz UC-01 und UC-02 (Rückfrage); Datenmodell, Prüfregeln | `ui/buchung.ts`, `ui/modal.ts`, `views/zugang.ts`, `util.ts` (`fehlerText`), `schema.sql` (Menge > 0 in `buchen`) | UT-09, UT-18, UT-20; IT-01; TC-02, TC-18, TC-24, TC-25 | erfüllt (TC-02 nach Korrektur von #42 bestanden) |
| **NFR-05** Nutzung auf dem Handy | Should | Q-08 | – (Gestaltung der Oberfläche) | – | `styles.css` | TC-28 | teilweise: bei 375 Pixel geprüft (#44 behoben), 360 Pixel nicht geprüft |
| **NFR-06** Keine verlorenen Buchungen | Must | Q-03 | ADR-001, ADR-002, ADR-003 | Datenmodell; Sequenz UC-01 | `schema.sql` (`buchen` mit relativer Änderung `bestand + delta`, `korrigieren` und `stornieren` mit Zeilensperre `for update`), `views/zugang.ts` | UT-11, UT-12, UT-13, UT-21; IT-02, IT-04; TC-01 | teilweise: #41 behoben und im Demo-Modus geprüft, SQL und Test gegen Datenbank offen |
| **NFR-07** Erreichbarkeit im Betrieb | Could | Q-04 | ADR-002 (−) | Verteilungsdiagramm | – (Betrieb bei Supabase und Vercel, RB-02) | – | offen: Überwachung über einen Monat |
| **NFR-08** Zugriffs- und Datenschutz | Must | Q-05 | ADR-006 (−) | Datenmodell, Zugriffsrechte | [`vercel.json`](../vercel.json) (`X-Robots-Tag`), `index.html` (`robots`), `util.ts` (`esc`), `schema.sql` (Zugriffsregeln) | UT-08 | teilweise: Prüfung der ausgelieferten Kopfzeilen offen |
| **NFR-09** Modularer, geprüfter Quellcode | Must | Q-09 | ADR-001 (+), ADR-003 (−) | Entwurfsprinzipien; Anwendungsstruktur | gesamter Code unter `src/`; [`biome.json`](../biome.json); [Coding-Standard](implementation/coding-standard.md) | UT-01 bis UT-20; `npm run lint`, `npx tsc --noEmit` | erfüllt |
| **NFR-10** Aktuelle Browser, installierbar | Should | Q-10 | ADR-001 | Verteilungsdiagramm | `manifest.webmanifest`, `index.html` | TC-28 (Installation) | offen: Test in vier Browsern und Installation |

## 5 Rückwärts: Module und ihre Anforderungen

Jedes Modul unter `src/` und die Datenbankdatei lassen sich auf mindestens eine Anforderung zurückführen. Module ohne Anforderung sind benannt und begründet.

| Modul | Komponente | Anforderungen |
|---|---|---|
| `main.ts`, `ui/layout.ts` | Seiten | NFR-03 (Navigation), alle US über den Seitenwechsel |
| `views/uebersicht.ts` | Seiten | US-07, US-09 |
| `views/lagerliste.ts` | Seiten | US-02 (Öffnen per Klick), US-05, US-07, US-08, US-10 |
| `views/teilForm.ts` | Seiten | US-01, US-02, US-03 |
| `views/kategorien.ts` | Seiten | US-04 |
| `views/zugang.ts` | Seiten | US-05, US-06, NFR-04 |
| `views/verkauf.ts` | Seiten | US-07, US-10, US-12, US-13 |
| `ui/buchung.ts` | Buchungsablauf | US-05, US-10, US-11, US-12, NFR-04 |
| `ui/modal.ts`, `ui/toast.ts` | Seiten | NFR-04 (Rückfrage), US-05 und US-10 (Rückmeldung) |
| `ui/theme.ts` | Seiten | US-14 |
| `ui/dom.ts` | Seiten | NFR-09 (Hilfsfunktion `element()`, Coding-Standard) |
| `store.ts` | Datenstand | NFR-01, NFR-02, US-07, US-08 |
| `backend.ts` | Datenzugriff | alle US mit Datenänderung, NFR-06; Demo-Backend für NFR-09 (Tests) |
| `util.ts` | quer | US-01, US-04, US-07, US-08, US-09, US-13, NFR-04, NFR-08 |
| `types.ts` | quer | Fachklassen des Entwurfs (US-01, US-04, US-10) |
| `supabase.ts`, `config.ts` | Datenzugriff | ADR-002 (Verbindung zu Supabase); Reste der früheren Anmeldung ohne Anforderung (ADR-006) |
| `styles.css` | Seiten | US-15, NFR-05, US-14 |
| `supabase/schema.sql` | PostgreSQL | US-01 bis US-06, US-10, US-12, US-13, NFR-04, NFR-06, NFR-08 |
| `backup.ts` | – | keine: Sicherung ist nach RB-05 nicht gewünscht; die Datei ist nicht eingebunden (technische Schuld, [`architekturstil.md`](architecture/architekturstil.md), Abschnitt 5) |

## 6 Zwischen Anforderungen

| User Story | Verfeinert durch | Bezug zu NFR |
|---|---|---|
| US-01 | UC-05 | – |
| US-05 | UC-03 | NFR-01, NFR-04, NFR-06 |
| US-06 | UC-04 | NFR-01, NFR-06 |
| US-07, US-08 | – | NFR-02 |
| US-10, US-11 | UC-01 | NFR-01, NFR-03, NFR-04, NFR-06 |
| US-12 | UC-02 | NFR-04, NFR-06 |
| US-13 | UC-06 | – |
| US-15 | – | NFR-05, NFR-10 |

**Abhängigkeiten:** US-01 setzt US-04 voraus (jedes Teil braucht eine Kategorie). US-05, US-06 und US-10 setzen US-01 voraus. US-12 setzt US-10 voraus. US-11 und US-09 hängen über den negativen Bestand zusammen. NFR-07 und NFR-08 betreffen alle Use Cases.

## 7 Abdeckung und Lücken

- **Vollständigkeit:** Alle 15 User Stories und alle 10 NFR haben eine Quelle (Abschnitt 2). Alle 15 User Stories haben Code und mindestens einen durchgeführten Akzeptanztest. 13 von 15 haben zusätzlich einen automatisierten Test (ohne: US-14, US-15).
- **Erfüllt:** 14 User Stories und 2 NFR (NFR-04, NFR-09); US-06 gilt im Demo-Modus, der Datenbankteil ist offen.
- **Teilweise:** 1 User Story (US-15) und 5 NFR. Gründe: Prüfungen gegen eine Testdatenbank und Messungen nach den Qualitätsszenarien.
- **Offen:** NFR-03 (Nutzertest), NFR-07 (Überwachung des Betriebs), NFR-10 (vier Browser, Installation). Für diese Prüfungen fehlen Testdatenbank, Zeit im Betrieb oder der Auftraggeber.
- **Code ohne Anforderung:** `backup.ts` und die Reste der Anmeldung in `supabase.ts` und `config.ts` (Abschnitt 5).

Der Testbericht (`testing/testbericht.md`, #21) bewertet die offenen Punkte und die bekannten Fehler.
