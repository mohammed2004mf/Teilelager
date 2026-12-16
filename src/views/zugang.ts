/**
 * Modul: src/views/zugang.ts
 *
 * Seite „Bestand ändern“: Teil suchen und den Bestand erhöhen (Lieferung),
 * verringern (Wegnehmen) oder nach dem Nachzählen setzen.
 *
 * Wegnehmen läuft als relative Änderung über `backend.wegnehmen`, damit gleichzeitiges
 * Wegnehmen auf zwei Geräten nichts verliert (TC-01, Fehler #41). Nachzählen setzt über
 * `backend.korrigieren` bewusst einen absoluten Zielwert.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { backend } from '../backend';
import { store } from '../store';
import type { Teil, View } from '../types';
import { zugang } from '../ui/buchung';
import { element } from '../ui/dom';
import { frage } from '../ui/modal';
import { toast } from '../ui/toast';
import { esc, fehlerText, ganzzahl, ICON, passtZuSuche, status, teilInfo, zahl } from '../util';

/** Mehr Treffer würden die Liste beim Bestandsändern unübersichtlich machen. */
const MAX_TREFFER = 12;

/**
 * Erzeugt die Seite „Bestand ändern“.
 * @param startId Teil, das beim Öffnen schon ausgewählt ist, zum Beispiel aus der Lagerliste.
 */
