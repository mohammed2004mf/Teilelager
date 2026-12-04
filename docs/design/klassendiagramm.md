# Klassendiagramm

**Produkt:** Teilelager – Lager und Verkauf für die Werkstatt
**Stand:** 04.12.2026 (am Quellcode und an den Vorlesungsfolien geprüft)
**Issue:** #10

Das Klassendiagramm konkretisiert die Architektur (`docs/architecture/`) auf der Ebene von Klassen und Modulen: Attribute, Operationen und Beziehungen. Alle Angaben sind am Quellcode in `src/` geprüft. Ein Modell ist verkürzt und zweckgebunden. Das Diagramm zeigt deshalb die zentralen Klassen und Module, nicht jede Hilfsfunktion.

Das Modell ist auf zwei Diagramme aufgeteilt:

1. **Anwendungsstruktur:** Seiten, Buchungsablauf, Datenstand und Datenzugriff
2. **Fachklassen:** Kategorie, Teil, Buchung und ihre Aufzählungstypen

## 1 Notation und Abweichung von den Folien

Die Notation folgt den Folien zum Softwaredesign:
- **Attribute:** `[Sichtbarkeit] name : Typ [Multiplizität] [= Default] [{Eigenschaft}]`
- **Operationen:** `[Sichtbarkeit] name(Parameter) : Rückgabetyp`
- **Beziehungen:**
  - Assoziation mit Name (Verb), Leserichtung (► bzw. ▼/▲) und Multiplizitäten; ohne Angabe gilt die Multiplizität 1 (Folie 30)
  - Wer einen anderen aufruft, ist mit ihm über eine **gerichtete Assoziation** verbunden, denn eine Nachricht setzt eine Assoziation voraus (Folie 27). So zeigt es auch die MVC-Struktur auf Folie 46 („updates“, „notifies“).
  - Realisierung eines Interfaces als gestrichelter Pfeil mit leerer Spitze
- **Klassen:** Name mit Stereotyp, darunter Attribute und Operationen (Folie 18). Interfaces tragen `«interface»`, Aufzählungen `«enumeration»`. Die Kreissymbole von PlantUML sind ausgeblendet, damit die Darstellung den Folien entspricht.

**Abweichung: Module als Klassen.** Teilelager ist in TypeScript geschrieben und nutzt überwiegend **Module** statt Klassen. Eine Seite ist zum Beispiel eine Funktion `verkaufView()`, die ein Objekt mit `mount`, `update` und `unmount` zurückgibt. Echte Klassen bzw. Typen sind `Store` und die Interfaces `View` und `Backend`. Damit das Diagramm trotzdem den Aufbau zeigt, gelten folgende Regeln:

| Im Code | Im Diagramm |
|---|---|
| Modul (Datei) mit exportierten Funktionen | Klasse mit Stereotyp `«module»` |
| exportierte Funktion | öffentliche Operation (`+`) |
| nicht exportierte Funktion bzw. Variable im Modul oder in der Seitenfunktion | private Operation bzw. privates Attribut (`-`) |
| Objekt, das ein Interface erfüllt (zum Beispiel `supabaseBackend`) | Klasse, die das Interface realisiert |
| externe Bibliothek | Klasse mit Stereotyp `«library»` |
| Wert, der `null` sein darf (`T \| null`) | Multiplizität `[0..1]` |
| Array `T[]` | Multiplizität `[0..*]` |

Die Typen sind TypeScript-Typen (`string`, `number`, `boolean`, `Promise<T>`). Die Seitenmodule heißen im Diagramm nach ihrer Funktion: `VerkaufView` steht für `verkaufView()` in `views/verkauf.ts`.

## 2 Anwendungsstruktur

![Klassendiagramm Anwendungsstruktur](diagramme/klassendiagramm-anwendung.svg)

Quelltext: [`diagramme/klassendiagramm-anwendung.puml`](diagramme/klassendiagramm-anwendung.puml)

### 2.1 Klassen und Module

