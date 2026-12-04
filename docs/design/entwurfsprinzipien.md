# Entwurfsprinzipien

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 04.12.2026 (am Quellcode geprüft)
**Issue:** #14

Die Folien zum Softwaredesign nennen sechs Designprinzipien als Maßstab für jeden Entwurf: Modularität, Abstraktion, Separation of Concerns, Information Hiding, Kohäsion und Kopplung sowie DRY. Konkretisiert werden sie durch SOLID, ausgeglichen durch KISS. Bewertet wird wie auf Folie 12 „Prinzip für Prinzip“, mit Befund und Verbesserung. Jeder Befund ist am Code belegt. Die Verbesserungen sind Vorschläge für v0.9; am Code ist in v0.3 nichts geändert.

## 1 Überblick

| Prinzip | Umsetzung im Teilelager | Konsequenz |
|---|---|---|
| Lose Kopplung | Die Seiten rufen die Schnittstelle [Backend](../../src/backend.ts) auf. Supabase und der lokale Demo-Modus implementieren dieselben Operationen. | Die Oberfläche kann in beiden Betriebsarten arbeiten. Datenbanksperren und Transaktionen müssen separat mit Supabase geprüft werden. |
| Information Hiding | Der [Store](../../src/store.ts) kapselt die Registrierung der Live-Verbindung und fasst Änderungsmeldungen vor dem Nachladen zusammen. | Seiten abonnieren Änderungen ohne Kenntnis der Kanalverwaltung. Die öffentlich zugänglichen Teile- und Kategorienlisten begrenzen die Kapselung. |
| Gemeinsame Buchungslogik | Verkauf und Storno verwenden die Abläufe in [buchung.ts](../../src/ui/buchung.ts). | Die Bestätigung eines Stornos ist an einer Stelle definiert. Dialoge, HTML-Darstellung und Buchungsabläufe im selben Modul erschweren isolierte Tests. |

