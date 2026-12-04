/**
 * Modul: src/views/kategorien.ts
 *
 * Seite „Kategorien“: Kategorien anlegen, umbenennen und löschen; jede Kategorie hat eine Vorlage für die Zusatzfelder.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { backend } from '../backend';
import { store } from '../store';
import type { View, Vorlage } from '../types';
import { element } from '../ui/dom';
import { eingabe, frage } from '../ui/modal';
import { toast } from '../ui/toast';
import { esc, fehlerText } from '../util';

/** Verfügbare Vorlagen mit Anzeigename und Beschreibung ihrer Zusatzfelder. */
export const VORLAGEN: { id: Vorlage; name: string; felder: string }[] = [
  {
    id: 'standard',
    name: 'Standard',
    felder: 'Nur die gemeinsamen Felder: Bezeichnung, Artikelnr., Lagerort, Lieferant, Fahrzeuge',
  },
  { id: 'oel', name: 'wie Öle', felder: '+ Viskosität, Freigabe, Gebindegröße' },
  { id: 'filter', name: 'wie Filter', felder: '+ Hersteller' },
  { id: 'reifen', name: 'wie Reifen', felder: '+ Breite, Höhe, Zoll, Index, Saison, Marke, DOT' },
];

/** Anzeigename einer Vorlage. */
export function vorlageName(vorlage: Vorlage): string {
  return VORLAGEN.find((eintrag) => eintrag.id === vorlage)?.name ?? vorlage;
}

/** Erzeugt die Seite „Kategorien“. */
export function kategorienView(): View {
  let root: HTMLElement;

  function renderListe(): void {
    const ziel = element<HTMLElement>(root, '#kat-liste');
    if (store.kategorien.length === 0) {
      ziel.innerHTML = '<p class="karte-leer">Noch keine Kategorien. Rechts die erste anlegen.</p>';
      return;
    }
    ziel.innerHTML = `<div class="liste kat-liste-rahmen">
      <div class="kat-zeile kat-zeile-kopf" aria-hidden="true"><span>Kategorie</span><span>Vorlage</span><span class="rechts">Teile</span><span></span></div>
      ${store.kategorien
        .map((kategorie) => {
          const anzahl = store.teile.filter((teil) => teil.kategorie_id === kategorie.id).length;
          return `<div class="kat-zeile">
            <span class="fett gross">${esc(kategorie.name)}</span>
            <span><span class="etikett">${esc(vorlageName(kategorie.vorlage))}</span></span>
            <span class="rechts zahl-mittel">${anzahl}</span>
            <span class="knopf-reihe-klein">
              <button type="button" class="btn btn-klein" data-umbenennen="${kategorie.id}">Umbenennen</button>
              ${
                anzahl === 0
                  ? `<button type="button" class="btn btn-klein btn-gefahr-rand" data-kat-loeschen="${kategorie.id}">Löschen</button>`
                  : `<button type="button" class="btn btn-klein" disabled title="Erst alle Teile in eine andere Kategorie verschieben">Löschen</button>`
              }
            </span>
          </div>`;
        })
        .join('')}
    </div>
    <p class="liste-fuss">Löschen geht nur, wenn keine Teile mehr in der Kategorie sind.</p>`;
  }

  return {
    mount(wurzel) {
      root = wurzel;
      root.innerHTML = `
        <div class="seiten-kopf"><h1>Kategorien</h1></div>
        <div class="zwei-spalten">
          <section class="karte karte-liste spalte-breit" id="kat-liste"></section>
          <form class="karte karte-polster karte-akzent stapel spalte-schmal" id="kat-form">
            <h2>Neue Kategorie</h2>
            <div class="feld">
              <label for="kat-name">Name</label>
              <input id="kat-name" name="name" class="input" type="text" placeholder="z. B. Werkzeug" required>
            </div>
            <fieldset class="feldgruppe">
              <legend>Welche Felder sollen die Teile haben?</legend>
              <div class="stapel-klein">
                ${VORLAGEN.map(
                  (vorlage, i) => `<label class="vorlage-karte">
                    <input type="radio" name="vorlage" value="${vorlage.id}"${i === 0 ? ' checked' : ''}>
                    <span><span class="vorlage-name">${esc(vorlage.name)}</span><span class="vorlage-felder">${esc(vorlage.felder)}</span></span>
                  </label>`,
                ).join('')}
              </div>
            </fieldset>
            <button type="submit" class="btn btn-primaer btn-gross">Kategorie anlegen</button>
          </form>
        </div>`;

      element<HTMLFormElement>(root, '#kat-form').addEventListener('submit', async (ereignis) => {
        ereignis.preventDefault();
        const form = ereignis.currentTarget as HTMLFormElement;
        const formular = new FormData(form);
        const name = String(formular.get('name') ?? '').trim();
        const vorlage = String(formular.get('vorlage') ?? 'standard') as Vorlage;
        if (!name) {
          toast('Bitte einen Namen eingeben.', { fehler: true });
          return;
        }
        try {
          await backend.kategorieAnlegen(name, vorlage);
          await store.laden();
          store.melde('kategorien');
          form.reset();
          toast(`Kategorie „${name}“ angelegt.`);
        } catch (err) {
          toast(fehlerText(err), { fehler: true });
        }
      });

      root.addEventListener('click', async (ereignis) => {
        const ziel = ereignis.target as HTMLElement;
        const umbenennen = ziel.closest<HTMLElement>('[data-umbenennen]');
        if (umbenennen) {
          const kategorie = store.kategorie(Number(umbenennen.dataset.umbenennen));
          if (!kategorie) return;
          const neu = await eingabe('Kategorie umbenennen', 'Neuer Name', kategorie.name);
          if (!neu || neu === kategorie.name) return;
          try {
            await backend.kategorieUmbenennen(kategorie.id, neu);
            await store.laden();
            store.melde('kategorien');
            toast('Kategorie umbenannt.');
          } catch (err) {
            toast(fehlerText(err), { fehler: true });
          }
          return;
        }
        const loeschen = ziel.closest<HTMLElement>('[data-kat-loeschen]');
        if (loeschen) {
          const kategorie = store.kategorie(Number(loeschen.dataset.katLoeschen));
          if (!kategorie) return;
          const istBestaetigt = await frage({
            titel: 'Kategorie löschen?',
            text: `Die Kategorie <strong>${esc(kategorie.name)}</strong> wird gelöscht.`,
            ja: 'Löschen',
            gefahr: true,
          });
          if (!istBestaetigt) return;
          try {
            await backend.kategorieLoeschen(kategorie.id);
            await store.laden();
            store.melde('kategorien');
            toast('Kategorie gelöscht.');
          } catch (err) {
            toast(fehlerText(err), { fehler: true });
          }
        }
      });

      renderListe();
    },
    update() {
      renderListe();
    },
  };
}
