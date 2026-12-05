# Datenmodell

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 04.12.2026 (am Schema geprüft)
**Issue:** #13

## 1 Überblick

Das [SQL-Schema](../../supabase/schema.sql) definiert drei Tabellen. Alle drei haben einen generierten Primärschlüssel `id`.

| Tabelle | Fachliche Bedeutung | Beziehungen und Regeln |
|---|---|---|
| `kategorien` | Name und Vorlage eines Sortimentbereichs | Der Name ist eindeutig. Eine Kategorie kann leer sein. Solange Teile auf sie verweisen, verhindert der Fremdschlüssel das Löschen. |
| `teile` | Artikel mit Bezeichnung, optionaler Marke, Einheit und aktuellem Bestand | Jedes Teil gehört über `kategorie_id` genau einer Kategorie. Der ganzzahlige Bestand startet bei 0 und darf etwa nach einem ausdrücklich bestätigten Überverkauf negativ sein. |
| `buchungen` | Gespeicherte Verkäufe und ihre Gegenbuchungen | `teil_id` kann nach dem Löschen eines Teils leer sein. Die kopierten Werte `teil_bezeichnung` und `kategorie_name` erhalten den Verkauf lesbar. Eine Gegenbuchung verweist über `storno_von` auf das Original. |

Ein Verkauf von drei Stück wird mit `menge = -3` gespeichert. Beim Storno markiert die Datenbank den Verkauf als storniert und speichert eine Gegenbuchung mit `menge = 3`. Existiert das Teil noch, erhöht sie seinen Bestand. Ein weiterer Stornoversuch wird abgelehnt. Zugänge und Korrekturen aktualisieren den Bestand und liefern ein Ergebnis an den Client zurück. Die Anwendung speichert für diese beiden Vorgänge keine Verlaufszeile.

Das [Fachklassendiagramm](diagramme/klassendiagramm-fachklassen.svg) zeigt die Kardinalitäten. Die [Storno-Sequenz](sequenzdiagramme.md) beschreibt den Ablauf zu UC-02.

## 2 Diagramm

![Datenmodell als UML-Klassendiagramm](diagramme/datenmodell.svg)

Quelltext: [`diagramme/datenmodell.puml`](diagramme/datenmodell.puml)

**Notation:** Die Aufgabenstellung nennt für das Datenmodell „z. B. ER-Diagramm oder Schema“ und verlangt, sich an den Notationen des Kursbuchs zu orientieren. Das Kursbuch enthält keine ER-Notation. Das Datenmodell ist deshalb wie die übrigen Strukturmodelle als **UML-Klassendiagramm** in der Notation der Folien zum Softwaredesign gezeichnet:

| Im Schema | Im Diagramm |
|---|---|
| Tabelle | Klasse mit Stereotyp `«table»` |
| Spalte | Attribut `name: Typ [Multiplizität] [= Default] [{Eigenschaft}]` mit dem SQL-Datentyp |
| Spalte `not null` | ohne Multiplizitätsangabe, also genau ein Wert |
| Spalte, die leer sein darf | Multiplizität `[0..1]` |
| `default` | Vorgabewert `= Wert` |
| Primärschlüssel, Fremdschlüssel, `unique` | Eigenschaften `{PK}`, `{FK}`, `{unique}`; der von der Datenbank erzeugte Schlüssel ist `{readOnly}` |
| Fremdschlüssel-Beziehung | Assoziation mit Name, Leserichtung und Multiplizitäten; Spalte und Löschregel als Notiz an der Assoziation |
| `check`-Regeln und Schreibrechte | Einschränkung in geschweiften Klammern als Notiz |

**Leserichtung und Rollen:** Die Assoziationsnamen sind Verben mit Leserichtung (Folie 29): Eine Kategorie „ordnet ein ▼“ Teile, eine Buchung „▲ betrifft“ ein Teil. Bei der Selbstassoziation „storniert“ zeigen die Rollen `original` und `gegenbuchung`, wie die beiden Buchungen an der Beziehung teilnehmen.

