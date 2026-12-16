/**
 * Komponententests des Demo-Backends. Testorakel sind die Akzeptanzkriterien und die Regeln
 * der Datenbankfunktionen in `supabase/schema.sql`.
 */
import { describe, expect, it } from 'vitest';
import { eingabe, neuesLager } from '../hilfen';

describe('UT-11 Zugang und Verkauf (US-05, US-10)', () => {
  it('erhöht bei Zugang und senkt bei Verkauf den Bestand', async () => {
    const { backend, id, aktuell } = await neuesLager(5);
    await backend.buchen(id, 'zugang', 3);
    expect((await aktuell()).bestand).toBe(8);
    const verkauf = await backend.buchen(id, 'verkauf', 2);
    expect((await aktuell()).bestand).toBe(6);
    expect(verkauf).toMatchObject({ art: 'verkauf', menge: -2, bestand_nachher: 6 });
    expect(verkauf.erstellt_am).not.toBe('');
  });

  it('speichert nur Verkäufe im Verlauf', async () => {
    const { backend, id } = await neuesLager(5);
    await backend.buchen(id, 'zugang', 1);
    await backend.buchen(id, 'verkauf', 1);
    expect((await backend.buchungen({})).map((buchung) => buchung.art)).toEqual(['verkauf']);
  });

  // Grenzwerte der ungültigen Klasse „Menge ≤ 0“
  it.each([0, -1])('lehnt die Menge %i ab', async (menge) => {
    const { backend, id, aktuell } = await neuesLager(5);
    await expect(backend.buchen(id, 'verkauf', menge)).rejects.toThrow('größer als 0');
    expect((await aktuell()).bestand).toBe(5);
  });

  it('meldet ein unbekanntes Teil', async () => {
    const { backend } = await neuesLager();
    await expect(backend.buchen(9999, 'zugang', 1)).rejects.toThrow('Teil nicht gefunden');
  });
});

describe('UT-12 Bestand korrigieren (US-06)', () => {
  it('setzt den gezählten Bestand', async () => {
    const { backend, id, aktuell } = await neuesLager(5);
    const korrektur = await backend.korrigieren(id, 2);
    expect(korrektur).toMatchObject({ art: 'korrektur', menge: -3, bestand_nachher: 2, notiz: 'Korrektur' });
    expect((await aktuell()).bestand).toBe(2);
  });

  it('bucht nichts, wenn der Bestand schon stimmt', async () => {
    const { backend, id } = await neuesLager(5);
    expect(await backend.korrigieren(id, 5)).toBeNull();
  });
});

describe('UT-21 Menge wegnehmen (US-06, NFR-06)', () => {
  it('verringert den Bestand relativ und zählt nicht als Verkauf', async () => {
    const { backend, id, aktuell } = await neuesLager(10);
    const weggenommen = await backend.wegnehmen(id, 3);
    expect(weggenommen).toMatchObject({ art: 'korrektur', menge: -3, bestand_nachher: 7, notiz: 'Weggenommen' });
    expect((await aktuell()).bestand).toBe(7);
    expect(await backend.buchungen({})).toHaveLength(0);
  });

  it('verliert bei gleichzeitigem Wegnehmen keine Menge (Fehler #41)', async () => {
    const { backend, id, aktuell } = await neuesLager(10);
    await Promise.all([backend.wegnehmen(id, 1), backend.wegnehmen(id, 1)]);
    expect((await aktuell()).bestand).toBe(8);
  });

  it('lässt den Bestand ins Minus gehen', async () => {
    const { backend, id, aktuell } = await neuesLager(2);
    await backend.wegnehmen(id, 5);
    expect((await aktuell()).bestand).toBe(-3);
  });

  it.each([0, -1])('weist die Menge %i ab', async (menge) => {
    const { backend, id, aktuell } = await neuesLager(5);
    await expect(backend.wegnehmen(id, menge)).rejects.toThrow('Die Menge muss größer als 0 sein');
    expect((await aktuell()).bestand).toBe(5);
  });

  it('meldet ein unbekanntes Teil', async () => {
    const { backend } = await neuesLager(5);
    await expect(backend.wegnehmen(9999, 1)).rejects.toThrow('Teil nicht gefunden');
  });
});

