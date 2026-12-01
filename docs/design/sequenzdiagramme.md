# Sequenzdiagramme

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 30.11.2026 (Entwurf, am Quellcode geprüft)
**Issues:** #11, #12

Die Sequenzdiagramme zeigen das Verhalten zweier zentraler Use Cases auf der Ebene des Entwurfs. Sie zeigen, welche Objekte bzw. Module aus dem Klassendiagramm (`klassendiagramm.md`) in welcher Reihenfolge Nachrichten austauschen. Die Abläufe entsprechen `docs/requirements/use-cases.md` und sind am Quellcode geprüft:
- `views/verkauf.ts`
- `ui/buchung.ts`
- `store.ts`
- `backend.ts`
- `main.ts`
- die Datenbankfunktionen in `supabase/schema.sql`

Ausgewählt sind UC-01 und UC-02, weil beide den Bestand ändern und damit die kritischen Qualitätsszenarien berühren: gleichzeitige Buchungen (Q-03) und Nachvollziehbarkeit (Verkauf wird nicht gelöscht, sondern gegengebucht).

## 1 Notation

Die Notation folgt dem Kursbuch (Kapitel 3, Sequenzdiagramme; Kapitel 5, Einsatz im Entwurf):

| Element | Darstellung |
|---|---|
| Name der Interaktion | Rahmen mit `sd Name` oben links |
| Objekte | Kasten `:Objekt` mit gestrichelter Lebenslinie; der Akteur `:Inhaber` als Strichfigur |
| synchrone Nachricht (Aufruf, Absender wartet) | durchgezogener Pfeil mit gefüllter Spitze |
| Antwort | gestrichelter Pfeil |
| asynchrone Nachricht (Absender wartet nicht) | durchgezogener Pfeil mit offener Spitze |
| Alternativen | Fragment `alt` mit Bedingungen in eckigen Klammern |
| Abbruch | Fragment `break` mit Bedingung |
| Aktivität | schmaler Balken auf der Lebenslinie, solange ein Objekt arbeitet |

**Abweichungen:**
- **`break` außerhalb einer Schleife.** Das Kursbuch zeigt `break` innerhalb einer Schleife. In UC-01 steht es in einem `alt`-Fragment: Bricht der Inhaber die Warnung ab, endet `verkaufen` dort. Das entspricht der UML, die `break` für jedes umschließende Fragment erlaubt.
- **Trennlinie bei der Live-Aktualisierung.** Der asynchrone Teil von UC-01 ist durch eine Trennlinie abgesetzt, weil er zeitlich unabhängig vom Hauptablauf läuft. Das ist eine Darstellungshilfe von PlantUML und kein eigenes UML-Element.
- **Nur der echte Betrieb.** Die Diagramme zeigen `:SupabaseBackend`. Im Demo-Modus übernimmt `:DemoBackend` dieselben Aufrufe ohne Server. Der Ablauf bis zur Schnittstelle `Backend` ist identisch.

## 2 UC-01 Verkauf erfassen

![Sequenzdiagramm UC-01](diagramme/sequenz-uc01-verkauf-erfassen.svg)

Quelltext: [`diagramme/sequenz-uc01-verkauf-erfassen.puml`](diagramme/sequenz-uc01-verkauf-erfassen.puml)

**Ablauf**
1. Der Inhaber wählt in `:VerkaufView` ein Teil und gibt die Menge ein. Die Seite holt das Teil aus dem Datenstand (`store.teil`).
2. Beim Absenden prüft die Seite, dass die Menge größer als 0 ist. Andernfalls meldet `:toast` „Bitte eine Menge größer als 0 eingeben.“ (UC-01, 3a).
3. `:VerkaufView` ruft `verkaufen(t, menge)` im gemeinsamen Buchungsablauf `:buchung` auf.
4. Ist die Menge größer als der Bestand, fragt `:buchung` über `:modal` nach („Nicht genug auf Lager“, Knopf „Trotzdem verkaufen“), UC-01, 5a. Bricht der Inhaber ab, gibt `verkaufen` `null` zurück und es wird nichts gebucht (5a2).
5. `:buchung` ruft `buchen(t.id, "verkauf", menge)` am Backend auf. `:SupabaseBackend` ruft die Datenbankfunktion `buchen` über HTTPS auf.
6. Die Datenbank verringert den Bestand mit `update … set bestand = bestand − menge`. Dabei sperrt sie die Zeile des Teils, sodass gleichzeitige Buchungen nacheinander ablaufen (Q-03, ADR-003). Anschließend speichert sie den Verkauf.
7. **Erfolg:**
   - `:buchung` übernimmt den neuen Bestand sofort in `:Store` (`uebernehmeBuchung`), ohne auf die Live-Meldung zu warten.
   - `:Store` benachrichtigt `:main`, das die Seite mit `update()` neu zeichnet.
   - Die Seite setzt das Formular zurück und lädt die Verkaufsübersicht neu.
8. **Fehler:** `:buchung` zeigt die Fehlermeldung über `:toast`, es wird nichts gebucht (6a).
9. **Live-Aktualisierung (asynchron):**
   - Die Datenbank meldet die Änderung über den Live-Kanal an alle verbundenen Geräte.
   - `:Store` fasst Meldungen innerhalb von 150 ms zusammen, lädt die Teile neu und benachrichtigt `:main`.
   - So sieht auch ein zweites Gerät den neuen Bestand (ADR-004).

**Abgleich mit UC-01**

