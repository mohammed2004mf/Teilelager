# Coding-Standard

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 04.12.2026
**Issues:** #15, #16

Der Standard legt fest, wie der Quellcode in `src/` geschrieben, formatiert und kommentiert wird. Er richtet sich nach dem Kapitel Implementierung der Vorlesung (Folien 05, Kursbuch Kapitel 6): einheitliche Formatierung, sprechende Namen, wertstiftende Kommentare und das Vermeiden von Code Smells. Wo möglich, prüft ein Linter die Regeln automatisch.

## 1 Prüfung

| Werkzeug | Prüft | Aufruf |
|---|---|---|
| [Biome](https://biomejs.dev) 2.6 (Konfiguration `biome.json`) | Formatierung, Lint-Regeln (empfohlene Regeln von Biome und Namenskonvention), Sortierung der Importe | `npm run lint` |
| TypeScript-Compiler im strikten Modus (`tsconfig.json`) | Typen, ungenutzte Variablen und Parameter, fehlende `break` in `switch` | `npx tsc --noEmit` (läuft auch in `npm run build`) |

`npm run format` behebt alle automatisch behebbaren Befunde und formatiert den Code. Vor jedem Commit müssen `npm run lint` und `npx tsc --noEmit` ohne Befund durchlaufen.

**Warum Biome und nicht ESLint:** Das Projekt nutzt TypeScript 7. Der TypeScript-Parser für ESLint (`typescript-eslint`) unterstützt derzeit nur TypeScript bis Version 6.0. Biome bringt einen eigenen Parser mit und vereint Linter und Formatierer in einem Werkzeug.

## 2 Formatierung

Die Formatierung übernimmt Biome; sie wird nicht von Hand diskutiert. Die Einstellungen entsprechen dem bisherigen Stil des Codes:

| Regel | Festlegung |
|---|---|
| Einrückung | 2 Leerzeichen |
| Zeilenlänge | höchstens 120 Zeichen (HTML-Vorlagen in Template-Strings ausgenommen); **Abweichung** zu den 79/72 Zeichen der Folien, siehe Abschnitt 7 |
| Zeichenketten | einfache Anführungszeichen, Template-Strings für eingesetzte Werte |
| Anweisungsende | immer Semikolon |
| Aufzählungen über mehrere Zeilen | Komma auch nach dem letzten Element |
| Zeilenende | LF (`.gitattributes` sorgt dafür, auch unter Windows) |
| Importe | ein `import` je Modul, sortiert; reine Typen mit `import type` |

## 3 Namen

Die Fachsprache des Programms ist Deutsch. Namen kommen aus der Fachdomäne der Werkstatt (Teil, Bestand, Buchung, Verkauf, Zugang, Storno) und werden ohne Umlaute geschrieben (`groesse`, `aendern`).

| Konstrukt | Schreibweise | Beispiel |
|---|---|---|
| Variable, Parameter, Funktion | camelCase | `menge`, `teilZeileHtml`, `ladeVerkaeufe` |
| Typ, Interface, Klasse | PascalCase, Substantiv im Singular | `Teil`, `Buchung`, `Backend`, `Store` |
| Modulweite Konstante mit festem Wert | CONSTANT_CASE | `VORLAGEN`, `ICON` |
| Felder, die 1:1 einer Datenbankspalte entsprechen | snake_case wie in `supabase/schema.sql` | `kategorie_id`, `bestand_nachher` |

Weitere Regeln nach den Folien:
- **Funktionen, die etwas tun oder ändern, beginnen mit einem Verb** und sagen, was sie tun: `verkaufen`, `ladeVerkaeufe`, `setzeTheme`. Reine Umwandlungen ohne Seiteneffekt dürfen nach ihrem Ergebnis heißen (`zahl()`, `datum()`, `reifenGroesse()`); Funktionen, die HTML liefern, enden auf `Html` (`bestandHtml()`). Einzige Abkürzung im Code ist `esc()` (HTML-Escaping), weil sie sehr oft vorkommt und allgemein bekannt ist. Beides sind **Abweichungen** zu Folie 43 (Verb plus Objekt), siehe Abschnitt 7.
- **Wahrheitswerte** beginnen mit `ist`, `hat` oder `nur`: `istDemo`, `istNeu`, `nurAktive`.
- **Keine unklaren Abkürzungen und keine Einzelbuchstaben** (Folie 42). Variablen heißen nach dem, was sie enthalten: `teil`, `buchung`, `kategorie`, `ereignis`, `fehler`, `knopf`, `eingabe`, `wurzel`. Auch Parameter von Callbacks bekommen solche Namen (`teile.filter((teil) => …)`). Vergleichsfunktionen nutzen `links` und `rechts`. Ausnahmen sind der Zählindex `i` in Schleifen (so von Folie 42 erlaubt) und `id` als allgemein bekannter Begriff.
- **Keine Namen, die einen Namen im äußeren Gültigkeitsbereich verdecken** (Shadowing); heißt eine lokale Variable wie eine Funktion des Moduls, bekommt sie einen genaueren Namen (`bestandStatus` statt `status`).
- **Keine magischen Zahlen** (Folie 42: `BYTES_PER_MB = 1024 * 1024`). Werte mit Bedeutung bekommen eine Konstante in CONSTANT_CASE, deren Kommentar den Grund und die Einheit nennt: `NACHLADEN_VERZOEGERUNG_MS` (150 ms beim Bündeln von Live-Meldungen), `DAUER_FEHLER_MS`, `STANDARD_LIMIT`. Namen von Zeiten enden auf `_MS`, wie die Folien Einheiten im Namen nennen (`_celsius`, `_mb`). Nicht gemeint sind 0, 1 und Positionen in Zeichenketten, deren Bedeutung der Code selbst zeigt.

Die Namenskonvention prüft Biome mit der Regel `useNamingConvention`. Die Ausnahme für Datenbankspalten ist dort für Typ-Eigenschaften hinterlegt.

## 4 Kommentare

Kommentare erklären das **Warum**, nicht das Offensichtliche (Folie „Gute Kommentare erklären das Warum“). Die vier Arten der Vorlesung werden so eingesetzt:

| Art | Wo | Inhalt |
|---|---|---|
| Modulkommentar | erste Zeilen jeder Datei in `src/` | `Modul:` (Pfad der Datei), was das Modul leistet und warum es es gibt, `Autor:` und `Erstellt:` (Datum) |
| Doc-Kommentar (`/** … */`, TSDoc) | vor jeder Funktion auf Modulebene (auch den privaten), jeder Klasse, exportierten Konstante und Typ, jedem Interface sowie jeder Methode der Schnittstellen `Backend` und `View` und den öffentlichen Methoden von `Store` | Zweck; bei Funktionen `@param`, `@returns` und `@throws`, sobald es Parameter, einen Rückgabewert oder Ausnahmen gibt, die nicht allein aus dem Namen hervorgehen |
| Blockkommentar | über einem Abschnitt | Begründung eines besonderen Wegs, zum Beispiel Fachregeln oder Abhängigkeiten von der Datenbank |
| Inline-Kommentar | hinter einer Zeile | sparsam, nur bei nicht naheliegendem Code |

Doc-Kommentare nutzen die TSDoc-Schreibweise (`@param name Beschreibung`, `@returns`, `@throws`). Sie entspricht den Docstrings aus den Folien: Editoren wie VS Code zeigen sie beim Überfahren eines Aufrufs an. Ein Kommentar, der nur den Code wiederholt („erhöht i um 1“), ist nicht erlaubt (typischer Fehler laut Musterlösung zu Übung 5).

**Abweichung zum Modulkommentar:** Die Folien nennen Autor und Erstellungsdatum als Mindestinhalt. Beides steht im Modulkommentar; das Datum ist der erste Commit der Datei. Spätere Änderungen und ihre Autoren stehen in der Git-Historie und werden nicht zusätzlich im Kommentar gepflegt, weil solche Angaben schnell veralten.

## 5 TypeScript und Struktur

- **Strikter Modus** (`strict: true`) bleibt eingeschaltet. `any` ist verboten; unbekannte Werte haben den Typ `unknown` und werden vor der Nutzung geprüft.
- **Keine Non-Null-Assertion (`!`).** Elemente aus dem eigenen Seitenaufbau holt `element()` aus `ui/dom.ts`. Fehlt ein Element, wirft die Funktion sofort einen Fehler mit dem Selektor, statt später an unerwarteter Stelle mit `null` abzubrechen.
- **Rückgabewerte von `forEach`** werden nicht genutzt; der Rumpf steht in geschweiften Klammern.
- **Schichten aus der Architektur einhalten** (`docs/architecture/architekturstil.md`): Seiten (`views/`) nutzen den Buchungsablauf (`ui/buchung.ts`), den Datenstand (`store.ts`) und die Schnittstelle `Backend`. Sie greifen nie direkt auf Supabase zu. Bestandsänderungen laufen nur über die Datenbankfunktionen `buchen`, `korrigieren` und `stornieren`.
- **Eingaben aus der Oberfläche** werden vor dem Einsetzen in HTML mit `esc()` maskiert.
- **Fehler** aus dem Backend werden im Ablauf mit `fehlerText()` in eine verständliche Meldung übersetzt und über `toast()` angezeigt; sie werden nicht stillschweigend verworfen.

## 6 Code Smells

Die Code Smells der Vorlesung (Anwendungs-, Klassen- und Methodenebene) gelten als Prüfliste beim Review. Besonders zu vermeiden sind:

| Smell | Regel im Projekt |
|---|---|
| Duplicated Code | gemeinsame Abläufe in ein Modul ziehen (Beispiel: `ui/buchung.ts` für alle Buchungen) |
| Dead Code | ungenutzten Code entfernen statt auskommentieren; Biome und `noUnusedLocals` melden ungenutzte Variablen |
| Magic Numbers | benannte Konstante oder begründender Kommentar |
| Mysterious Name | Namen nach Abschnitt 3 |
| Large Class / Large Module | ein Modul, eine Verantwortung; HTML-Bausteine und Fachlogik trennen |
| Global Data / Mutable Data | gemeinsamer Zustand nur in `store`; Änderungen werden über `melde()` bekanntgegeben |

Bekannte Abweichungen im bestehenden Code sind in `docs/design/entwurfsprinzipien.md` (Abschnitt 5, V-1 bis V-6) und als technische Schuld in `docs/architecture/architekturstil.md` festgehalten.

## 7 Abweichungen von den Vorlesungsfolien

Die Folien 05 sind das Maß dieses Standards. Folgende Punkte weichen davon ab oder setzen sie nur teilweise um:

| Nr. | Folie | Vorgabe der Folien | Umsetzung im Projekt | Begründung |
|---|---|---|---|---|
| 1 | 39 | Zeilenlänge 79 Zeichen für Code und 72 für Kommentare (PEP 8) | 120 Zeichen, Prüfung durch Biome | PEP 8 gilt für Python. Für TypeScript üblich sind 100 bis 120 Zeichen; HTML-Vorlagen in Template-Strings und die deutschen Doc-Kommentare würden bei 79 Zeichen unübersichtlich umbrechen. |
| 2 | 43 | Funktionsnamen aus Verb und Objekt | Reine Umwandlungen heißen nach ihrem Ergebnis (`zahl()`, `datum()`, `zeit()`, `reifenGroesse()`); `esc()` ist abgekürzt | Diese Funktionen ändern nichts und stehen sehr oft in HTML-Vorlagen. `zahl(teil.bestand)` ist dort lesbarer als `formatiereZahl(teil.bestand)`. Der Name beschreibt das Ergebnis (Folie 41: beschreibend, knapp). |
| 3 | 42 | Einzelbuchstaben nur als Schleifenindex | Eingehalten bis auf `i` als Zählindex und `id` | `id` ist ein allgemein bekannter Fachbegriff und spiegelt die Datenbankspalte. |
| 4 | 40 | snake_case für Variablen in Python, camelCase in vielen anderen Sprachen | Felder, die 1:1 einer Datenbankspalte entsprechen, bleiben in snake_case (`kategorie_id`, `bestand_nachher`) | Datenbank und Code passen so ohne Umbenennung zusammen (siehe `types.ts`); Folie 40 betont Konsistenz innerhalb des Projekts. Die Ausnahme ist in `biome.json` hinterlegt. |
| 5 | 37 | Modulkommentar mit Modul, Beschreibung, Autor, Erstellungsdatum | Alle vier Angaben sind enthalten; als Erstellungsdatum steht der Tag des ersten Commits der Datei | Spätere Änderungen und ihre Autoren stehen in der Git-Historie. Sie zusätzlich im Kommentar zu pflegen, würde schnell veralten. |
| 6 | 36 | Docstring mit Parameter, Rückgabe und Ausnahmen | TSDoc statt Python-Docstring (`@param`, `@returns`, `@throws`); Methoden von `Backend`, `View` und `Store` mit knapper Beschreibung | Die Docstring-Konvention hängt von der Sprache ab (Hinweis auf Folie 37); TSDoc ist die Entsprechung für TypeScript. Bei Funktionen ohne Parameter und Rückgabewert genügt die Beschreibung. |
| 7 | 39 | Linter prüfen die Regeln automatisch | Biome statt der in der Vorlesung üblichen Werkzeuge (zum Beispiel Flake8, Pylint) | Für TypeScript passende Werkzeuge; ESLint scheidet mit TypeScript 7 aus (Abschnitt 1). Biome prüft Formatierung, Namenskonvention und Regeln für unsichere Konstrukte, aber **nicht** Verb-Namen, magische Zahlen und die Qualität von Kommentaren; das geschieht im Review. |
