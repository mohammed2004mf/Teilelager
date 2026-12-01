# Datenmodell

Das [SQL-Schema](../../supabase/schema.sql) definiert drei Tabellen. Alle drei haben einen generierten Primärschlüssel `id`.

| Tabelle | Fachliche Bedeutung | Beziehungen und Regeln |
|---|---|---|
| `kategorien` | Name und Vorlage eines Sortimentbereichs | Der Name ist eindeutig. Eine Kategorie kann leer sein. Solange Teile auf sie verweisen, verhindert der Fremdschlüssel das Löschen. |
| `teile` | Artikel mit Bezeichnung, optionaler Marke, Einheit und aktuellem Bestand | Jedes Teil gehört über `kategorie_id` genau einer Kategorie. Der ganzzahlige Bestand startet bei 0 und darf etwa nach einem ausdrücklich bestätigten Überverkauf negativ sein. |
| `buchungen` | Gespeicherte Verkäufe und ihre Gegenbuchungen | `teil_id` kann nach dem Löschen eines Teils leer sein. Die kopierten Werte `teil_bezeichnung` und `kategorie_name` erhalten den Verkauf lesbar. Eine Gegenbuchung verweist über `storno_von` auf das Original. |

Ein Verkauf von drei Stück wird mit `menge = -3` gespeichert. Beim Storno markiert die Datenbank den Verkauf als storniert und speichert eine Gegenbuchung mit `menge = 3`. Existiert das Teil noch, erhöht sie seinen Bestand. Ein weiterer Stornoversuch wird abgelehnt. Zugänge und Korrekturen aktualisieren den Bestand und liefern ein Ergebnis an den Client zurück. Die Anwendung speichert für diese beiden Vorgänge keine Verlaufszeile.

Das [Fachklassendiagramm](diagramme/klassendiagramm-fachklassen.svg) zeigt die Kardinalitäten. Die [Storno-Sequenz](sequenzdiagramme.md) beschreibt den Ablauf zu UC-02.