describe('UT-13 Verkauf rückgängig machen (US-12)', () => {
  it('stellt den Bestand wieder her und kennzeichnet den Verkauf', async () => {
    const { backend, id, aktuell } = await neuesLager(10);
    const verkauf = await backend.buchen(id, 'verkauf', 3);
    const storno = await backend.stornieren(verkauf.id);
    expect((await aktuell()).bestand).toBe(10);
    expect(storno).toMatchObject({ art: 'storno', menge: 3, storno_von: verkauf.id });
    const verlauf = await backend.buchungen({});
    expect(verlauf.find((buchung) => buchung.id === verkauf.id)?.storniert).toBe(true);
  });

  it('erlaubt jeden Storno nur einmal und keinen Storno eines Stornos', async () => {
    const { backend, id, aktuell } = await neuesLager(10);
    const verkauf = await backend.buchen(id, 'verkauf', 3);
    const storno = await backend.stornieren(verkauf.id);
    await expect(backend.stornieren(verkauf.id)).rejects.toThrow('schon rückgängig');
    await expect(backend.stornieren(storno.id)).rejects.toThrow('Rückgängig-Buchung');
    await expect(backend.stornieren(9999)).rejects.toThrow('Buchung nicht gefunden');
    expect((await aktuell()).bestand).toBe(10);
  });

  it('dokumentiert den Storno auch für ein gelöschtes Teil', async () => {
    const { backend, id } = await neuesLager(10);
    const verkauf = await backend.buchen(id, 'verkauf', 1);
    await backend.teilLoeschen(id);
    const storno = await backend.stornieren(verkauf.id);
    expect(storno).toMatchObject({ teil_id: null, bestand_nachher: null });
    expect(await backend.teile()).toEqual([]);
  });
});

describe('UT-14 Teile und Kategorien (US-02, US-03, US-04)', () => {
  it('ändert Stammdaten, ohne den Bestand zu ändern', async () => {
    const { backend, id, aktuell } = await neuesLager(4);
    await backend.teilAendern(id, eingabe({ bezeichnung: 'Neu' }));
    expect(await aktuell()).toMatchObject({ bezeichnung: 'Neu', bestand: 4 });
  });

  it('verlangt eindeutige Kategorienamen, auch bei anderer Schreibweise', async () => {
    const { backend } = await neuesLager();
    await expect(backend.kategorieAnlegen('filter', 'standard')).rejects.toMatchObject({ code: '23505' });
    await expect(backend.kategorieUmbenennen(1, 'Reifen')).rejects.toMatchObject({ code: '23505' });
  });

  it('legt an, benennt um und löscht eine leere Kategorie', async () => {
    const { backend } = await neuesLager();
    await backend.kategorieAnlegen('Batterien', 'standard');
    const neu = (await backend.kategorien()).at(-1);
    expect(neu).toMatchObject({ name: 'Batterien', vorlage: 'standard' });
    await backend.kategorieUmbenennen(neu?.id ?? 0, 'Akkus');
    expect((await backend.kategorien()).at(-1)?.name).toBe('Akkus');
    await backend.kategorieLoeschen(neu?.id ?? 0);
    expect((await backend.kategorien()).map((kategorie) => kategorie.name)).not.toContain('Akkus');
  });

  it('löscht keine Kategorie mit Teilen', async () => {
    const { backend } = await neuesLager();
    await expect(backend.kategorieLoeschen(1)).rejects.toMatchObject({ code: '23503' });
  });
});

describe('UT-15 Verkäufe eines Zeitraums (US-13)', () => {
  it('filtert nach Art, Zeitraum, aktiven Buchungen und Anzahl', async () => {
    const { backend, id } = await neuesLager(10);
    const erster = await backend.buchen(id, 'verkauf', 1);
    const zweiter = await backend.buchen(id, 'verkauf', 2);
    await backend.stornieren(erster.id);

    const aktive = await backend.buchungen({ arten: ['verkauf'], nurAktive: true });
    expect(aktive.map((buchung) => buchung.id)).toEqual([zweiter.id]);
    expect(await backend.buchungen({ limit: 1 })).toHaveLength(1);

    // Grenzen: „von“ zählt zum Zeitraum, „bis“ nicht mehr
    const zeitpunkt = new Date(zweiter.erstellt_am);
    const ab = await backend.buchungen({ von: zeitpunkt });
    expect(ab.map((buchung) => buchung.id)).toContain(zweiter.id);
    const vorher = await backend.buchungen({ bis: zeitpunkt });
    expect(vorher.map((buchung) => buchung.id)).not.toContain(zweiter.id);
  });
});