| Schritt im Use Case | Im Diagramm |
|---|---|
| 1–4 Teil suchen, Menge eingeben, „Verkauf eintragen“ | Nachrichten des Inhabers an `:VerkaufView`. Der Knopf heißt im Programm „Als verkauft eintragen“. |
| 5 Menge und Bestand prüfen | `alt menge <= 0` in `:VerkaufView`, `alt menge > t.bestand` in `:buchung` |
| 6 Verkauf speichern, Bestand verringern | `buchen` mit Zeilensperre in der Datenbank |
| 7 Verkauf erscheint in der Übersicht | `buchungen(…)` nach dem Zurücksetzen des Formulars |
| 3a, 5a1, 5a2, 6a | `alt`, `break` und Fehlerzweig |

**Doppelte Prüfung der Menge:** Die Datenbankfunktion `buchen` prüft die Menge ein zweites Mal und lehnt Werte ≤ 0 ab. Die Regel gilt damit auch dann, wenn der Client sie umgeht. Im Diagramm ist diese zweite Prüfung nicht eingezeichnet, weil sie im normalen Ablauf nie greift.

## 3 UC-02 Verkauf rückgängig machen

![Sequenzdiagramm UC-02](diagramme/sequenz-uc02-verkauf-rueckgaengig.svg)

Quelltext: [`diagramme/sequenz-uc02-verkauf-rueckgaengig.puml`](diagramme/sequenz-uc02-verkauf-rueckgaengig.puml)

**Ablauf**
1. Der Inhaber wählt einen Zeitraum. `:VerkaufView` lädt die aktiven, also noch nicht rückgängig gemachten Verkäufe dieses Zeitraums über das Backend und zeigt die Liste „Einzelne Verkäufe“.
2. Der Inhaber wählt „Rückgängig“ bei einem Verkauf `v`. Die Seite ruft `stornierenMitMeldung(v)` in `:buchung` auf.
3. `:buchung` fragt über `:modal` nach („Buchung rückgängig machen?“). Bricht der Inhaber ab, ändert sich nichts (UC-02, 5a).
4. Nach der Bestätigung ruft `:buchung` `stornieren(v.id)` am Backend auf. Das Backend ruft die Datenbankfunktion `stornieren`.
5. Die Datenbank sperrt die Buchung `v` mit `select … for update`. So kann sie nicht gleichzeitig zweimal rückgängig gemacht werden.
6. **Fehler:** Ist `v` schon rückgängig gemacht oder selbst eine Storno-Buchung, bricht die Funktion mit einer Meldung ab. `:buchung` zeigt sie über `:toast` (6a). Dasselbe gilt bei einem Verbindungsfehler (6b).
7. **Erfolg:**
   - Ist das Teil noch vorhanden, erhöht die Datenbank seinen Bestand. Nach dem Löschen bleibt die Gegenbuchung ohne Teilbezug und ohne Bestandsänderung (UC-02, 6c). Die Menge eines Verkaufs ist negativ gespeichert, deshalb steigt der Bestand bei `bestand − v.menge`.
   - Sie kennzeichnet `v` als storniert und legt eine Gegenbuchung mit `storno_von = v.id` an. Der ursprüngliche Verkauf wird nicht gelöscht (Nachbedingung von UC-02).
   - `:buchung` übernimmt den neuen Bestand in `:Store` und meldet „Rückgängig gemacht.“
8. Die Seite lädt die Verkäufe neu. Der rückgängig gemachte Verkauf erscheint nicht mehr, weil nur aktive Verkäufe geladen werden. Das geschieht auch nach einem Abbruch oder Fehler und ändert dann nichts an der Liste.

Die Live-Aktualisierung läuft wie in UC-01 und ist hier nicht noch einmal eingezeichnet.

**Abgleich mit UC-02**

| Schritt im Use Case | Im Diagramm |
|---|---|
| 1–3 Zeitraum wählen, Verkauf suchen, „Rückgängig“ | Nachrichten des Inhabers an `:VerkaufView` |
| 4–5 Nachfrage und Bestätigung | `frage(…)` über `:modal` |
| 6 Gegenbuchung anlegen, Bestand erhöhen | Datenbankfunktion `stornieren` mit Sperre |
| 7 „Rückgängig gemacht.“ | `toast("Rückgängig gemacht.")` |
| 5a, 6a, 6b | äußeres und inneres `alt`-Fragment |

## 4 Erkenntnisse für den Entwurf

- **Gemeinsamer Ablauf:** Beide Use Cases laufen über `:buchung`. Prüfung, Rückfrage, Fehlermeldung und Übernahme in den Datenstand stehen damit an einer Stelle (DRY). Der Zugang (UC-03) und die Knöpfe „−“ und „+“ in der Lagerliste nutzen denselben Ablauf.
- **Konsistenz in der Datenbank:** Bei Verkauf und Storno liefert die Datenbank den verbindlichen Bestand. Für die separate Funktion „Wegnehmen“ berechnet der Client den Zielwert selbst (TC-01). Die Regeln (Menge > 0, Zeilensperre, höchstens einmal rückgängig) liegen in den Datenbankfunktionen und gelten damit für jedes Gerät.
- **Direkter Zugriff der Seite:** `:VerkaufView` lädt die Verkäufe direkt über das Backend und nicht über `:Store`. Das ist die gelockerte Schichtung aus dem Klassendiagramm und wird in `entwurfsprinzipien.md` bewertet.
