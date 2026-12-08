/**
 * Unit-Tests des Buchungsablaufs. Rückfrage und Meldung sind durch Testdoubles ersetzt.
 * Äquivalenzklassen nach dem Testkonzept: 1.1 Menge ≥ 1, 1.a Menge ≤ 0,
 * 2.1 Menge ≤ Bestand, 2.2 Menge > Bestand.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { neuesLager } from '../hilfen';

const frage = vi.fn<() => Promise<boolean>>();
const toast = vi.fn();
vi.mock('../../src/ui/modal', () => ({ frage }));
vi.mock('../../src/ui/toast', () => ({ toast }));

const BESTAND = 5;

beforeEach(() => {
  frage.mockReset();
  toast.mockReset();
});

describe('UT-18 Verkauf erfassen (US-10, US-11)', () => {
  it.each([0, -1])('ignoriert die Menge %i (Klasse 1.a)', async (menge) => {
    const { buchung, aktuell } = await neuesLager(BESTAND);
    expect(await buchung.verkaufen(await aktuell(), menge)).toBeNull();
    expect((await aktuell()).bestand).toBe(BESTAND);
    expect(frage).not.toHaveBeenCalled();
  });

  // Grenzwerte 1 und Bestand sowie der Repräsentant 2 (Klassen 1.1 und 2.1)
  it.each([1, 2, BESTAND])('bucht Menge %i ohne Rückfrage', async (menge) => {
    const { buchung, aktuell, store, id } = await neuesLager(BESTAND);
    await buchung.verkaufen(await aktuell(), menge);
    expect((await aktuell()).bestand).toBe(BESTAND - menge);
    expect(store.teil(id)?.bestand).toBe(BESTAND - menge);
    expect(frage).not.toHaveBeenCalled();
  });

  // Grenzwert Bestand + 1 und Repräsentant 7 (Klasse 2.2)
  it.each([BESTAND + 1, 7])('fragt bei Menge %i nach und bucht nach Bestätigung ins Minus', async (menge) => {
    frage.mockResolvedValue(true);
    const { buchung, aktuell } = await neuesLager(BESTAND);
    await buchung.verkaufen(await aktuell(), menge);
    expect(frage).toHaveBeenCalledOnce();
    expect((await aktuell()).bestand).toBe(BESTAND - menge);
  });

  it('bucht nichts, wenn die Rückfrage abgelehnt wird', async () => {
    frage.mockResolvedValue(false);
    const { buchung, aktuell } = await neuesLager(BESTAND);
    expect(await buchung.verkaufen(await aktuell(), BESTAND + 1)).toBeNull();
    expect((await aktuell()).bestand).toBe(BESTAND);
  });

  it('meldet einen Fehler des Backends', async () => {
    const { buchung, backend, aktuell } = await neuesLager(BESTAND);
    const teil = await aktuell();
    await backend.teilLoeschen(teil.id);
    expect(await buchung.verkaufen(teil, 1)).toBeNull();
    expect(toast).toHaveBeenCalledWith('Teil nicht gefunden', { fehler: true });
  });
});

describe('UT-19 Zugang (US-05)', () => {
  it('erhöht den Bestand ab Menge 1 und ignoriert Menge 0', async () => {
    const { buchung, aktuell } = await neuesLager(BESTAND);
    expect(await buchung.zugang(await aktuell(), 0)).toBeNull();
    await buchung.zugang(await aktuell(), 1);
    expect((await aktuell()).bestand).toBe(BESTAND + 1);
  });

  it('meldet einen Fehler des Backends', async () => {
    const { buchung, backend, aktuell } = await neuesLager(BESTAND);
    const teil = await aktuell();
    await backend.teilLoeschen(teil.id);
    expect(await buchung.zugang(teil, 1)).toBeNull();
    expect(toast).toHaveBeenCalledWith('Teil nicht gefunden', { fehler: true });
  });
});

describe('UT-20 Storno mit Bestätigung (US-12)', () => {
  it('macht nur nach Bestätigung rückgängig', async () => {
    const { buchung, backend, aktuell, id } = await neuesLager(BESTAND);
    const verkauf = await backend.buchen(id, 'verkauf', 2);

    frage.mockResolvedValue(false);
    await buchung.stornierenMitMeldung(verkauf);
    expect((await aktuell()).bestand).toBe(BESTAND - 2);

    frage.mockResolvedValue(true);
    await buchung.stornierenMitMeldung(verkauf);
    expect((await aktuell()).bestand).toBe(BESTAND);
    expect(toast).toHaveBeenCalledWith('Rückgängig gemacht.');

    await buchung.stornierenMitMeldung(verkauf);
    expect(toast).toHaveBeenLastCalledWith('Diese Buchung wurde schon rückgängig gemacht', { fehler: true });
  });
});
