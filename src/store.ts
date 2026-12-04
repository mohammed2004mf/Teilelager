/**
 * Modul: src/store.ts
 *
 * Gemeinsamer Datenstand im Browser (Observer-Muster).
 *
 * Der Store hält Kategorien und Teile, lädt sie über `backend` nach und
 * benachrichtigt angemeldete Hörer bei jeder Änderung. `main.ts` meldet sich
 * als Hörer an und zeichnet daraufhin die aktuelle Seite neu.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { backend, type Tabelle } from './backend';
import type { Buchung, Kategorie, Teil } from './types';

/** Mehrere Live-Meldungen kurz hintereinander (etwa bei einer Buchung) werden zu einem Nachladen gebündelt. */
const NACHLADEN_VERZOEGERUNG_MS = 150;

/** Funktion, die bei einer Änderung mit der betroffenen Tabelle aufgerufen wird. */
type Hoerer = (tabelle: Tabelle) => void;

/** Datenstand mit Benachrichtigung. Es gibt genau eine Instanz, `store`. */
class Store {
  kategorien: Kategorie[] = [];
  teile: Teil[] = [];
  benutzerEmail: string | null = null;

  private hoerer = new Set<Hoerer>();
  private stopLive: (() => void) | null = null;
  private timer: Partial<Record<Tabelle, number>> = {};

  /** Lädt Kategorien und Teile vollständig neu, ohne Hörer zu benachrichtigen. */
  async laden(): Promise<void> {
    const [kategorien, teile] = await Promise.all([backend.kategorien(), backend.teile()]);
    this.kategorien = kategorien;
    this.teile = teile;
  }

  /**
   * Startet die Live-Aktualisierung über `backend.aufAenderungen`.
   *
   * Kommt der Tab wieder in den Vordergrund oder ist das Netz zurück, wird alles
   * neu geladen, weil in dieser Zeit Meldungen verloren gegangen sein können.
   */
  starteLive(): void {
    this.stopLive?.();
    this.stopLive = backend.aufAenderungen((tabelle) => this.planeNachladen(tabelle));
    // Wenn der Tab wieder sichtbar wird oder das Internet zurück ist: alles neu laden
    document.addEventListener('visibilitychange', this.beiSichtbar);
    window.addEventListener('online', this.beiSichtbar);
  }

  /** Beendet die Live-Aktualisierung und entfernt die Ereignis-Hörer. */
  stoppeLive(): void {
    this.stopLive?.();
    this.stopLive = null;
    document.removeEventListener('visibilitychange', this.beiSichtbar);
    window.removeEventListener('online', this.beiSichtbar);
  }

  private beiSichtbar = () => {
    if (document.visibilityState === 'visible') {
      this.planeNachladen('kategorien');
      this.planeNachladen('teile');
      this.planeNachladen('buchungen');
    }
  };

  /**
   * Fasst schnelle Änderungsmeldungen zusammen.
   *
   * Eine Buchung meldet meist mehrere Tabellen kurz nacheinander. Erst wenn
   * 150 ms lang keine weitere Meldung kommt, wird einmal nachgeladen.
   */
  private planeNachladen(tabelle: Tabelle): void {
    window.clearTimeout(this.timer[tabelle]);
    this.timer[tabelle] = window.setTimeout(() => void this.nachladen(tabelle), NACHLADEN_VERZOEGERUNG_MS);
  }

  private async nachladen(tabelle: Tabelle): Promise<void> {
    try {
      if (tabelle === 'kategorien') this.kategorien = await backend.kategorien();
      if (tabelle === 'teile') this.teile = await backend.teile();
      if (tabelle === 'buchungen') {
        // Buchungen ändern auch den Bestand
        this.teile = await backend.teile();
      }
      this.melde(tabelle);
    } catch (fehler) {
      console.warn('Nachladen fehlgeschlagen', fehler);
    }
  }

  /**
   * Übernimmt den neuen Bestand aus einer eigenen Buchung sofort, ohne auf die Live-Meldung zu warten.
   *
   * @param buchung Buchung mit `bestand_nachher`; ohne Teilbezug oder ohne Bestand passiert nichts.
   */
  uebernehmeBuchung(buchung: Buchung | null): void {
    if (!buchung || buchung.teil_id === null || buchung.bestand_nachher === null) return;
    const teil = this.teile.find((kandidat) => kandidat.id === buchung.teil_id);
    if (teil) teil.bestand = buchung.bestand_nachher;
    this.melde('buchungen');
  }

  /**
   * Benachrichtigt alle Hörer über eine Änderung.
   * @param tabelle Betroffene Tabelle.
   */
  melde(tabelle: Tabelle): void {
    this.hoerer.forEach((hoerer) => {
      hoerer(tabelle);
    });
  }

  /**
   * Meldet einen Hörer an.
   * @returns Funktion, die den Hörer wieder abmeldet.
   */
  abonnieren(hoerer: Hoerer): () => void {
    this.hoerer.add(hoerer);
    return () => this.hoerer.delete(hoerer);
  }

  /**
   * Sucht eine Kategorie im Datenstand.
   * @returns Die Kategorie oder `undefined`.
   */
  kategorie(id: number): Kategorie | undefined {
    return this.kategorien.find((kategorie) => kategorie.id === id);
  }

  /**
   * Sucht ein Teil im Datenstand.
   * @returns Das Teil oder `undefined`, zum Beispiel wenn es gerade gelöscht wurde.
   */
  teil(id: number): Teil | undefined {
    return this.teile.find((teil) => teil.id === id);
  }
}

/** Die einzige Instanz des Datenstands. */
export const store = new Store();
