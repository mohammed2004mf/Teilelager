# Sequenzdiagramme

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 04.12.2026 (am Quellcode und an den Vorlesungsfolien geprüft)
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
| Objekte | Kasten `:Objekt` mit gestrichelter Lebenslinie; auch der Inhaber erscheint wie auf Folie 44 (`:Customer`) als Kasten `:Inhaber` |
| synchrone Nachricht (Aufruf, Absender wartet) | durchgezogener Pfeil mit gefüllter Spitze |
| Antwort | gestrichelter Pfeil |
| asynchrone Nachricht (Absender wartet nicht) | durchgezogener Pfeil mit offener Spitze |
| Alternativen | Fragment `alt` mit Bedingungen in eckigen Klammern |
| Optionaler Teil | Fragment `opt` mit Bedingung (läuft nur, wenn die Bedingung gilt) |
| Verweis auf eine andere Interaktion | Fragment `ref` mit dem Namen des Sequenzdiagramms |
| Aktivität | schmaler Balken auf der Lebenslinie, solange ein Objekt arbeitet |

**Abweichungen:**
- **`opt` und `ref`.** Die Folien zeigen `alt`, `loop` und `break`. Zusätzlich werden zwei UML-Fragmente verwendet: `opt` für einen Teil, der nur unter einer Bedingung läuft (eine `alt` mit nur einem Zweig), und `ref` für den Verweis auf das eigene Sequenzdiagramm „Live-Aktualisierung“ (Abschnitt 3). So steht die Live-Aktualisierung nur im Zweig des erfolgreichen Verkaufs und nicht nach einer Eingabe von 0 oder einem Abbruch.
- **Benachrichtigung über Hörer.** `melde()` ist eine Operation von `:Store`. Sie ruft die registrierten Hörer auf; der Hörer von `:main` ruft `aktualisiere()` auf. Das ist als Selbstaufruf `melde(…)` von `:Store`, Nachricht „registrierten Hörer aufrufen“ an `:main` und Selbstaufruf `aktualisiere()` gezeichnet. Steht der Cursor gerade in einem Mengenfeld, verschiebt `aktualisiere()` das `update()` bis zum Verlassen des Feldes (`ausstehend` in `main.ts`); deshalb steht `update()` in einem `opt`.
- **Nur der echte Betrieb.** Die Diagramme zeigen `:SupabaseBackend`. Im Demo-Modus übernimmt `:DemoBackend` dieselben Aufrufe ohne Server. Der Ablauf bis zur Schnittstelle `Backend` ist identisch.

## 2 UC-01 Verkauf erfassen

![Sequenzdiagramm UC-01](diagramme/sequenz-uc01-verkauf-erfassen.svg)

Quelltext: [`diagramme/sequenz-uc01-verkauf-erfassen.puml`](diagramme/sequenz-uc01-verkauf-erfassen.puml)

**Ablauf**
1. Der Inhaber wählt in `:VerkaufView` ein Teil und gibt die Menge ein. Die Seite holt das Teil aus dem Datenstand (`store.teil`).
2. Beim Absenden prüft die Seite, dass die Menge größer als 0 ist. Andernfalls meldet `:toast` „Bitte eine Menge größer als 0 eingeben.“ (UC-01, 3a).
3. `:VerkaufView` ruft `verkaufen(t, menge)` im gemeinsamen Buchungsablauf `:buchung` auf.
4. Ist die Menge größer als der Bestand, fragt `:buchung` über `:modal` nach („Nicht genug auf Lager“, Knopf „Trotzdem verkaufen“), UC-01, 5a. Danach unterscheidet ein `alt`-Fragment zwei Zweige: **[abgebrochen]** – `verkaufen` gibt `null` zurück und es wird nichts gebucht (5a2, im Code `if (!ok) return null`); **[Bestand reicht oder Verkauf bestätigt]** – die Buchung wird ausgeführt.
5. `:buchung` ruft `buchen(t.id, "verkauf", menge)` am Backend auf. `:SupabaseBackend` ruft die Datenbankfunktion `buchen` über HTTPS auf.
6. Die Datenbank verringert den Bestand mit `update … set bestand = bestand − menge`. Dabei sperrt sie die Zeile des Teils, sodass gleichzeitige Buchungen nacheinander ablaufen (Q-03, ADR-003). Anschließend speichert sie den Verkauf.
7. **Erfolg:**
   - `:buchung` übernimmt den neuen Bestand sofort in `:Store` (`uebernehmeBuchung`), ohne auf die Live-Meldung zu warten.
   - `:Store` ruft `melde("buchungen")` auf und damit den registrierten Hörer von `:main`. `:main` ruft `aktualisiere()` auf und zeichnet die Seite mit `update()` neu, sofern kein Mengenfeld im Fokus ist.
   - Die Seite setzt das Formular zurück und lädt die Verkaufsübersicht neu.
