/**
 * Modul: src/util.ts
 *
 * Querschnittliche Hilfsfunktionen: HTML-Maskierung, Zahlen- und Datumsformat,
 * Suche, Bestandsstatus, Auswertung von Formularfeldern und Fehlermeldungen.
 *
 * Das Modul hat geringe Kohäsion und soll aufgeteilt werden (V-2 in
 * `docs/design/entwurfsprinzipien.md`).
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import type { Kategorie, Teil } from './types';

/**
 * Maskiert einen Wert für das Einsetzen in HTML (Schutz vor eingeschleustem HTML).
 * @param wert Beliebiger Wert; `null` und `undefined` ergeben einen leeren Text.
 */
export function esc(wert: unknown): string {
  if (wert === null || wert === undefined) return '';
  return String(wert)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Formatiert eine Zahl deutsch, mit echtem Minuszeichen (−) statt Bindestrich. */
export function zahl(menge: number): string {
  return menge < 0 ? `−${Math.abs(menge).toLocaleString('de-DE')}` : menge.toLocaleString('de-DE');
}

/** Formatiert eine Änderung mit Vorzeichen, zum Beispiel „+20“ oder „−1“. */
export function delta(menge: number): string {
  return menge > 0 ? `+${menge.toLocaleString('de-DE')}` : zahl(menge);
}

/**
 * Baut die übliche Reifengröße, zum Beispiel „205/55 R16 91V“.
 *
 * Beginnt der Zoll-Wert mit einem Buchstaben (R16C, ZR17), wird kein weiteres „R“ vorangestellt.
 */
export function reifenGroesse(teil: Pick<Teil, 'breite' | 'hoehe' | 'zoll' | 'reifen_index'>): string {
  if (!teil.breite && !teil.hoehe && !teil.zoll) return '';
  // Zoll ist Freitext (z. B. 16, 16,5, R16C, ZR17). Beginnt er mit einem Buchstaben, kein zusätzliches „R“.
  const zoll =
    teil.zoll !== null && teil.zoll !== undefined ? String(teil.zoll).trim().replace('.', ',').replace(/,0$/, '') : '';
  const zollTeil = /^[a-z]/i.test(zoll) ? zoll.toUpperCase() : `R${zoll.toUpperCase() || '?'}`;
  const basis = `${teil.breite ?? '?'}/${teil.hoehe ?? '?'} ${zollTeil}`;
  return teil.reifen_index ? `${basis} ${teil.reifen_index}` : basis;
}

/**
 * Prüft den Zoll-Filter der Lagerliste.
 *
 * @param zoll Zoll-Angabe des Teils.
 * @param filter Eingabe des Benutzers. Nur Ziffern: „16“ findet 16, R16, ZR16 und R16C. Mit Buchstaben: Textsuche.
 * @returns `true`, wenn das Teil zum Filter passt oder der Filter leer ist.
 */
export function zollPasst(zoll: string | number | null | undefined, filter: string): boolean {
  const norm = (text: string) =>
    text
      .toUpperCase()
      .replace(/\s/g, '')
      .replace(',', '.')
      .replace(/\.0(?!\d)/, '');
  const wert = norm(String(zoll ?? ''));
  const suche = norm(filter);
  if (suche === '') return true;
  if (/^\d+(\.\d+)?$/.test(suche)) return wert.match(/\d+(\.\d+)?/)?.[0] === suche;
  return wert.includes(suche);
}

/** Kurze Zusatzzeile unter dem Namen eines Teils, je nach Vorlage der Kategorie (zum Beispiel Viskosität bei Öl). */
export function teilInfo(teil: Teil, kat: Kategorie | undefined): string {
  const teile: string[] = [];
  if (teil.artikelnummer) teile.push(`Art.-Nr. ${teil.artikelnummer}`);
  switch (kat?.vorlage) {
    case 'oel':
      if (teil.viskositaet) teile.push(teil.viskositaet);
      if (teil.freigabe) teile.push(teil.freigabe);
      if (teil.gebinde) teile.push(teil.gebinde);
      break;
    case 'filter':
      if (teil.hersteller) teile.push(teil.hersteller);
      break;
    case 'reifen': {
      const gruppe = reifenGroesse(teil);
      if (gruppe) teile.push(gruppe);
      if (teil.saison) teile.push(teil.saison);
      if (teil.dot) teile.push(`DOT ${teil.dot}`);
      break;
    }
    default:
      break;
  }
  if (teil.fahrzeuge) teile.push(teil.fahrzeuge);
  return teile.join(' · ');
}

/**
 * Macht Text für die Suche vergleichbar: Kleinbuchstaben ohne Akzente und Umlautpunkte.
 *
 * @param text Beliebiger Text.
 */
function normalisiere(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
}

/**
 * Prüft, ob ein Teil zur Suche passt.
 *
 * Jedes Wort der Suche muss in einem der Felder vorkommen; Groß- und
 * Kleinschreibung, Leerzeichen und Bindestriche werden ignoriert, damit
 * „ölfilter“ auch „Öl-Filter“ findet.
 */
export function passtZuSuche(teil: Teil, kat: Kategorie | undefined, suche: string): boolean {
  const woerter = normalisiere(suche).split(/\s+/).filter(Boolean);
  if (woerter.length === 0) return true;
  const heuhaufen = normalisiere(
    [
      teil.bezeichnung,
      teil.artikelnummer,
      teil.ean,
      teil.lieferant,
      teil.lagerort,
      teil.fahrzeuge,
      teil.viskositaet,
      teil.freigabe,
      teil.gebinde,
      teil.hersteller,
      teil.marke,
      teil.saison,
      teil.dot,
      reifenGroesse(teil),
      kat?.name,
    ]
      .filter(Boolean)
      .join(' '),
  );
  // "ölfilter" soll auch "Öl-Filter" finden: Leerzeichen/Bindestriche zusätzlich ignorieren
  const kompakt = heuhaufen.replace(/[\s\-/]/g, '');
  return woerter.every((wort) => heuhaufen.includes(wort) || kompakt.includes(wort.replace(/[\s\-/]/g, '')));
}

/** Ampel für den Bestand: vorhanden, leer oder im Minus. */
export type Status = 'ok' | 'leer' | 'minus';

/** Ordnet einen Bestand einer Ampelstufe zu. */
export function status(bestand: number): Status {
  if (bestand < 0) return 'minus';
  if (bestand === 0) return 'leer';
  return 'ok';
}

/**
 * Text unter der Bestandszahl.
 * @returns „Im Minus – prüfen“, „Leer“ oder die Einheit des Teils.
 */
export function statusText(bestand: number, einheit: string): string {
  const bestandStatus = status(bestand);
  if (bestandStatus === 'minus') return 'Im Minus – prüfen';
  if (bestandStatus === 'leer') return 'Leer';
  return einheit;
}

/** Uhrzeit eines ISO-Zeitstempels, zum Beispiel „14:40“. */
export function zeit(iso: string): string {
  return new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

/** Datum eines ISO-Zeitstempels, zum Beispiel „05.12.2026“. */
export function datum(iso: string): string {
  return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Kurze Zeitangabe für Listen: „Heute 14:40“, „Gestern 09:12“ oder „Mo, 05.10. 11:00“. */
export function wann(iso: string): string {
  const zeitpunkt = new Date(iso);
  const heute = new Date();
  const gestern = new Date();
  gestern.setDate(heute.getDate() - 1);
  const gleich = (erster: Date, zweiter: Date) => erster.toDateString() === zweiter.toDateString();
  if (gleich(zeitpunkt, heute)) return `Heute ${zeit(iso)}`;
  if (gleich(zeitpunkt, gestern)) return `Gestern ${zeit(iso)}`;
  const tag = zeitpunkt.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return `${tag} ${zeit(iso)}`;
}

/** Liest ein Textfeld aus einem Formular; leere Eingaben werden zu `null`, damit die Datenbank sie als „nicht angegeben“ speichert. */
export function leerZuNull(eingabe: FormDataEntryValue | null): string | null {
  const text = typeof eingabe === 'string' ? eingabe.trim() : '';
  return text === '' ? null : text;
}

/**
 * Liest ein Zahlenfeld aus einem Formular; Komma wird als Dezimaltrenner akzeptiert.
 * @returns Die Zahl oder `null` bei leerer oder ungültiger Eingabe.
 */
export function zahlOderNull(eingabe: FormDataEntryValue | null): number | null {
  const text = typeof eingabe === 'string' ? eingabe.trim().replace(',', '.') : '';
  if (text === '') return null;
  const wert = Number(text);
  return Number.isFinite(wert) ? wert : null;
}

/**
 * Wandelt einen Text in eine ganze Zahl.
 * @param fallback Ergebnis bei ungültiger Eingabe.
 */
export function ganzzahl(eingabe: string | null | undefined, fallback = 0): number {
  const wert = parseInt(String(eingabe ?? '').trim(), 10);
  return Number.isFinite(wert) ? wert : fallback;
}

/**
 * Übersetzt Fehler von Supabase oder Netz in eine Meldung für den Inhaber.
 *
 * Die Codes 23503 und 23505 sind Fehlercodes von PostgreSQL für verletzte
 * Fremdschlüssel bzw. doppelte Werte.
 */
export function fehlerText(fehler: unknown): string {
  const msg =
    typeof fehler === 'object' && fehler !== null && 'message' in fehler
      ? String((fehler as { message: unknown }).message)
      : String(fehler);
  const code =
    typeof fehler === 'object' && fehler !== null && 'code' in fehler ? String((fehler as { code: unknown }).code) : '';
  if (code === '23503') return 'Das geht nicht: Es hängen noch Teile oder Buchungen daran.';
  if (code === '23505') return 'Diesen Namen gibt es schon.';
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'Keine Verbindung zum Server. Ist das Internet da?';
  if (/JWT|not authenticated|Nicht angemeldet/i.test(msg)) return 'Die Anmeldung ist abgelaufen. Bitte neu anmelden.';
  if (/Invalid login credentials/i.test(msg)) return 'Passwort falsch.';
  return msg || 'Unbekannter Fehler';
}

/** SVG-Symbole, die an mehreren Stellen gebraucht werden. */
export const ICON = {
  logo: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  suche:
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  download:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
  warnung:
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 21h20L12 3z"/><path d="M12 10v5"/><path d="M12 18h.01"/></svg>',
};
