/**
 * Modul: src/ui/toast.ts
 *
 * Kurze Meldungen am Bildschirmrand („Toasts“), auf Wunsch mit einer Aktion wie „Rückgängig“.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { esc } from '../util';
import { element } from './dom';

/** Anzeigedauer in Millisekunden: kurzer Hinweis. */
const DAUER_HINWEIS_MS = 3500;
/** Meldungen mit Aktion bleiben länger, damit Zeit zum Klicken bleibt. */
const DAUER_AKTION_MS = 8000;
/** Fehler bleiben länger, damit der Text gelesen werden kann. */
const DAUER_FEHLER_MS = 7000;
/** Entspricht der CSS-Übergangszeit von `.toast-weg` (0,2 s); danach wird die Meldung entfernt. */
const AUSBLENDEN_MS = 200;
/** Mehr gleichzeitige Meldungen würden den Bildschirm verdecken; die ältesten verschwinden zuerst. */
const MAX_MELDUNGEN = 4;

/** Optionen einer Meldung: Aktion, Fehlerdarstellung und Anzeigedauer in Millisekunden. */
interface ToastOptionen {
  aktion?: { text: string; ausfuehren: () => void | Promise<void> };
  fehler?: boolean;
  dauer?: number;
}

/**
 * Zeigt eine Meldung, die nach kurzer Zeit von selbst verschwindet.
 *
 * Mit Aktion oder als Fehler bleibt sie länger stehen, damit sie gelesen werden kann.
 * @param text Meldungstext (wird maskiert).
 */
export function toast(text: string, optionen: ToastOptionen = {}): void {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const meldung = document.createElement('div');
  meldung.className = `toast${optionen.fehler ? ' toast-fehler' : ''}`;
  meldung.setAttribute('role', optionen.fehler ? 'alert' : 'status');
  meldung.innerHTML = `<span>${esc(text)}</span>${
    optionen.aktion ? `<button type="button" class="toast-aktion">${esc(optionen.aktion.text)}</button>` : ''
  }<button type="button" class="toast-zu" aria-label="Schließen">×</button>`;
  root.appendChild(meldung);
  const weg = () => {
    meldung.classList.add('toast-weg');
    window.setTimeout(() => meldung.remove(), AUSBLENDEN_MS);
  };
  const timer = window.setTimeout(
    weg,
    optionen.dauer ?? (optionen.aktion ? DAUER_AKTION_MS : optionen.fehler ? DAUER_FEHLER_MS : DAUER_HINWEIS_MS),
  );
  meldung.querySelector('.toast-zu')?.addEventListener('click', () => {
    window.clearTimeout(timer);
    weg();
  });
  const aktion = optionen.aktion;
  if (aktion) {
    const btn = element<HTMLButtonElement>(meldung, '.toast-aktion');
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      window.clearTimeout(timer);
      try {
        await aktion.ausfuehren();
      } finally {
        weg();
      }
    });
  }
  while (root.children.length > MAX_MELDUNGEN) root.firstElementChild?.remove();
}