Die [Architektursichten](../architecture/sichten.md) ordnen diese Module ein. Wie sich die Entscheidungen auf gleichzeitige Buchungen auswirken, zeigt [TC-01](../testing/akzeptanztests.md#tc-01).

## 2 Bewertung nach den Designprinzipien

| Prinzip | Befund (am Code belegt) | Bewertung und Verbesserung |
|---|---|---|
| Modularität | 19 Module mit klarer Aufgabe statt einer großen Datei: je Seite ein Modul in `views/`, Bausteine der Oberfläche in `ui/`, Datenstand in `store.ts`, Datenzugriff in `backend.ts`. | erfüllt; die Aufgabenstellung verlangt ausdrücklich „kein Monolith in einer Datei“. |
| Abstraktion | Zwei Interfaces legen Verträge ohne Umsetzung fest: `View` (`mount`, `update`, `unmount`) und `Backend`. `main.ts` behandelt alle sechs Seiten gleich, `store.ts` kennt nur `Backend`. | erfüllt |
| Separation of Concerns | Darstellung (`views/*`), Ablaufsteuerung (`ui/buchung.ts`), Datenstand (`store.ts`), Datenzugriff (`backend.ts`) und Bestandsregeln (Datenbankfunktionen) sind getrennt. Ausnahme: `ui/buchung.ts` erzeugt neben dem Buchungsablauf auch HTML (`teilZeileHtml`, `bestandHtml`, `buchenKnoepfeHtml`). | weitgehend erfüllt. Verbesserung: die HTML-Funktionen in ein eigenes Modul (zum Beispiel `ui/teilZeile.ts`) verschieben, damit `buchung.ts` nur den Ablauf enthält. |
| Information Hiding | Der Zustand jeder Seite liegt privat in ihrer Funktion (Closure), etwa `gewaehlt` und `menge` in `verkaufView()`. `Store` hält Hörer, Zeitgeber und Live-Kanal privat. Die beiden Umsetzungen von `Backend` werden nicht exportiert, nur die gewählte Instanz `backend`. Dagegen sind `store.kategorien` und `store.teile` öffentliche, veränderbare Arrays. | weitgehend erfüllt. Verbesserung: die Listen nur lesend herausgeben (`readonly Teil[]` bzw. Getter), damit nur `Store` sie ändert. |
| Kohäsion | `store.ts`, `backend.ts`, `modal.ts` und `toast.ts` haben je eine Aufgabe. `util.ts` sammelt dagegen 18 Exporte unterschiedlicher Art: HTML-Escaping, Zahlen- und Datumsformat, Suche, Bestandsstatus, Formularwerte, Fehlertexte und Symbole (`ICON`). | geringe Kohäsion in `util.ts`. Verbesserung: nach Aufgabe teilen, etwa `format.ts`, `suche.ts`, `formular.ts`. |
| Kopplung | Die Seiten hängen über `Backend` nur von einer Abstraktion ab. Vier Seiten (`verkauf`, `zugang`, `teilForm`, `kategorien`) greifen aber direkt auf `backend` zu, statt über `Store` oder `buchung` zu gehen (gelockerte Schichtung, `docs/architecture/architekturstil.md`). | bewusst gelockert und dokumentiert. Bestandsänderungen laufen trotzdem über die Datenbankfunktionen. Kein Handlungsbedarf für v0.9. |
| DRY | Buchungsablauf (`ui/buchung.ts`) und Suche (`passtZuSuche` in `util.ts`) gibt es nur einmal. Doppelt vorhanden sind dagegen die Trefferliste mit `treffer-knopf` (`views/verkauf.ts` und `views/zugang.ts`, fast gleiches HTML) und die Buchungsregeln (Datenbankfunktionen und `DemoBackend`). | Verbesserung: die Trefferliste als gemeinsame Funktion auslagern. Die doppelten Buchungsregeln sind gewollt: Der Demo-Modus braucht sie ohne Datenbank. Die Akzeptanztests TC-01 bis TC-04 sind für beide Umgebungen beschrieben; bisher wurden sie nur im Demo-Modus beobachtet, die Durchführung gegen eine Testdatenbank steht aus. |
| KISS | Keine Fabriken, Klassenhierarchien oder Interfaces ohne zweite Umsetzung. Ein Interface gibt es nur, wo es tatsächlich Varianten gibt (`Backend`: Supabase und Demo) oder alle Seiten gleich behandelt werden (`View`). | erfüllt; entspricht der Musterlösung zu Übung 4, Aufgabe 2c: Interfaces nur bei echtem Austauschbedarf. |

## 3 Bewertung nach SOLID

| Prinzip | Befund | Bewertung und Verbesserung |
|---|---|---|
| SRP – Single Responsibility | `ui/buchung.ts` hat zwei Gründe für Änderungen: den Buchungsablauf und das Aussehen einer Teilezeile. `views/teilForm.ts` (329 Zeilen) vereint Formular, Prüfung auf Duplikate und Namensbildung. | Verstoß. Verbesserung wie bei Separation of Concerns; die Duplikatprüfung als eigene Funktion, die sich ohne Oberfläche testen lässt. |
| OCP – Open/Closed | Eine neue Kategorie-Vorlage erfordert Änderungen an mehreren Stellen: Typ `Vorlage` (`types.ts`), `check` im Schema, `VORLAGEN` (`views/kategorien.ts`), `switch` in `views/teilForm.ts` und `util.ts` (`teilInfo`) sowie der Reifenfilter in `views/lagerliste.ts`. | Verstoß, aber bewusst hingenommen: Die vier Vorlagen sind seit Projektbeginn stabil. Eine Strategy je Vorlage wäre hier Über-Abstraktion (KISS). Verbesserung mit geringem Aufwand: die Felder je Vorlage an einer Stelle beschreiben. |
| LSP – Liskov Substitution | `DemoBackend` ist überall dort einsetzbar, wo `SupabaseBackend` erwartet wird. Es bildet die Regeln der Datenbank nach: nur Verkäufe und Stornos im Verlauf, Menge > 0, dieselben Fehlercodes für doppelte Namen (`23505`) und Kategorien mit Teilen (`23503`). | erfüllt. Unterschied: Ohne Datenbank gibt es keine Zeilensperre; im Demo-Modus laufen Buchungen ohnehin nur in einem Browser. |
| ISP – Interface Segregation | `Backend` enthält noch `aktuelleEmail`, `anmelden`, `abmelden` und `beiAbmeldung`. Seit dem Verzicht auf die Anmeldung (ADR-006) ruft sie niemand mehr auf, beide Umsetzungen müssen sie aber weiter bereitstellen. | Verstoß. Verbesserung: die vier Operationen aus dem Interface und aus beiden Umsetzungen entfernen (technische Schuld für v0.9). |
| DIP – Dependency Inversion | `store.ts`, `ui/buchung.ts` und die Seiten hängen vom Interface `Backend` ab, nicht von Supabase. Welche Umsetzung gilt, entscheidet allein `backend.ts` beim Start (`istDemoModus`). | erfüllt. Die Instanz wird importiert und nicht von außen übergeben. Das reicht für zwei feste Umsetzungen; für Unit-Tests ließe sich `backend` über das Modulsystem durch ein Testdouble ersetzen. |

## 4 Entwurfsmuster

Die Beschreibung folgt dem Schema nach Gamma u. a. aus den Folien (Folie 42). Die Struktur zeigt jeweils das [Klassendiagramm](klassendiagramm.md#2-anwendungsstruktur).

### 4.1 Observer

| Abschnitt | Beschreibung |
|---|---|
| Pattern Name | Observer (Verhaltensmuster) |
| Intent | Abhängige Objekte werden über Änderungen informiert, ohne dass die Quelle sie kennt. |
| Motivation | Ändert sich der Bestand, durch eine eigene Buchung oder auf einem anderen Gerät, muss die angezeigte Seite neu zeichnen. Würde `Store` die Seiten direkt aufrufen, müsste er jede Seite kennen. |
| Applicability | Ein Datenstand, mehrere mögliche Anzeigen, Änderungen kommen auch von außen (Live-Kanal). |
| Structure | `Store` mit `abonnieren(h)`, `melde(t)` und der privaten Menge `hoerer`; `main` meldet sich als Hörer an. Eine zweite Stufe gibt es zwischen `Backend` (`aufAenderungen(cb)`) und `Store`. |
| Participants | Subject: `Store` (bzw. `Backend` für Live-Meldungen). Observer: die Funktion, die `main.ts` mit `store.abonnieren(() => aktualisiere())` anmeldet und die die aktuelle Seite mit `update()` aktualisiert. |
| Consequences | + `Store` kennt weder `main` noch die Seiten; neue Seiten brauchen nur `update()`. + Meldungen innerhalb von 150 ms werden gebündelt (`planeNachladen`). − Bei jeder Meldung zeichnet die ganze Seite neu, auch wenn sich nur ein Teil geändert hat. |
| Im Code | `src/store.ts` (`abonnieren`, `melde`, `planeNachladen`), `src/main.ts` (`store.abonnieren`), `src/backend.ts` (`aufAenderungen`) |

### 4.2 Strategy

| Abschnitt | Beschreibung |
|---|---|
| Pattern Name | Strategy (Verhaltensmuster) |
| Intent | Austauschbare Umsetzungen des Datenzugriffs kapseln, sodass die übrigen Module unverändert bleiben. |
| Motivation | Das Programm soll mit echter Datenbank und ohne Einrichtung (Demo-Modus) laufen. Mit `if (istDemo)` in jeder Seite wäre jede Seite von beiden Umsetzungen abhängig. |
| Applicability | Zwei Varianten desselben Verhaltens, die beim Start gewählt werden. |
| Structure | «interface» `Backend` mit den Realisierungen `SupabaseBackend` und `DemoBackend`; Kontext sind `Store`, `ui/buchung.ts` und die Seiten. |
| Participants | Strategy: `Backend`. Concrete Strategies: `supabaseBackend`, `createDemoBackend()`. Context: Module, die `backend` nutzen. Die Auswahl trifft `backend.ts` (`istDemoModus`). |
| Consequences | + Demo-Modus ohne Änderung an Seiten und Datenstand (DIP, OCP für Datenquellen). + Der Demo-Modus wurde bereits für erste Beobachtungen zu TC-01 bis TC-04 genutzt. − Die Buchungsregeln stehen zweimal im Code (SQL und TypeScript). − Das Interface muss von beiden Umsetzungen vollständig erfüllt werden, auch mit den ungenutzten Anmeldeoperationen (ISP). |
| Im Code | `src/backend.ts` |

### 4.3 Weitere Muster in Kurzform

| Muster | Kategorie | Im Code | Bemerkung |
|---|---|---|---|
| Singleton | Erzeugung | `export const store = new Store()`, `export const backend` | Genau eine Instanz je Programm über das Modulsystem, ohne eigene `getInstance()`-Methode. |
| MVC (Architekturmuster, Folie 43) | – | Model: `Store` und Fachklassen; View und Controller: jede Seite in `views/*` | Die Seiten vereinen Darstellung und Eingabeverarbeitung; die Prüfung der Menge liegt wie im Controller der Musterlösung (Übung 4, Aufgabe 7) außerhalb der Darstellung in `ui/buchung.ts`. Es ist also kein reines MVC, sondern eine vereinfachte Form. |

## 5 Verbesserungen für v0.9

| Nr. | Verbesserung | Prinzip | Aufwand |
|---|---|---|---|
| V-1 | Anmeldeoperationen aus `Backend`, beiden Umsetzungen und `Store` (`benutzerEmail`) entfernen | ISP, technische Schuld | gering |
| V-2 | `backup.ts` entfernen (wird nirgends aufgerufen) | Schichtung, technische Schuld | gering |
| V-3 | HTML-Funktionen aus `ui/buchung.ts` in ein eigenes Modul verschieben | SRP, Separation of Concerns | gering |
| V-4 | Trefferliste aus `verkauf.ts` und `zugang.ts` als gemeinsame Funktion | DRY | gering |
| V-5 | `util.ts` nach Aufgaben aufteilen | Kohäsion | mittel |
| V-6 | `store.kategorien` und `store.teile` nur lesend herausgeben | Information Hiding | gering |

Die Änderungen am Code werden erst in v0.9 und nach Freigabe umgesetzt. Die Tests aus v0.9 sichern dabei ab, dass sich das Verhalten nicht ändert.
