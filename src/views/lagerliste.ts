/**
 * Modul: src/views/lagerliste.ts
 *
 * Seite „Lagerliste“: alle Teile nach Kategorie gruppiert, mit Suche, Kategorie-Reitern, Reifenfilter und Filter „nur leere“.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { store } from '../store';
import type { Teil, View } from '../types';
import { teilZeileHtml, teilZeilenKopfHtml, verbindeBuchen } from '../ui/buchung';
import { element } from '../ui/dom';
import { esc, ICON, passtZuSuche, zahlOderNull, zollPasst } from '../util';

/** Erzeugt die Seite „Lagerliste“. */
export function lagerlisteView(): View {
  let root: HTMLElement;
  let suche = '';
  let nurLeer = /[?&]leer/.test(location.hash);
  let katFilter: number | null = null;
  const reifen = { breite: null as number | null, hoehe: null as number | null, zoll: null as string | null };

  const reifenAktiv = () => reifen.breite !== null || reifen.hoehe !== null || reifen.zoll !== null;
  const filterAktiv = () => suche.trim() !== '' || nurLeer || katFilter !== null || reifenAktiv();

  function gefiltert(): Teil[] {
    return store.teile.filter((teil) => {
      const kat = store.kategorie(teil.kategorie_id);
      if (katFilter !== null && teil.kategorie_id !== katFilter) return false;
      if (nurLeer && teil.bestand > 0) return false;
      if (reifenAktiv()) {
        if (kat?.vorlage !== 'reifen') return false;
        if (reifen.breite !== null && teil.breite !== reifen.breite) return false;
        if (reifen.hoehe !== null && teil.hoehe !== reifen.hoehe) return false;
        if (reifen.zoll !== null && !zollPasst(teil.zoll, reifen.zoll)) return false;
      }
      return passtZuSuche(teil, kat, suche);
    });
  }

  function renderTabs(): void {
    const nav = element<HTMLElement>(root, '#kat-tabs');
    const tab = (id: number | null, name: string, anzahl: number) =>
      `<button type="button" class="tab" data-kat="${id ?? ''}"${katFilter === id ? ' aria-current="true"' : ''}>${esc(name)} <span class="tab-zahl">${anzahl}</span></button>`;
    nav.innerHTML =
      tab(null, 'Alle', store.teile.length) +
      store.kategorien
        .map((kategorie) =>
          tab(kategorie.id, kategorie.name, store.teile.filter((teil) => teil.kategorie_id === kategorie.id).length),
        )
        .join('');

    // Reifen-Filter nur zeigen, wenn es Reifen-Kategorien gibt und sie gerade sichtbar sind
    const reifenKats = store.kategorien
      .filter((kategorie) => kategorie.vorlage === 'reifen')
      .map((kategorie) => kategorie.id);
    const zeigen = reifenKats.length > 0 && (katFilter === null || reifenKats.includes(katFilter));
    element<HTMLElement>(root, '#reifen-filter').hidden = !zeigen;
  }

  function renderListe(): void {
    element<HTMLElement>(root, '#filter-zuruecksetzen').hidden = !filterAktiv();
    const leer = store.teile.filter((teil) => teil.bestand <= 0).length;
    element<HTMLElement>(root, '#zaehler').innerHTML = `${store.teile.length} ${
      store.teile.length === 1 ? 'Teil' : 'Teile'
    }${leer ? ` · <span class="text-rot">${leer} leer</span>` : ''}`;

    const ziel = element<HTMLElement>(root, '#liste');
    if (store.teile.length === 0) {
      ziel.innerHTML = `<section class="karte leer-zustand">
        <h2>Noch keine Teile eingetragen</h2>
        <p>Hier erscheinen alle Teile, sobald ihr sie anlegt.</p>
        <a href="#/teil/neu" class="btn btn-primaer btn-gross">Erstes Teil anlegen</a>
      </section>`;
      return;
    }
    const liste = gefiltert();
    if (liste.length === 0) {
      ziel.innerHTML = `<section class="karte leer-zustand"><h2>Keine Teile gefunden</h2>
        <p>Mit diesen Filtern gibt es keine Treffer.</p>
        <button type="button" class="btn" data-filter-zuruecksetzen>Filter zurücksetzen</button></section>`;
      return;
    }
    const gruppen = store.kategorien
      .map((kategorie) => ({ kategorie, teile: liste.filter((teil) => teil.kategorie_id === kategorie.id) }))
      .filter((gruppe) => gruppe.teile.length > 0);

    ziel.innerHTML = `<section class="karte karte-liste">
      <div class="scroll-x"><div class="liste">
        ${teilZeilenKopfHtml()}
        ${gruppen
          .map(
            (
              gruppe,
            ) => `<div class="gruppe-kopf"><h2>${esc(gruppe.kategorie.name)} <span class="grau">${gruppe.teile.length}</span></h2></div>
              ${gruppe.teile.map((teil) => teilZeileHtml(teil)).join('')}`,
          )
          .join('')}
      </div></div>
      <p class="liste-fuss">${liste.length} von ${store.teile.length} Teilen angezeigt · Auf eine Zeile klicken zum Bearbeiten</p>
    </section>`;
  }

  function render(): void {
    renderTabs();
    renderListe();
  }

  return {
    mount(wurzel) {
      root = wurzel;
      root.innerHTML = `
        <div class="seiten-kopf">
          <div class="titel-zeile"><h1>Lagerliste</h1><span class="grau" id="zaehler"></span></div>
          <a href="#/teil/neu" class="btn btn-primaer">+ Neues Teil</a>
        </div>
        <section class="karte filter-karte">
          <div class="filter-zeile">
            <div class="suche-feld suche-feld-klein">
              <label for="lager-suche" class="nur-sr">Suche</label>
              <span class="suche-icon">${ICON.suche}</span>
              <input id="lager-suche" type="search" class="input" autocomplete="off" placeholder="Suchen: Bezeichnung, Artikelnummer, Fahrzeug …">
            </div>
            <div class="segment" role="group" aria-label="Status">
              <button type="button" data-leer="0" aria-pressed="${!nurLeer}">Alle Teile</button>
              <button type="button" data-leer="1" aria-pressed="${nurLeer}">Nur leere Teile</button>
            </div>
            <button type="button" class="btn btn-klein" id="filter-zuruecksetzen" data-filter-zuruecksetzen hidden>Filter zurücksetzen</button>
          </div>
          <div class="reifen-filter" id="reifen-filter" hidden>
            <span class="grau">Reifengröße:</span>
            <label class="nur-sr" for="f-breite">Breite</label>
            <input id="f-breite" type="number" class="input input-mini" placeholder="Breite" inputmode="numeric">
            <span class="grau" aria-hidden="true">/</span>
            <label class="nur-sr" for="f-hoehe">Höhe</label>
            <input id="f-hoehe" type="number" class="input input-mini" placeholder="Höhe" inputmode="numeric">
            <span class="grau" aria-hidden="true">R</span>
            <label class="nur-sr" for="f-zoll">Zoll</label>
            <input id="f-zoll" type="text" class="input input-mini" placeholder="Zoll" autocomplete="off">
          </div>
          <nav class="tabs" id="kat-tabs" aria-label="Kategorien"></nav>
        </section>
        <div id="liste"></div>`;

      const sucheInput = element<HTMLInputElement>(root, '#lager-suche');
      sucheInput.addEventListener('input', () => {
        suche = sucheInput.value;
        renderListe();
      });

      root.querySelectorAll<HTMLButtonElement>('[data-leer]').forEach((knopf) => {
        knopf.addEventListener('click', () => {
          nurLeer = knopf.dataset.leer === '1';
          root.querySelectorAll<HTMLButtonElement>('[data-leer]').forEach((andererKnopf) => {
            andererKnopf.setAttribute('aria-pressed', String(andererKnopf === knopf));
          });
          renderListe();
        });
      });

      (['breite', 'hoehe'] as const).forEach((feld) => {
        const eingabe = element<HTMLInputElement>(root, `#f-${feld}`);
        eingabe.addEventListener('input', () => {
          reifen[feld] = zahlOderNull(eingabe.value);
          renderListe();
        });
      });
      const zollEl = element<HTMLInputElement>(root, '#f-zoll');
      zollEl.addEventListener('input', () => {
        reifen.zoll = zollEl.value.trim() || null;
        renderListe();
      });

      root.addEventListener('click', (ereignis) => {
        const tab = (ereignis.target as HTMLElement).closest<HTMLButtonElement>('[data-kat]');
        if (tab) {
          katFilter = tab.dataset.kat ? Number(tab.dataset.kat) : null;
          render();
          return;
        }
        if ((ereignis.target as HTMLElement).closest('[data-filter-zuruecksetzen]')) {
          suche = '';
          nurLeer = false;
          katFilter = null;
          reifen.breite = reifen.hoehe = reifen.zoll = null;
          root.querySelectorAll<HTMLInputElement>('.filter-karte input').forEach((i) => {
            i.value = '';
          });
          root.querySelectorAll<HTMLButtonElement>('[data-leer]').forEach((knopf) => {
            knopf.setAttribute('aria-pressed', String(knopf.dataset.leer === '0'));
          });
          render();
        }
      });

      verbindeBuchen(root);
      render();
      sucheInput.focus();
    },
    update() {
      render();
    },
  };
}