export function zugangView(startId: number | null): View {
  let root: HTMLElement;
  let suche = '';
  let gewaehlt: number | null = startId;
  let menge = 1;
  let zuletztHinzu: { id: number; menge: number } | null = null; // menge < 0 = weggenommen

  function renderTreffer(): void {
    const ziel = element<HTMLElement>(root, '#zugang-treffer');
    if (store.teile.length === 0) {
      ziel.innerHTML = `<p class="hinweis">Noch keine Teile. <a href="#/teil/neu">Erstes Teil anlegen</a></p>`;
      return;
    }
    const suchtext = suche.trim();
    const liste = (
      suchtext
        ? store.teile.filter((teil) => passtZuSuche(teil, store.kategorie(teil.kategorie_id), suchtext))
        : store.teile
    ).slice(0, MAX_TREFFER);
    if (liste.length === 0) {
      ziel.innerHTML = `<p class="hinweis">Nichts gefunden für „${esc(suchtext)}“.</p>`;
      return;
    }
    ziel.innerHTML = liste
      .map(
        (
          teil,
        ) => `<button type="button" class="treffer-knopf" data-waehle="${teil.id}" aria-pressed="${teil.id === gewaehlt}">
          <span>${teil.marke ? `<span class="teil-marke">${esc(teil.marke)}</span>` : ''}<span class="treffer-name">${esc(teil.bezeichnung)}</span><span class="treffer-ort">${esc(
            [store.kategorie(teil.kategorie_id)?.name, teil.lagerort ? `Lagerort ${teil.lagerort}` : '']
              .filter(Boolean)
              .join(' · '),
          )}</span></span>
          <span class="treffer-zahl treffer-${status(teil.bestand)}">${zahl(teil.bestand)}</span>
        </button>`,
      )
      .join('');
  }

  function renderKarte(): void {
    const ziel = element<HTMLElement>(root, '#zugang-karte');
    const teil: Teil | undefined = gewaehlt !== null ? store.teil(gewaehlt) : undefined;
    if (!teil) {
      ziel.innerHTML = `<section class="karte karte-polster leer-zustand leer-zustand-klein">
        <h2>Teil auswählen</h2><p>Links ein Teil suchen und anklicken.</p></section>`;
      return;
    }
    const kat = store.kategorie(teil.kategorie_id);
    const zuletzt = zuletztHinzu && zuletztHinzu.id === teil.id ? zuletztHinzu.menge : 0;
    ziel.innerHTML = `
      <section class="karte karte-polster stapel-gross">
        <div>
          <div class="mini-label">${esc(kat?.name ?? '')}${teil.lagerort ? ` · Lagerort ${esc(teil.lagerort)}` : ''}</div>
          ${teil.marke ? `<span class="teil-marke">${esc(teil.marke)}</span>` : ''}<div class="teil-kopf-name">${esc(teil.bezeichnung)}</div>
          <div class="grau">${esc(teilInfo(teil, kat))}</div>
        </div>
        <div class="zugang-bestand${zuletzt > 0 ? ' zugang-bestand-neu' : zuletzt < 0 ? ' zugang-bestand-weg' : ''}">
          <span class="grau">Auf Lager</span>
          <span class="riesen-zahl ${teil.bestand <= 0 ? 'text-rot' : ''}">${zahl(teil.bestand)}</span>
          ${zuletzt > 0 ? `<span class="zugang-plus">${zuletzt} hinzugefügt</span>` : ''}
          ${zuletzt < 0 ? `<span class="zugang-minus">${-zuletzt} weggenommen</span>` : ''}
        </div>
        <form class="zugang-einfach" id="zugang-form">
          <div class="feld">
            <label for="zugang-menge">Wie viele?</label>
            <input id="zugang-menge" type="number" min="1" step="1" inputmode="numeric" class="input menge-gross" value="${menge}" data-zurueckhalten>
          </div>
          <button type="submit" class="btn btn-primaer btn-gross" data-richtung="plus">+ Hinzufügen</button>
          <button type="submit" class="btn btn-gross btn-weg" data-richtung="minus">− Wegnehmen</button>
        </form>
        <details class="korrektur-klein">
          <summary>Zahl stimmt nicht? Bestand direkt eintragen</summary>
          <form class="zugang-einfach" id="korrektur-form">
            <div class="feld">
              <label for="gezaehlt">Richtiger Bestand</label>
              <input id="gezaehlt" type="number" step="1" inputmode="numeric" class="input input-mittel" placeholder="${Math.max(0, teil.bestand)}" data-zurueckhalten>
            </div>
            <button type="submit" class="btn">Speichern</button>
          </form>
        </details>
      </section>`;
  }

  return {
    mount(wurzel) {
      root = wurzel;
      root.innerHTML = `
        <div class="seiten-kopf">
          <div><h1>Bestand ändern</h1><p class="grau">Teil auswählen, Menge eingeben, hinzufügen oder wegnehmen.</p></div>
        </div>
        <div class="zwei-spalten">
          <section class="karte karte-polster stapel spalte-schmal">
            <label for="zugang-suche" class="h-klein">Teil suchen</label>
            <div class="suche-feld suche-feld-klein">
              <span class="suche-icon">${ICON.suche}</span>
              <input id="zugang-suche" type="search" class="input" autocomplete="off" placeholder="Name, Artikelnummer …">
            </div>
            <div class="treffer-liste" id="zugang-treffer"></div>
          </section>
          <div class="spalte-breit stapel" id="zugang-karte"></div>
        </div>`;

      const sucheInput = element<HTMLInputElement>(root, '#zugang-suche');
      sucheInput.addEventListener('input', () => {
        suche = sucheInput.value;
        renderTreffer();
      });

      root.addEventListener('click', async (ereignis) => {
        const ziel = ereignis.target as HTMLElement;
        const wahl = ziel.closest<HTMLElement>('[data-waehle]');
        if (wahl) {
          gewaehlt = Number(wahl.dataset.waehle);
          menge = 1;
          zuletztHinzu = null;
          renderTreffer();
          renderKarte();
          root.querySelector<HTMLInputElement>('#zugang-menge')?.focus();
          root.querySelector<HTMLInputElement>('#zugang-menge')?.select();
          return;
        }
      });

      root.addEventListener('input', (ereignis) => {
        const eingabe = ereignis.target as HTMLInputElement;
        if (eingabe.id === 'zugang-menge') {
          menge = Math.max(0, ganzzahl(eingabe.value, 0));
        }
      });

      root.addEventListener('submit', async (ereignis) => {
        ereignis.preventDefault();
        const form = ereignis.target as HTMLFormElement;
        const teil = gewaehlt !== null ? store.teil(gewaehlt) : undefined;
        if (!teil) return;
        const knoepfe = [...form.querySelectorAll<HTMLButtonElement>('button[type="submit"]')];
        knoepfe.forEach((knopf) => {
          knopf.disabled = true;
        });
        try {
          if (form.id === 'zugang-form') {
            if (menge <= 0) {
              toast('Bitte eine Menge größer als 0 eingeben.', { fehler: true });
              return;
            }
            const richtung =
              ((ereignis as SubmitEvent).submitter as HTMLButtonElement | null)?.dataset.richtung ?? 'plus';
            let istBestaetigt = false;
            if (richtung === 'minus') {
              // Wegnehmen: nur die Zahl ändern, wird nicht als Verkauf gezählt
              if (menge > teil.bestand) {
                const weiter = await frage({
                  titel: 'Nicht genug auf Lager',
                  text: `Es ${teil.bestand === 1 ? 'ist' : 'sind'} nur <strong>${zahl(teil.bestand)}</strong> da. Trotzdem <strong>${menge}</strong> wegnehmen?`,
                  hinweis: `Der Bestand steht danach auf <strong class="text-rot">${zahl(teil.bestand - menge)}</strong>.`,
                  ja: 'Trotzdem wegnehmen',
                  warnung: true,
                });
                if (!weiter) return;
              }
              store.uebernehmeBuchung(await backend.wegnehmen(teil.id, menge, 'Weggenommen'));
              istBestaetigt = true;
            } else {
              istBestaetigt = !!(await zugang(teil, menge));
            }
            if (istBestaetigt) {
              zuletztHinzu = { id: teil.id, menge: richtung === 'minus' ? -menge : menge };
              menge = 1;
              renderKarte();
              root.querySelector<HTMLInputElement>('#zugang-menge')?.select();
            }
          } else if (form.id === 'korrektur-form') {
            const feld = element<HTMLInputElement>(form, '#gezaehlt');
            if (feld.value.trim() === '') {
              toast('Bitte die gezählte Menge eingeben.', { fehler: true });
              return;
            }
            const neu = ganzzahl(feld.value, teil.bestand);
            const buchung = await backend.korrigieren(teil.id, neu, 'Nachgezählt');
            if (buchung) {
              zuletztHinzu = null;
              store.uebernehmeBuchung(buchung);
              toast(`Bestand auf ${zahl(neu)} geändert.`);
            } else {
              toast('Der Bestand stimmt schon – nichts geändert.');
            }
            feld.value = '';
          }
        } catch (err) {
          toast(fehlerText(err), { fehler: true });
        } finally {
          knoepfe.forEach((knopf) => {
            knopf.disabled = false;
          });
        }
      });

      renderTreffer();
      renderKarte();
      if (gewaehlt === null) sucheInput.focus();
    },
    update() {
      renderTreffer();
      renderKarte();
    },
  };
}
