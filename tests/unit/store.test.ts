/** Komponententests des Datenstands (`Store`) mit dem Demo-Backend. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { neuesLager } from '../hilfen';

/** Länger als die Bündelungszeit des Stores von 150 ms. */
const NACH_DEM_BUENDELN_MS = 300;
const warte = (ms: number) => new Promise((weiter) => setTimeout(weiter, ms));

describe('UT-16 Datenstand', () => {
  it('lädt Teile und Kategorien und findet sie über die Nummer', async () => {
    const { store, id } = await neuesLager(5);
    expect(store.teil(id)?.bestand).toBe(5);
    expect(store.kategorie(1)?.name).toBe('Öle & Flüssigkeiten');
    expect(store.teil(9999)).toBeUndefined();
  });

  it('übernimmt den Bestand einer eigenen Buchung sofort und meldet das den Hörern', async () => {
    const { backend, store, id } = await neuesLager(5);
    const hoerer = vi.fn();
    const abmelden = store.abonnieren(hoerer);
    store.uebernehmeBuchung(await backend.buchen(id, 'verkauf', 2));
    expect(store.teil(id)?.bestand).toBe(3);
    expect(hoerer).toHaveBeenCalledWith('buchungen');

    abmelden();
    hoerer.mockClear();
    store.melde('teile');
    expect(hoerer).not.toHaveBeenCalled();
  });

  it('ignoriert fehlende Buchungen und Buchungen ohne Teil', async () => {
    const { backend, store, id } = await neuesLager(5);
    const hoerer = vi.fn();
    store.abonnieren(hoerer);
    const verkauf = await backend.buchen(id, 'verkauf', 1);
    store.uebernehmeBuchung(null);
    store.uebernehmeBuchung({ ...verkauf, teil_id: null });
    store.uebernehmeBuchung({ ...verkauf, bestand_nachher: null });
    expect(hoerer).not.toHaveBeenCalled();
  });
});

describe('UT-17 Live-Aktualisierung (NFR-01)', () => {
  let beenden = () => {};
  afterEach(() => {
    beenden();
    vi.restoreAllMocks();
  });

  it('bündelt schnelle Meldungen zu einem Nachladen', async () => {
    const { backend, store, id } = await neuesLager(5);
    const hoerer = vi.fn();
    store.abonnieren(hoerer);
    store.starteLive();
    beenden = () => store.stoppeLive();
    await backend.buchen(id, 'zugang', 1);
    await backend.buchen(id, 'zugang', 1);
    await warte(NACH_DEM_BUENDELN_MS);
    expect(hoerer).toHaveBeenCalledTimes(1);
    expect(store.teil(id)?.bestand).toBe(7);
  });

  it('lädt nach Rückkehr der Verbindung alles neu, nach dem Beenden nicht mehr', async () => {
    const { store } = await neuesLager();
    const hoerer = vi.fn();
    store.abonnieren(hoerer);
    store.starteLive();
    beenden = () => store.stoppeLive();
    window.dispatchEvent(new Event('online'));
    await warte(NACH_DEM_BUENDELN_MS);
    expect(hoerer.mock.calls.map(([tabelle]) => tabelle).sort()).toEqual(['buchungen', 'kategorien', 'teile']);

    store.stoppeLive();
    hoerer.mockClear();
    window.dispatchEvent(new Event('online'));
    await warte(NACH_DEM_BUENDELN_MS);
    expect(hoerer).not.toHaveBeenCalled();
  });

  it('übersteht einen Fehler beim Nachladen', async () => {
    const { backend, store } = await neuesLager();
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(backend, 'teile').mockRejectedValue(new Error('Netz weg'));
    store.starteLive();
    beenden = () => store.stoppeLive();
    window.dispatchEvent(new Event('online'));
    await warte(NACH_DEM_BUENDELN_MS);
    expect(warnung).toHaveBeenCalled();
  });
});
