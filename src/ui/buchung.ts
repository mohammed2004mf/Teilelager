/**
 * Modul: src/ui/buchung.ts
 *
 * Gemeinsamer Buchungsablauf für Verkauf, Zugang und Rückgängig.
 *
 * Alle Seiten buchen über dieses Modul. Prüfung der Menge, Rückfrage bei zu
 * wenig Bestand, Aufruf des Backends, Übernahme in den Datenstand und
 * Fehlermeldung stehen damit an einer Stelle (DRY). Außerdem liefert das Modul
 * die gemeinsame Darstellung einer Teilezeile mit den Knöpfen „−“ und „+“;
 * diese HTML-Bausteine sollen in ein eigenes Modul (V-1 in
 * `docs/design/entwurfsprinzipien.md`).
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { backend } from '../backend';
import { store } from '../store';
import type { Buchung, Teil } from '../types';
import { esc, fehlerText, ganzzahl, status, statusText, teilInfo, zahl } from '../util';
import { frage } from './modal';
import { toast } from './toast';

const ARTNAME: Record<string, string> = {
  zugang: 'Zugang',
  verkauf: 'Verkauf',
  korrektur: 'Korrektur',
  storno: 'Rückgängig',
};

/** Anzeigename einer Buchungsart. Eine Korrektur mit der Notiz „Anfangsbestand“ heißt so. */
export function artName(art: string, notiz?: string | null): string {
  if (art === 'korrektur' && notiz === 'Anfangsbestand') return 'Anfangsbestand';
  return ARTNAME[art] ?? art;
}

/**
 * Bestandszahl als farbiger Kasten mit Text darunter.
 * @param klein Kleinere Darstellung, zum Beispiel in Trefferlisten.
 */
export function bestandHtml(teil: Teil, klein = false): string {
  const bestandStatus = status(teil.bestand);
  return `<div class="bestand">
    <span class="bestand-zahl bestand-${bestandStatus}${klein ? ' bestand-klein' : ''}">${zahl(teil.bestand)}</span>
    <span class="bestand-text bestand-text-${bestandStatus}">${esc(statusText(teil.bestand, teil.einheit))}</span>
  </div>`;
}

/** Knöpfe „−“ (Verkauf) und „+“ (Zugang) mit Mengenfeld; die Klicks behandelt `verbindeBuchen`. */
export function buchenKnoepfeHtml(teil: Teil): string {
  return `<div class="buchen" data-teil-id="${teil.id}">
    <button type="button" class="btn-rund" data-buchen="verkauf" aria-label="${esc(teil.bezeichnung)} verkaufen" title="Verkaufen">−</button>
    <input type="number" class="menge" value="1" min="1" step="1" inputmode="numeric" aria-label="Menge für ${esc(teil.bezeichnung)}">
    <button type="button" class="btn-rund" data-buchen="zugang" aria-label="Zugang für ${esc(teil.bezeichnung)}" title="Zugang (Lieferung)">+</button>
  </div>`;
}

/**
 * Eine Zeile wie in der Lagerliste: Name, Lagerort, Bestand und Buchungsknöpfe.
 * @param optionen `kategorieZeigen`: Kategorie über dem Namen anzeigen.
 */
export function teilZeileHtml(teil: Teil, optionen: { kategorieZeigen?: boolean } = {}): string {
  const kat = store.kategorie(teil.kategorie_id);
  const info = teilInfo(teil, kat);
  return `<div class="teil-zeile teil-zeile-klickbar" data-bearbeiten="${teil.id}" title="Klicken zum Bearbeiten">
    <div class="teil-name">
      ${optionen.kategorieZeigen && kat ? `<div class="mini-label">${esc(kat.name)}</div>` : ''}
      ${teil.marke ? `<div class="teil-marke">${esc(teil.marke)}</div>` : ''}
      <a class="teil-titel" href="#/teil/${teil.id}" title="Teil bearbeiten">${esc(teil.bezeichnung)}</a>
      ${info ? `<div class="teil-info">${esc(info)}</div>` : ''}
    </div>
    <span class="teil-ort">${esc(teil.lagerort ?? '')}</span>
    ${bestandHtml(teil)}
    ${buchenKnoepfeHtml(teil)}
  </div>`;
}

/** Spaltenköpfe passend zu `teilZeileHtml`. */
export function teilZeilenKopfHtml(): string {
  return `<div class="teil-zeile teil-zeile-kopf" aria-hidden="true">
    <span>Teil</span><span>Lagerort</span><span class="zentriert">Bestand</span><span class="rechts">− Verkauf · + Zugang</span>
  </div>`;
}

/**
 * Bucht einen Verkauf (UC-01).
 *
 * Ist die Menge größer als der Bestand, fragt der Ablauf nach, ob trotzdem
 * verkauft werden soll; der Bestand darf ins Minus gehen, weil der Zähler im
 * Programm vom echten Regal abweichen kann.
 * @param teil Verkauftes Teil.
 * @param menge Stückzahl; Werte ≤ 0 werden ignoriert.
 * @returns Die Buchung, oder `null` bei Abbruch, ungültiger Menge oder Fehler (der Fehler wird als Meldung angezeigt).
 */