| Element | Datei | Verantwortung |
|---|---|---|
| `main` «module» | `main.ts` | Startet die Anwendung und wählt anhand der Adresse (`#/verkauf`, `#/lager` …) die Seite aus (`route`). Es zeigt genau eine Seite an und zeichnet sie neu, wenn der Datenstand sich ändert. Während einer Eingabe in ein Mengenfeld wartet es damit (`ausstehend`). |
| `View` «interface» | `types.ts` | Vertrag jeder Seite: `mount` baut die Seite auf, `update` aktualisiert sie nach Datenänderungen, `unmount` räumt beim Verlassen auf. |
| `UebersichtView`, `LagerlisteView`, `ZugangView`, `TeilFormView`, `KategorienView`, `VerkaufView` «module» | `views/*.ts` | Je eine Seite. Ihr Zustand (Suchtext, gewähltes Teil, Menge, Zeitraum) liegt privat in der Seitenfunktion. Attribute sind nur für `VerkaufView` und `ZugangView` gezeigt: `VerkaufView` kommt in beiden Sequenzdiagrammen vor, `ZugangView` steht für den Zugang (UC-03) mit derselben Struktur aus Suche, Auswahl und Menge. |
| `buchung` «module» | `ui/buchung.ts` | Gemeinsamer Buchungsablauf für Verkauf, Zugang und Rückgängig: Menge prüfen, bei zu wenig Bestand nachfragen, buchen, Datenstand aktualisieren, Fehler melden. Liefert außerdem die gemeinsame Darstellung einer Teilezeile mit „−“ und „+“. |
| `modal`, `toast` «module» | `ui/modal.ts`, `ui/toast.ts` | Rückfrage-Fenster und kurze Meldungen |
| `Store` | `store.ts` | Datenstand im Client: hält Kategorien und Teile, lädt sie über `Backend` und lädt nach Änderungsmeldungen gebündelt nach (150 ms). Er übernimmt den neuen Bestand nach einer eigenen Buchung und benachrichtigt angemeldete Hörer. Es gibt genau eine Instanz (`store`). |
| `Backend` «interface» | `backend.ts` | Vertrag für den Datenzugriff: Lesen, Anlegen, Ändern, Löschen, die drei Buchungsoperationen (`buchen`, `korrigieren`, `stornieren`) und das Abonnieren von Änderungen |
| `SupabaseBackend` «module» | `backend.ts` | Realisiert `Backend` für den echten Betrieb über den Supabase-Client: REST, Aufruf der Datenbankfunktionen, Live-Kanal |
| `DemoBackend` «module» | `backend.ts` | Realisiert `Backend` im Browser: Daten im `localStorage`, Abgleich zwischen Tabs über `BroadcastChannel` |
| `SupabaseClient` «library» | `@supabase/supabase-js` | externe Bibliothek, wird in `supabase.ts` erzeugt |

### 2.2 Beziehungen

| Beziehung | Art | Bedeutung |
|---|---|---|
| `main` → `View` (1 zu 0..1) | gerichtete Assoziation „zeigt an“ | `main` hält in `aktuell` höchstens eine angezeigte Seite. |
| `main` → `Store` (1 zu 1) | gerichtete Assoziation „abonniert“ | `main` meldet sich mit `store.abonnieren` an und ruft bei jeder Meldung `aktualisiere` auf. |
| Seiten → `View` | Realisierung | Alle sechs Seiten erfüllen den Vertrag `View`; `main` behandelt sie gleich. |
| Seiten → `buchung` | gerichtete Assoziation „bucht über“ | Übersicht, Lagerliste, Bestand ändern und Verkauf buchen über den gemeinsamen Ablauf. |
| Seiten → `Store` | gerichtete Assoziation „liest“ | Alle sechs Seiten lesen Kategorien und Teile aus dem Datenstand. |
| `ZugangView`, `TeilFormView`, `KategorienView` → `modal`; `ZugangView`, `TeilFormView`, `KategorienView`, `VerkaufView` → `toast` | gerichtete Assoziationen „fragt nach über“ und „meldet über“ | Rückfragen und Meldungen direkt aus den Seiten |
| `Store` → `Backend` (1 zu 1) | gerichtete Assoziation „lädt über“ | `Store` kennt nur die Abstraktion `Backend`, nicht ihre Umsetzung. |
| `buchung` → `Backend`, `Store`, `modal`, `toast` | gerichtete Assoziationen „bucht über“, „übernimmt Buchung in“, „fragt nach über“, „meldet über“ | Buchen, Datenstand aktualisieren, nachfragen, melden |
| `VerkaufView`, `ZugangView`, `TeilFormView`, `KategorienView` → `Backend` | gerichtete Assoziationen „liest Verkäufe über“, „korrigiert über“, „speichert … über“ | direkter Zugriff am Datenstand vorbei (gelockerte Schichtung, siehe `docs/architecture/architekturstil.md`) |
| `SupabaseBackend`, `DemoBackend` → `Backend` | Realisierung | zwei austauschbare Umsetzungen, Auswahl beim Start über `istDemoModus` |

## 3 Fachklassen

![Klassendiagramm Fachklassen](diagramme/klassendiagramm-fachklassen.svg)

Quelltext: [`diagramme/klassendiagramm-fachklassen.puml`](diagramme/klassendiagramm-fachklassen.puml)

Die Fachklassen sind in `types.ts` als TypeScript-Interfaces festgelegt und tragen den Stereotyp `«entity»`. Sie enthalten nur Daten. Die Regeln für den Bestand liegen in den Datenbankfunktionen (siehe `docs/architecture/strukturen.md`, Abschnitt 2.5). Das Datenmodell in der Datenbank beschreibt das [Datenmodell](datenmodell.md).

