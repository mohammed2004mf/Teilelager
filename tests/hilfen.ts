/** Gemeinsame Testdaten und Hilfsfunktionen. */
import { vi } from 'vitest';
import type { Kategorie, Teil, TeilEingabe, Vorlage } from '../src/types';

/** Eingabe für ein neues Teil; nicht genannte Felder bleiben leer. */
export function eingabe(werte: Partial<TeilEingabe> = {}): TeilEingabe {
  return {
    kategorie_id: 1,
    bezeichnung: 'Testteil',
    artikelnummer: null,
    ean: null,
    lieferant: null,
    lagerort: null,
    fahrzeuge: null,
    einheit: 'Stück',
    viskositaet: null,
    freigabe: null,
    gebinde: null,
    hersteller: null,
    breite: null,
    hoehe: null,
    zoll: null,
    reifen_index: null,
    saison: null,
    marke: null,
    dot: null,
    ...werte,
  };
}

/** Vollständiges Teil für Tests reiner Funktionen. */
export function teil(werte: Partial<Teil> = {}): Teil {
  return { ...eingabe(), id: 1, bestand: 0, erstellt_am: '', geaendert_am: '', ...werte };
}

/** Kategorie mit gewünschter Vorlage. */
export function kategorie(vorlage: Vorlage = 'standard', name = 'Sonstiges'): Kategorie {
  return { id: 1, name, vorlage, sortierung: 10 };
}

/**
 * Lädt Backend, Store und Buchungsablauf neu, damit jeder Testfall seinen eigenen Datenstand hat,
 * und legt ein Teil mit dem gewünschten Bestand an.
 */
export async function neuesLager(bestand = 0) {
  vi.resetModules();
  const { backend } = await import('../src/backend');
  const { store } = await import('../src/store');
  const buchung = await import('../src/ui/buchung');
  const angelegt = await backend.teilAnlegen(eingabe({ bezeichnung: 'Ölfilter W 712' }));
  if (bestand !== 0) await backend.korrigieren(angelegt.id, bestand);
  await store.laden();
  const aktuell = async () => {
    const gefunden = (await backend.teile()).find((kandidat) => kandidat.id === angelegt.id);
    if (!gefunden) throw new Error('Testteil fehlt');
    return gefunden;
  };
  return { backend, store, buchung, id: angelegt.id, aktuell };
}