export async function verkaufen(teil: Teil, menge: number): Promise<Buchung | null> {
  if (menge <= 0) return null;
  if (menge > teil.bestand) {
    const istBestaetigt = await frage({
      titel: 'Nicht genug auf Lager',
      text: `Laut Programm ${teil.bestand === 1 ? 'ist' : 'sind'} nur <strong>${zahl(teil.bestand)} ${esc(teil.einheit)}</strong> von <strong>${esc(
        teil.bezeichnung,
      )}</strong> da. Trotzdem <strong>${menge} verkaufen</strong>?`,
      hinweis: `Der Bestand steht danach auf <strong class="text-rot">${zahl(teil.bestand - menge)}</strong>. Am besten danach nachzählen oder die fehlende Lieferung eintragen.`,
      ja: 'Trotzdem verkaufen',
      warnung: true,
    });
    if (!istBestaetigt) return null;
  }
  try {
    const buchung = await backend.buchen(teil.id, 'verkauf', menge);
    store.uebernehmeBuchung(buchung);
    // Keine Meldung beim Verkauf (gewünscht) – Rückgängig geht über die Verkaufsseite
    return buchung;
  } catch (fehler) {
    toast(fehlerText(fehler), { fehler: true });
    return null;
  }
}

/**
 * Bucht einen Zugang, zum Beispiel eine Lieferung (UC-03).
 *
 * @param menge Stückzahl; Werte ≤ 0 werden ignoriert.
 * @returns Die Buchung oder `null` bei ungültiger Menge oder Fehler.
 */
export async function zugang(teil: Teil, menge: number): Promise<Buchung | null> {
  if (menge <= 0) return null;
  try {
    const buchung = await backend.buchen(teil.id, 'zugang', menge);
    store.uebernehmeBuchung(buchung);
    // Keine Meldung beim Zugang (gewünscht) – Rückgängig geht über die Seite "Zugang"
    return buchung;
  } catch (fehler) {
    toast(fehlerText(fehler), { fehler: true });
    return null;
  }
}

/** Macht einen Verkauf nach Rückfrage rückgängig (UC-02) und meldet Erfolg oder Fehler. */
export async function stornierenMitMeldung(buchung: Buchung): Promise<void> {
  const istBestaetigt = await frage({
    titel: 'Buchung rückgängig machen?',
    text: `${esc(artName(buchung.art))} <strong>${esc(buchung.teil_bezeichnung)}</strong> (${buchung.menge > 0 ? '+' : ''}${zahl(
      buchung.menge,
    )}) wird rückgängig gemacht. Der Bestand wird entsprechend angepasst.`,
    ja: 'Rückgängig machen',
  });
  if (!istBestaetigt) return;
  try {
    const storno = await backend.stornieren(buchung.id);
    store.uebernehmeBuchung(storno);
    toast('Rückgängig gemacht.');
  } catch (fehler) {
    toast(fehlerText(fehler), { fehler: true });
  }
}

/**
 * Behandelt Klicks auf „−“ und „+“ in einem Bereich über ein einziges Ereignis (Event-Delegation).
 *
 * Ein Klick auf eine Teilezeile außerhalb der Knöpfe öffnet „Teil bearbeiten“.
 * @param root Bereich mit Teilezeilen aus `teilZeileHtml`.
 */
export function verbindeBuchen(root: HTMLElement): void {
  root.addEventListener('click', async (ereignis) => {
    const ziel = ereignis.target as HTMLElement;
    // Klick irgendwo auf die Zeile (außer auf − / Menge / +) öffnet "Teil bearbeiten"
    const zeile = ziel.closest<HTMLElement>('[data-bearbeiten]');
    if (zeile && root.contains(zeile) && !ziel.closest('.buchen, a, button, input, select, textarea')) {
      if (window.getSelection()?.toString()) return; // Text markieren soll nicht wegspringen
      location.hash = `#/teil/${zeile.dataset.bearbeiten}`;
      return;
    }
    const btn = ziel.closest<HTMLButtonElement>('[data-buchen]');
    if (!btn || !root.contains(btn)) return;
    const box = btn.closest<HTMLElement>('[data-teil-id]');
    if (!box) return;
    const teil = store.teil(Number(box.dataset.teilId));
    if (!teil) return;
    const input = box.querySelector<HTMLInputElement>('input.menge');
    const menge = ganzzahl(input?.value, 1);
    if (menge < 1) {
      toast('Bitte eine Menge größer als 0 eingeben.', { fehler: true });
      return;
    }
    btn.disabled = true;
    try {
      const buchung = btn.dataset.buchen === 'verkauf' ? await verkaufen(teil, menge) : await zugang(teil, menge);
      if (buchung && input) input.value = '1';
    } finally {
      btn.disabled = false;
    }
  });
  // Enter im Mengenfeld = Zugang? Nein – zu gefährlich. Enter tut nichts.
  root.addEventListener('keydown', (ereignis) => {
    const ziel = ereignis.target as HTMLElement;
    if (ereignis.key === 'Enter' && ziel.matches('input.menge')) ereignis.preventDefault();
  });
}