| Klasse | Bedeutung |
|---|---|
| `Kategorie` | Gruppe von Teilen mit einer Vorlage, die bestimmt, welche Zusatzfelder ihre Teile haben |
| `Teil` | Ein Artikel im Lager. Die Marke gilt für alle Teile. Die übrigen vorlagenspezifischen Zusatzfelder sind nach Vorlage gruppiert (Öl/Flüssigkeit, Filter, Reifen) und nur bei passender Vorlage belegt. Im Code sind die Attribute nicht als `readonly` deklariert; dass `bestand` sich nur über Buchungen ändert, setzen die Datenbankfunktionen und Zugriffsrechte durch (Notiz im Diagramm). |
| `Buchung` | Ergebnis einer Bestandsänderung mit Menge, Bestand danach und Zeitpunkt. Die Datenbankfunktionen liefern für alle vier Arten (Zugang, Verkauf, Korrektur, Storno) eine `Buchung` zurück, gespeichert werden aber nur Verkäufe und ihre Gegenbuchungen (siehe [Datenmodell](datenmodell.md)). `teil_bezeichnung` und `kategorie_name` werden beim Buchen kopiert, damit ein Verkauf auch nach dem Löschen des Teils lesbar bleibt (US-03). |
| `Vorlage`, `BuchungsArt`, `Saison` «enumeration» | feste Wertebereiche, im Code als Union-Typen (`'standard' \| 'oel' \| …`) |

| Beziehung | Multiplizität | Bedeutung |
|---|---|---|
| Kategorie „ordnet ein“ Teil | 1 zu 0..* | Jedes Teil gehört zu genau einer Kategorie; eine Kategorie kann leer sein. |
| Buchung „verändert Bestand“ von Teil | 0..* zu 0..1 | Ein Teil hat beliebig viele Buchungen. Nach dem Löschen des Teils bleibt die Buchung ohne Teil erhalten (`teil_id` ist dann leer). |
| Buchung „storniert“ Buchung | 0..1 zu 0..1 | Eine Storno-Buchung verweist über `storno_von` auf die rückgängig gemachte Buchung; jede Buchung lässt sich höchstens einmal stornieren (UC-02). |

**Assoziation und ID-Attribut:** Im Code sind die Assoziationen über ID-Attribute umgesetzt (`kategorie_id`, `teil_id`, `storno_von`), nicht über Objektverweise. Die Attribute sind im Diagramm aufgeführt, damit es dem Code entspricht. Die Assoziationen zeigen zusätzlich die fachliche Bedeutung und die Multiplizitäten.

**Keine Aggregation oder Komposition:** Zwischen Kategorie und Teil liegt keine Teil-Ganzes-Beziehung mit gemeinsamem Lebenszyklus vor, weil eine Kategorie mit Teilen nicht gelöscht werden kann (US-04). Zwischen Teil und Buchung gilt das ebenfalls nicht, denn Buchungen überleben das Löschen des Teils. Deshalb sind beide Beziehungen einfache Assoziationen.

## 4 Bewusst nicht im Diagramm

| Element | Grund |
|---|---|
| `util.ts` | Querschnittliche Hilfsfunktionen (Formatierung, Suche, Status), die fast jedes Modul nutzt. Sie würden das Diagramm mit Abhängigkeiten überladen. |
| `ui/layout.ts`, `ui/theme.ts`, `styles.css` | reine Darstellung (Kopfzeile, Navigation, helle und dunkle Darstellung) ohne Bezug zum Datenfluss |
| `config.ts`, `supabase.ts` | Konfiguration und Erzeugung des Supabase-Clients. Im Diagramm vertreten durch `SupabaseClient`. |
| Darstellungsfunktionen der Seiten (`renderTreffer`, `renderAuswertung` …) | Interna, die nur das HTML der Seite erzeugen |
| Hilfstypen (`BuchungsFilter`, `TeilEingabe`, `FrageOptionen`, `Tabelle`) | erscheinen nur als Parametertypen |
| `backup.ts` | Wird im Programm nirgends aufgerufen. Als technische Schuld für v0.9 vermerkt (siehe `docs/architecture/architekturstil.md`). |

## 5 Auffälligkeiten für die Bewertung des Entwurfs

Beim Erstellen des Diagramms fallen Punkte auf, die in `entwurfsprinzipien.md` gegen die Designprinzipien bewertet werden:
- Das Interface `Backend` enthält noch die Operationen der früheren Anmeldung (`aktuelleEmail`, `anmelden`, `abmelden`, `beiAbmeldung`). Ebenso hat `Store` noch das Attribut `benutzerEmail`. Die Anwendung läuft seit dem 02.11.2026 ohne Anmeldung (ADR-006), sodass diese Elemente nicht mehr genutzt werden.
- Vier Seiten greifen direkt auf `Backend` zu statt über `Store` oder `buchung`.
- `Store` legt `kategorien` und `teile` öffentlich offen. Seiten können die Listen deshalb lesen und theoretisch auch verändern.
