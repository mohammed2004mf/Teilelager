/**
 * Modul: src/ui/modal.ts
 *
 * Eigene Dialogfenster für Rückfragen und Texteingaben.
 *
 * Ersetzt `confirm()` und `prompt()` des Browsers, damit Rückfragen gleich
 * aussehen, auf dem Handy bedienbar sind und den Fokus zurückgeben.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { esc, ICON } from '../util';
import { element } from './dom';

/** Inhalt einer Rückfrage. */
interface FrageOptionen {
  titel: string;
  /** HTML (bereits escaped) */
  text: string;
  hinweis?: string;
  ja: string;
  nein?: string;
  gefahr?: boolean;
  warnung?: boolean;
}

/** Liefert den Container für Fenster aus `index.html`. */
function root(): HTMLElement {
  return document.getElementById('modal-root') as HTMLElement;
}

/**
 * Zeigt eine Rückfrage mit „Ja“- und „Nein“-Knopf.
 *
 * @param optionen Titel, Text (bereits maskiertes HTML), Knopfbeschriftungen und Darstellung (`gefahr`, `warnung`).
 * @returns `true`, wenn der Inhaber bestätigt; `false` bei Abbruch, Escape oder Klick neben das Fenster.
 */
export function frage(optionen: FrageOptionen): Promise<boolean> {
  return new Promise((resolve) => {
    const vorher = document.activeElement as HTMLElement | null;
    const wurzel = root();
    wurzel.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="modal-titel">
          <div class="modal-kopf">
            ${optionen.warnung ? `<span class="modal-icon">${ICON.warnung}</span>` : ''}
            <h2 id="modal-titel">${esc(optionen.titel)}</h2>
          </div>
          <p class="modal-text">${optionen.text}</p>
          ${optionen.hinweis ? `<p class="modal-hinweis">${optionen.hinweis}</p>` : ''}
          <div class="modal-knoepfe">
            <button type="button" class="btn" data-antwort="nein">${esc(optionen.nein ?? 'Abbrechen')}</button>
            <button type="button" class="btn ${optionen.gefahr ? 'btn-gefahr' : 'btn-primaer'}" data-antwort="ja">${esc(optionen.ja)}</button>
          </div>
        </div>
      </div>`;
    const fertig = (wert: boolean) => {
      wurzel.innerHTML = '';
      document.removeEventListener('keydown', taste, true);
      vorher?.focus?.();
      resolve(wert);
    };
    const taste = (ereignis: KeyboardEvent) => {
      if (ereignis.key === 'Escape') {
        ereignis.preventDefault();
        fertig(false);
      }
    };
    document.addEventListener('keydown', taste, true);
    wurzel.querySelector<HTMLButtonElement>('[data-antwort="ja"]')?.focus();
    wurzel.querySelectorAll<HTMLButtonElement>('[data-antwort]').forEach((knopf) => {
      knopf.addEventListener('click', () => fertig(knopf.dataset.antwort === 'ja'));
    });
    wurzel.querySelector('.modal-backdrop')?.addEventListener('click', (ereignis) => {
      if (ereignis.target === ereignis.currentTarget) fertig(false);
    });
  });
}

/**
 * Zeigt ein Fenster mit einem Textfeld.
 *
 * @param wert Vorbelegung des Feldes.
 * @param bestaetigenText Beschriftung des Bestätigungsknopfs.
 * @returns Der eingegebene Text oder `null` bei Abbruch.
 */
export function eingabe(
  titel: string,
  label: string,
  wert: string,
  bestaetigenText = 'Speichern',
): Promise<string | null> {
  return new Promise((resolve) => {
    const wurzel = root();
    wurzel.innerHTML = `
      <div class="modal-backdrop">
        <form class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titel">
          <div class="modal-kopf"><h2 id="modal-titel">${esc(titel)}</h2></div>
          <div class="feld">
            <label for="modal-eingabe">${esc(label)}</label>
            <input id="modal-eingabe" class="input" type="text" value="${esc(wert)}" required>
          </div>
          <div class="modal-knoepfe">
            <button type="button" class="btn" data-antwort="nein">Abbrechen</button>
            <button type="submit" class="btn btn-primaer">${esc(bestaetigenText)}</button>
          </div>
        </form>
      </div>`;
    const input = element<HTMLInputElement>(wurzel, '#modal-eingabe');
    const fertig = (ergebnis: string | null) => {
      wurzel.innerHTML = '';
      document.removeEventListener('keydown', taste, true);
      resolve(ergebnis);
    };
    const taste = (ereignis: KeyboardEvent) => {
      if (ereignis.key === 'Escape') {
        ereignis.preventDefault();
        fertig(null);
      }
    };
    document.addEventListener('keydown', taste, true);
    input.focus();
    input.select();
    wurzel.querySelector('form')?.addEventListener('submit', (ereignis) => {
      ereignis.preventDefault();
      const text = input.value.trim();
      if (text) fertig(text);
    });
    wurzel.querySelector('[data-antwort="nein"]')?.addEventListener('click', () => fertig(null));
  });
}