**Abweichung bei den Namen:** Die Folien empfehlen Klassennamen im Singular (Folie 19) und Attributnamen in camelCase (Folie 22). Im Datenmodell stehen dagegen die Namen aus `schema.sql`: Tabellen im Plural (`teile`) und Spalten in snake_case (`kategorie_id`). So lässt sich jede Klasse und jedes Attribut ohne Übersetzung im Schema wiederfinden, und das ist der Zweck dieses Modells (Folie 14: ein Modell ist für einen Zweck geeignet). Die fachliche Sicht mit Namen im Singular zeigt das [Fachklassendiagramm](klassendiagramm.md#3-fachklassen).

Wie im Fachklassendiagramm sind Spalten mit Bezug zu einer Vorlage durch Trennlinien gruppiert. Die Spalten mit Fremdschlüssel stehen zusätzlich als Attribute im Diagramm, damit es dem Schema Spalte für Spalte entspricht.

## 3 Beziehungen

| Beziehung | Multiplizität | Fremdschlüssel | Regel beim Löschen |
|---|---|---|---|
| `kategorien` – `teile` | eine Kategorie hat 0..* Teile, ein Teil genau eine Kategorie | `teile.kategorie_id` (not null) | `on delete restrict`: Eine Kategorie mit Teilen lässt sich nicht löschen (US-04). |
| `teile` – `buchungen` | ein Teil hat 0..* Buchungen, eine Buchung 0..1 Teil | `buchungen.teil_id` (nullable) | `on delete set null`: Beim Löschen eines Teils bleibt die Buchung erhalten, `teil_id` wird leer (US-03). |
| `buchungen` – `buchungen` | eine Gegenbuchung verweist auf 0..1 Original | `buchungen.storno_von` (nullable) | keine Regel; Buchungen werden nicht gelöscht |

**Höchstens eine Gegenbuchung je Verkauf:** Das Schema selbst erlaubt mehrere Zeilen mit demselben `storno_von`; es gibt keinen `unique`-Index auf dieser Spalte. Die Regel „nur einmal rückgängig“ setzt die Funktion `stornieren` durch: Sie sperrt das Original mit `select … for update` und lehnt es ab, wenn `storniert` schon gesetzt ist. Im Datenmodell ist deshalb die Multiplizität des Schemas (`0..*` Gegenbuchungen je Original) eingetragen, im Fachklassendiagramm die fachliche Regel (`0..1`).

## 4 Wertebereiche und Prüfregeln

| Tabelle | Spalte | Regel im Schema |
|---|---|---|
| `kategorien` | `name` | `not null`, `unique`, nicht leer (`length(trim(name)) > 0`) |
| `kategorien` | `vorlage` | `standard`, `oel`, `filter` oder `reifen` |
| `teile` | `bezeichnung` | `not null`, nicht leer; bleibt das Feld im Formular leer, bildet der Client den Namen (US-01) |
| `teile` | `einheit` | `Stück` oder `Packung`, Standard `Stück` |
| `teile` | `bestand` | ganze Zahl, Standard 0, **ohne** Untergrenze: ein negativer Bestand ist nach „Trotzdem verkaufen“ gewollt (US-11) |
| `teile` | `saison` | leer oder `Sommer`, `Winter`, `Ganzjahr`, `Wild` |
| `teile` | `zoll` | Freitext (zum Beispiel `16`, `R16C`, `ZR17`); ältere Datenbanken stellt das Schema von Zahl auf Text um |
| `buchungen` | `art` | `zugang`, `verkauf`, `korrektur` oder `storno` |
| `buchungen` | `menge` | Änderung des Bestands mit Vorzeichen: Verkauf negativ, Gegenbuchung positiv |

**Indizes:** `teile(kategorie_id)` für das Filtern nach Kategorie, `buchungen(erstellt_am desc)` und `buchungen(art, erstellt_am desc)` für die Verkaufsauswertung nach Zeitraum, `buchungen(teil_id)` für den Fremdschlüssel.

**Trigger:** `teile_geaendert_am` setzt `geaendert_am` bei jeder Änderung eines Teils auf die aktuelle Zeit.

## 5 Zugriffsrechte

Der Bestand wird nur über die Datenbankfunktionen `buchen`, `korrigieren` und `stornieren` geändert (ADR-003). Die Rechte setzen das in der Datenbank durch:

| Tabelle | Lesen | Anlegen | Ändern | Löschen |
|---|---|---|---|---|
| `kategorien` | ja | ja | ja | ja |
| `teile` | ja | ja, ohne `bestand` | ja, ohne `bestand` | ja |
| `buchungen` | ja | nein, nur über die Funktionen | nein | nein |

Die Rechte gelten für die Rollen `anon` und `authenticated`, weil das Programm ohne Anmeldung genutzt wird (ADR-006). Die Funktionen laufen mit `security definer` und dürfen deshalb `bestand` und `buchungen` schreiben.

## 6 Abweichungen zwischen Schema und Code

| Punkt | Schema | Code bzw. Dokumentation |
|---|---|---|
| Erstellungszeit einer Kategorie | Spalte `kategorien.erstellt_am` | fehlt im Typ `Kategorie` (`types.ts`), wird im Client nicht genutzt |
| Marke | im Schema im Abschnitt „Vorlage reifen“ kommentiert | im Formular und in US-01 ein allgemeines Feld für alle Teile; im Datenmodell deshalb bei den allgemeinen Spalten |
| Buchungsarten | `art` erlaubt vier Werte | gespeichert werden nur `verkauf` und `storno`; `zugang` und `korrektur` kommen nur als Rückgabewert der Funktionen vor (siehe Abschnitt 1) |
| Name der Zugriffsregeln | Regeln heißen `angemeldet` bzw. `angemeldet lesen` | seit dem Verzicht auf die Anmeldung (ADR-006) irreführend; Rest der früheren Anmeldung |
| Spalte `person` | `person_name()` liest den Namen aus der Anmeldung | ohne Anmeldung immer „Werkstatt“ |

Die beiden letzten Punkte sind weitere Reste der früheren Anmeldung. Sie ergänzen die technische Schuld in `docs/architecture/architekturstil.md` (Abschnitt 5) und sind für v0.9 vorgemerkt.
