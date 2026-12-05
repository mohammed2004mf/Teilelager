/**
 * Modul: src/types.ts
 *
 * Fachliche Datentypen des Teilelagers.
 *
 * Die Typen spiegeln die Tabellen in `supabase/schema.sql`. Felder, die direkt
 * einer Datenbankspalte entsprechen, behalten deren snake_case-Namen, damit
 * Datenbank und Code ohne Umbenennung zusammenpassen.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

/** Vorlage einer Kategorie; sie bestimmt, welche Zusatzfelder ein Teil hat. */
export type Vorlage = 'standard' | 'oel' | 'filter' | 'reifen';

/** Saison eines Reifens. */
export type Saison = 'Sommer' | 'Winter' | 'Ganzjahr' | 'Wild';

/** Gruppe von Teilen, zum Beispiel „Motoröl“ oder „Reifen“. */
export interface Kategorie {
  id: number;
  name: string;
  vorlage: Vorlage;
  sortierung: number;
}

/**
 * Ein Lagerartikel.
 *
 * `bestand` ändert sich nur über die Datenbankfunktionen `buchen`, `korrigieren`
 * und `stornieren`; der Client schreibt ihn nie direkt. Die Felder unter
 * „Öl“, „Filter“ und „Reifen“ sind nur bei Teilen der passenden Vorlage gefüllt.
 */
export interface Teil {
  id: number;
  kategorie_id: number;
  bezeichnung: string;
  artikelnummer: string | null;
  ean: string | null;
  lieferant: string | null;
  lagerort: string | null;
  fahrzeuge: string | null;
  einheit: 'Stück' | 'Packung';
  bestand: number;
  viskositaet: string | null;
  freigabe: string | null;
  gebinde: string | null;
  hersteller: string | null;
  breite: number | null;
  hoehe: number | null;
  zoll: string | null;
  reifen_index: string | null;
  saison: Saison | null;
  marke: string | null;
  dot: string | null;
  erstellt_am: string;
  geaendert_am: string;
}

/** Felder, die beim Anlegen und Bearbeiten gesendet werden. Bestand und Zeitstempel setzt die Datenbank. */
export type TeilEingabe = Omit<Teil, 'id' | 'bestand' | 'erstellt_am' | 'geaendert_am'>;

/**
 * Art einer Bestandsänderung.
 *
 * Gespeichert werden nur `verkauf` und `storno`; `zugang` und `korrektur`
 * ändern den Bestand, ohne einen Eintrag in der Tabelle `buchungen` anzulegen.
 */
export type BuchungsArt = 'zugang' | 'verkauf' | 'korrektur' | 'storno';

/**
 * Ergebnis einer Bestandsänderung.
 *
 * Ein Verkauf hat eine negative `menge`. Eine Storno-Buchung verweist mit
 * `storno_von` auf den ursprünglichen Verkauf, der danach `storniert = true` hat.
 */
export interface Buchung {
  id: number;
  teil_id: number | null;
  teil_bezeichnung: string;
  kategorie_name: string | null;
  art: BuchungsArt;
  menge: number;
  bestand_nachher: number | null;
  person: string;
  notiz: string | null;
  storniert: boolean;
  storno_von: number | null;
  erstellt_am: string;
}

/** Vertrag jeder Seite. `main.ts` behandelt alle Seiten über diese Schnittstelle gleich. */
export interface View {
  /**
   * Baut die Seite einmal in `root` auf und registriert die Ereignisse.
   * @param root Container, in den die Seite gezeichnet wird.
   */
  mount(root: HTMLElement): void;
  /** Aktualisiert die Anzeige, nachdem sich der Datenstand geändert hat (auch durch ein anderes Gerät). */
  update(): void;
  /** Räumt beim Verlassen der Seite auf, zum Beispiel Zeitgeber. Optional. */
  unmount?(): void;
}
