/**
 * Modul: src/main.ts
 *
 * Einstiegspunkt der Anwendung.
 *
 * Startet das Laden der Daten und die Live-Aktualisierung, ordnet der Adresse
 * (`#/verkauf`, `#/lager`, …) die passende Seite zu und zeichnet sie neu, wenn
 * der Store eine Änderung meldet.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import './styles.css';
import { store } from './store';
import type { View } from './types';
import { type Bereich, type LagerSeite, layoutHtml } from './ui/layout';
import { verbindeThemeKnoepfe } from './ui/theme';
import { esc, fehlerText } from './util';
import { kategorienView } from './views/kategorien';
import { lagerlisteView } from './views/lagerliste';
import { teilFormView } from './views/teilForm';
import { uebersichtView } from './views/uebersicht';
import { verkaufView } from './views/verkauf';
import { zugangView } from './views/zugang';

const app = document.getElementById('app') as HTMLElement;

let aktuell: View | null = null;
let aktuellerLayoutSchluessel = '';
/** `true`, wenn ein Neuzeichnen aufgeschoben wurde, weil gerade ein Mengenfeld bearbeitet wird. */
let ausstehend = false;

/** Ergebnis der Auswertung einer Adresse: Bereich der Navigation, Seite, Seitenfabrik und Titel. */
interface Route {
  bereich: Bereich;
  seite: LagerSeite;
  view: () => View;
  titel: string;
}

/**
 * Ordnet dem Teil der Adresse nach `#` eine Seite zu.
 *
 * @param hash Wert von `location.hash`, zum Beispiel `#/zugang/5`.
 * @returns Die Route; bei unbekannter Adresse die Übersicht.
 */
function route(hash: string): Route {
  const pfad = (hash.replace(/^#/, '').split('?')[0] ?? '') || '/';
  const teile = pfad.split('/').filter(Boolean);
  switch (teile[0]) {
    case undefined:
      return { bereich: 'lager', seite: 'uebersicht', view: uebersichtView, titel: 'Übersicht' };
    case 'lager':
      return { bereich: 'lager', seite: 'lager', view: lagerlisteView, titel: 'Lagerliste' };
    case 'zugang': {
      const id = Number(teile[1]);
      return {
        bereich: 'lager',
        seite: 'zugang',
        view: () => zugangView(Number.isFinite(id) ? id : null),
        titel: 'Bestand ändern',
      };
    }
    case 'teil': {
      const id = teile[1] === 'neu' || !teile[1] ? null : Number(teile[1]);
      return {
        bereich: 'lager',
        seite: id === null ? 'teil' : null,
        view: () => teilFormView(id),
        titel: id === null ? 'Neues Teil' : 'Teil bearbeiten',
      };
    }
    case 'kategorien':
      return { bereich: 'lager', seite: 'kategorien', view: kategorienView, titel: 'Kategorien' };
    case 'verkauf':
      return { bereich: 'verkauf', seite: null, view: verkaufView, titel: 'Verkauf' };
    default:
      return { bereich: 'lager', seite: 'uebersicht', view: uebersichtView, titel: 'Übersicht' };
  }
}

/** Räumt die alte Seite auf und baut die Seite zur aktuellen Adresse auf. */
function zeigeSeite(): void {
  aktuell?.unmount?.();
  aktuell = null;
  ausstehend = false;
  const aktuelleRoute = route(location.hash);
  const schluessel = `${aktuelleRoute.bereich}|${aktuelleRoute.seite}`;
  if (schluessel !== aktuellerLayoutSchluessel || !document.getElementById('seite')) {
    app.innerHTML = layoutHtml(aktuelleRoute.bereich, aktuelleRoute.seite);
    aktuellerLayoutSchluessel = schluessel;
  }
  const seite = document.getElementById('seite') as HTMLElement;
  seite.innerHTML = '';
  document.title = `${aktuelleRoute.titel} · Teilelager`;
  aktuell = aktuelleRoute.view();
  aktuell.mount(seite);
  window.scrollTo(0, 0);
}

/**
 * Zeichnet die aktuelle Seite nach einer Datenänderung neu.
 *
 * Steht der Cursor in einem Mengenfeld, wird das Neuzeichnen bis zum Verlassen
 * des Feldes aufgeschoben, damit eine halb eingegebene Zahl nicht verloren geht.
 */
function aktualisiere(): void {
  if (!aktuell) return;
  const fokus = document.activeElement as HTMLElement | null;
  const seite = document.getElementById('seite');
  if (fokus && seite?.contains(fokus) && fokus.matches('input.menge, input[data-zurueckhalten]')) {
    ausstehend = true;
    return;
  }
  aktuell.update();
}

/** Wartezeit nach dem Verlassen eines Feldes: Der Fokus soll erst auf das nächste Feld wechseln, bevor neu gezeichnet wird. */
const FOKUS_WECHSEL_MS = 50;

document.addEventListener('focusout', () => {
  window.setTimeout(() => {
    if (ausstehend) {
      ausstehend = false;
      aktualisiere();
    }
  }, FOKUS_WECHSEL_MS);
});

/** Lädt die Daten, startet die Live-Aktualisierung und zeigt die erste Seite; bei einem Fehler erscheint eine Meldung mit dem Knopf „Neu laden“. */
async function starteApp(): Promise<void> {
  try {
    // Ohne Anmeldung: direkt laden (Wunsch der Werkstatt)
    app.innerHTML = '<div class="boot">Daten werden geladen …</div>';
    await store.laden();
    store.starteLive();
    window.removeEventListener('hashchange', zeigeSeite);
    window.addEventListener('hashchange', zeigeSeite);
    zeigeSeite();
  } catch (fehler) {
    app.innerHTML = `<div class="boot boot-fehler"><p><strong>Fehler beim Laden.</strong></p><p>${esc(fehlerText(fehler))}</p>
      <p><button class="btn btn-primaer" type="button" data-neu-laden>Neu laden</button></p></div>`;
    app.querySelector('[data-neu-laden]')?.addEventListener('click', () => location.reload());
  }
}

verbindeThemeKnoepfe();
store.abonnieren(() => aktualisiere());

void starteApp();