8. **Fehler:** `:buchung` zeigt die Fehlermeldung über `:toast`, es wird nichts gebucht (6a).
9. **Live-Aktualisierung:** Nur nach erfolgreichem Speichern verweist `ref Live-Aktualisierung` auf das eigene Sequenzdiagramm in Abschnitt 3.

**Abgleich mit UC-01**

| Schritt im Use Case | Im Diagramm |
|---|---|
| 1–4 Teil suchen, Menge eingeben, „Verkauf eintragen“ | Nachrichten des Inhabers an `:VerkaufView`. Der Knopf heißt im Programm „Als verkauft eintragen“. |
| 5 Menge und Bestand prüfen | `alt menge <= 0` in `:VerkaufView`, `opt menge > t.bestand` in `:buchung` |
| 6 Verkauf speichern, Bestand verringern | `buchen` mit Zeilensperre in der Datenbank |
| 7 Verkauf erscheint in der Übersicht | `buchungen(…)` nach dem Zurücksetzen des Formulars |
| 3a, 5a1, 5a2, 6a | `alt [menge <= 0]`, `opt` mit Rückfrage, `alt [abgebrochen]` und Fehlerzweig |

**Doppelte Prüfung der Menge:** Die Datenbankfunktion `buchen` prüft die Menge ein zweites Mal und lehnt Werte ≤ 0 ab. Die Regel gilt damit auch dann, wenn der Client sie umgeht. Im Diagramm ist diese zweite Prüfung nicht eingezeichnet, weil sie im normalen Ablauf nie greift.

## 3 Live-Aktualisierung

![Sequenzdiagramm Live-Aktualisierung](diagramme/sequenz-live-aktualisierung.svg)

Quelltext: [`diagramme/sequenz-live-aktualisierung.puml`](diagramme/sequenz-live-aktualisierung.puml)

Diese Interaktion entsteht erst durch eine gespeicherte Änderung. UC-01 verweist deshalb nur im Erfolgszweig mit `ref` auf sie.

1. Die Datenbank meldet die Änderung asynchron über den Live-Kanal (`postgres_changes`) an alle verbundenen Geräte.
2. `:SupabaseBackend` gibt die Meldung asynchron an `:Store` weiter.
3. `:Store` fasst Meldungen innerhalb von 150 ms zusammen (`planeNachladen`), lädt die Teile neu und ruft `melde(tabelle)` auf.
4. Der registrierte Hörer von `:main` ruft `aktualisiere()` auf; die angezeigte Seite wird mit `update()` neu gezeichnet, sofern kein Mengenfeld im Fokus ist.

So sieht auch ein zweites Gerät den neuen Bestand (ADR-004).

## 4 UC-02 Verkauf rückgängig machen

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

Die Live-Aktualisierung (Abschnitt 3) läuft wie in UC-01 und ist hier nicht noch einmal eingezeichnet.

**Abgleich mit UC-02**

| Schritt im Use Case | Im Diagramm |
|---|---|
| 1–3 Zeitraum wählen, Verkauf suchen, „Rückgängig“ | Nachrichten des Inhabers an `:VerkaufView` |
| 4–5 Nachfrage und Bestätigung | `frage(…)` über `:modal` |
| 6 Gegenbuchung anlegen, Bestand erhöhen | Datenbankfunktion `stornieren` mit Sperre |
| 7 „Rückgängig gemacht.“ | `toast("Rückgängig gemacht.")` |
| 5a, 6a, 6b | äußeres und inneres `alt`-Fragment |

## 5 Erkenntnisse für den Entwurf

- **Gemeinsamer Ablauf:** Beide Use Cases laufen über `:buchung`. Prüfung, Rückfrage, Fehlermeldung und Übernahme in den Datenstand stehen damit an einer Stelle (DRY). Der Zugang (UC-03) und die Knöpfe „−“ und „+“ in der Lagerliste nutzen denselben Ablauf.
- **Konsistenz in der Datenbank:** Bei Verkauf und Storno liefert die Datenbank den verbindlichen Bestand. Auch die separate Funktion „Wegnehmen“ ändert den Bestand relativ in der Datenbank (`wegnehmen`, TC-01). Die Regeln (Menge > 0, Zeilensperre, höchstens einmal rückgängig) liegen in den Datenbankfunktionen und gelten damit für jedes Gerät.
- **Direkter Zugriff der Seite:** `:VerkaufView` lädt die Verkäufe direkt über das Backend und nicht über `:Store`. Das ist die gelockerte Schichtung aus dem Klassendiagramm und wird in `entwurfsprinzipien.md` bewertet.
