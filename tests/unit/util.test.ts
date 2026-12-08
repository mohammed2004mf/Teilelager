/** Unit-Tests der reinen Funktionen in `src/util.ts`. Testorakel sind die Akzeptanzkriterien. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  datum,
  delta,
  esc,
  fehlerText,
  ganzzahl,
  leerZuNull,
  passtZuSuche,
  reifenGroesse,
  status,
  statusText,
  teilInfo,
  wann,
  zahl,
  zahlOderNull,
  zeit,
  zollPasst,
} from '../../src/util';
import { kategorie, teil } from '../hilfen';

describe('UT-01 Bestandsstatus (US-09, US-11)', () => {
  // Äquivalenzklassen: im Minus (< 0), leer (= 0), vorhanden (> 0); Grenzwerte -1, 0, 1
  it.each([
    [-1, 'minus', 'Im Minus – prüfen'],
    [0, 'leer', 'Leer'],
    [1, 'ok', 'Stück'],
  ])('Bestand %i', (bestand, erwarteterStatus, erwarteterText) => {
    expect(status(bestand)).toBe(erwarteterStatus);
    expect(statusText(bestand, 'Stück')).toBe(erwarteterText);
  });
});

describe('UT-02 Zahlen und Änderungen', () => {
  it('verwendet deutsches Format und das Minuszeichen', () => {
    expect(zahl(1234)).toBe('1.234');
    expect(zahl(0)).toBe('0');
    expect(zahl(-3)).toBe('−3');
  });

  it('zeigt bei Änderungen das Vorzeichen', () => {
    expect(delta(20)).toBe('+20');
    expect(delta(-1)).toBe('−1');
    expect(delta(0)).toBe('0');
  });
});

describe('UT-03 Reifengröße (US-07, US-08)', () => {
  const reifen = (breite: number | null, hoehe: number | null, zoll: string | null, index: string | null = null) =>
    reifenGroesse({ breite, hoehe, zoll, reifen_index: index });

  it('baut die übliche Schreibweise mit und ohne Index', () => {
    expect(reifen(205, 55, '16')).toBe('205/55 R16');
    expect(reifen(205, 55, '16', '91V')).toBe('205/55 R16 91V');
  });

  it('stellt bei Zoll-Angaben mit Buchstaben kein weiteres R voran', () => {
    expect(reifen(215, 65, 'r16c')).toBe('215/65 R16C');
    expect(reifen(225, 45, 'ZR17')).toBe('225/45 ZR17');
  });

  it('schreibt Dezimalstellen mit Komma und entfernt ,0', () => {
    expect(reifen(205, 55, '16.5')).toBe('205/55 R16,5');
    expect(reifen(205, 55, '16.0')).toBe('205/55 R16');
  });

  it('ergibt ohne Maße einen leeren Text und markiert fehlende Teile', () => {
    expect(reifen(null, null, null)).toBe('');
    expect(reifen(205, null, null)).toBe('205/? R?');
    expect(reifen(null, 55, '16')).toBe('?/55 R16');
  });
});

describe('UT-04 Zoll-Filter (US-08)', () => {
  it.each(['16', 'R16', 'ZR16', 'R16C'])('Filter „16“ findet %s', (zoll) => {
    expect(zollPasst(zoll, '16')).toBe(true);
  });

  it('trennt benachbarte Größen und sucht mit Buchstaben als Text', () => {
    expect(zollPasst('16,5', '16')).toBe(false);
    expect(zollPasst('17', '16')).toBe(false);
    expect(zollPasst('ZR17', 'zr')).toBe(true);
    expect(zollPasst('R17', 'zr')).toBe(false);
  });

  it('lässt bei leerem Filter alle Teile durch, ein Teil ohne Zoll passt sonst nicht', () => {
    expect(zollPasst(null, '')).toBe(true);
    expect(zollPasst(null, '16')).toBe(false);
  });
});

describe('UT-05 Suche (US-07)', () => {
  const filter = teil({
    bezeichnung: 'Öl-Filter',
    artikelnummer: 'W 712/95',
    fahrzeuge: 'Golf 7',
  });
  const reifen = teil({ bezeichnung: 'Sommerreifen', breite: 205, hoehe: 55, zoll: '16' });

  it.each([
    ['Bezeichnung', 'filter'],
    ['Artikelnummer', '712/95'],
    ['Fahrzeug', 'golf'],
    ['Kategoriename', 'sonstiges'],
  ])('findet nach %s', (_feld, suche) => {
    expect(passtZuSuche(filter, kategorie(), suche)).toBe(true);
  });

  it('findet nach Reifengröße', () => {
    expect(passtZuSuche(reifen, kategorie('reifen', 'Reifen'), '205/55')).toBe(true);
  });

  it('ignoriert Groß-/Kleinschreibung, Umlautpunkte, Leerzeichen und Bindestriche', () => {
    expect(passtZuSuche(filter, undefined, 'ÖLFILTER')).toBe(true);
    expect(passtZuSuche(filter, undefined, 'olfilter')).toBe(true);
    expect(passtZuSuche(filter, undefined, 'w712')).toBe(true);
  });

  // Schleife über die Suchwörter: 0, 1 und 2 Wörter
  it('verlangt jedes Wort der Suche', () => {
    expect(passtZuSuche(filter, undefined, '   ')).toBe(true);
    expect(passtZuSuche(filter, undefined, 'golf filter')).toBe(true);
    expect(passtZuSuche(filter, undefined, 'golf bremse')).toBe(false);
  });
});

describe('UT-06 Zusatzzeile je Vorlage (US-04)', () => {
  const alles = teil({
    artikelnummer: 'A1',
    viskositaet: '5W-30',
    freigabe: 'VW 504',
    gebinde: '5 l',
    hersteller: 'Mann',
    breite: 205,
    hoehe: 55,
    zoll: '16',
    saison: 'Sommer',
    dot: '2325',
    fahrzeuge: 'Golf',
  });

  it.each([
    ['oel', 'Art.-Nr. A1 · 5W-30 · VW 504 · 5 l · Golf'],
    ['filter', 'Art.-Nr. A1 · Mann · Golf'],
    ['reifen', 'Art.-Nr. A1 · 205/55 R16 · Sommer · DOT 2325 · Golf'],
    ['standard', 'Art.-Nr. A1 · Golf'],
  ] as const)('Vorlage %s', (vorlage, erwartet) => {
    expect(teilInfo(alles, kategorie(vorlage))).toBe(erwartet);
  });

  it.each(['oel', 'filter', 'reifen'] as const)('lässt fehlende Angaben weg (%s)', (vorlage) => {
    expect(teilInfo(teil(), kategorie(vorlage))).toBe('');
  });
});

describe('UT-07 Formularfelder (US-01)', () => {
  it('macht leere Texte zu null und kürzt Leerzeichen', () => {
    expect(leerZuNull('  Regal 3 ')).toBe('Regal 3');
    expect(leerZuNull('   ')).toBeNull();
    expect(leerZuNull(null)).toBeNull();
  });

  it('liest Zahlen mit Komma, ungültige Eingaben ergeben null', () => {
    expect(zahlOderNull('16,5')).toBe(16.5);
    expect(zahlOderNull('0')).toBe(0);
    expect(zahlOderNull('')).toBeNull();
    expect(zahlOderNull('abc')).toBeNull();
    expect(zahlOderNull(null)).toBeNull();
  });

  it('liest ganze Zahlen und nutzt sonst den Ersatzwert', () => {
    expect(ganzzahl('7')).toBe(7);
    expect(ganzzahl('abc', 1)).toBe(1);
    expect(ganzzahl(null)).toBe(0);
    expect(ganzzahl(undefined, 3)).toBe(3);
  });
});

describe('UT-08 HTML-Maskierung (NFR-08)', () => {
  it('maskiert alle Zeichen mit Bedeutung in HTML', () => {
    expect(esc(`<a href="x" title='y'>&</a>`)).toBe('&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
    expect(esc(null)).toBe('');
    expect(esc(undefined)).toBe('');
    expect(esc(5)).toBe('5');
  });
});

describe('UT-09 Fehlermeldungen (NFR-04)', () => {
  it.each([
    [{ code: '23503', message: 'x' }, 'Das geht nicht: Es hängen noch Teile oder Buchungen daran.'],
    [{ code: '23505', message: 'x' }, 'Diesen Namen gibt es schon.'],
    [new Error('Failed to fetch'), 'Keine Verbindung zum Server. Ist das Internet da?'],
    [new Error('JWT expired'), 'Die Anmeldung ist abgelaufen. Bitte neu anmelden.'],
    [new Error('Invalid login credentials'), 'Passwort falsch.'],
    [new Error('Teil nicht gefunden'), 'Teil nicht gefunden'],
    ['Text', 'Text'],
    [{ message: '' }, 'Unbekannter Fehler'],
  ])('übersetzt %o', (fehler, erwartet) => {
    expect(fehlerText(fehler)).toBe(erwartet);
  });
});

describe('UT-10 Datum und Uhrzeit (US-10, US-13)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const iso = (tag: number) => new Date(2026, 11, tag, 14, 40).toISOString();

  it('formatiert Datum und Uhrzeit deutsch', () => {
    expect(datum(iso(5))).toBe('05.12.2026');
    expect(zeit(iso(5))).toBe('14:40');
  });

  it('nennt heute und gestern beim Namen, sonst Wochentag und Datum', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8, 18, 0));
    expect(wann(iso(8))).toBe('Heute 14:40');
    expect(wann(iso(7))).toBe('Gestern 14:40');
    expect(wann(iso(4))).toBe('Fr., 04.12. 14:40');
  });
});
