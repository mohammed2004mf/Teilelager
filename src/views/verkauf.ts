/**
 * Modul: src/views/verkauf.ts
 *
 * Seite „Verkauf“: Verkauf erfassen (UC-01), Verkäufe eines Zeitraums auswerten
 * (UC-06) und einzelne Verkäufe rückgängig machen (UC-02).
 *
 * Die Verkäufe lädt die Seite direkt über `backend.buchungen`, weil der
 * Datenstand im Store keine Buchungen hält (gelockerte Schichtung).
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { backend } from '../backend';
import { store } from '../store';
import type { Buchung, View } from '../types';
import { stornierenMitMeldung, verkaufen } from '../ui/buchung';
import { element } from '../ui/dom';
import { toast } from '../ui/toast';
import { datum, esc, fehlerText, ganzzahl, ICON, passtZuSuche, status, zahl, zeit } from '../util';

/** Mehr Vorschläge würden die Trefferliste beim Eintragen unübersichtlich machen. */
const MAX_VORSCHLAEGE = 6;
/** Zahl der Einzelverkäufe, die vor „Alle zeigen“ sichtbar sind. */
const MAX_EINZELNE_VERKAEUFE = 15;
/** Obergrenze der Abfrage; ein Zeitraum enthält in der Werkstatt weit weniger Verkäufe. */
const ABFRAGE_LIMIT = 10_000;
/** Mehrere Live-Meldungen kurz hintereinander lösen nur eine Abfrage der Auswertung aus. */
const AUSWERTUNG_VERZOEGERUNG_MS = 120;
/** Länge der Kurzform „TT.MM.“ eines Datums. */
const KURZDATUM_ZEICHEN = 6;

type Zeitraum = 'heute' | 'woche' | 'monat' | 'frei';

/** Liefert Mitternacht (Ortszeit) des Tages von `datum`. */
function tagesanfang(datum: Date): Date {
  return new Date(datum.getFullYear(), datum.getMonth(), datum.getDate());
}

/** Formatiert ein Datum als `JJJJ-MM-TT` für Datumsfelder. */
function isoTag(datum: Date): string {
  const zweistellig = (zahl: number) => String(zahl).padStart(2, '0');
  return `${datum.getFullYear()}-${zweistellig(datum.getMonth() + 1)}-${zweistellig(datum.getDate())}`;
}

/**
 * Liest ein Datum im Format `JJJJ-MM-TT`.
 *
 * @param text Wert eines Datumsfeldes.
 * @returns Mitternacht (Ortszeit) des Tages, bei ungültigem Text `null`.
 */
function vonIsoTag(text: string): Date | null {
  const treffer = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return treffer ? new Date(Number(treffer[1]), Number(treffer[2]) - 1, Number(treffer[3])) : null;
}

/** Erzeugt die Seite „Verkauf“. */
export function verkaufView(): View {
  let root: HTMLElement;
  // Eintragen
  let suche = '';
  let gewaehlt: number | null = null;
  let menge = 1;
  // Auswertung
  let zeitraum: Zeitraum = 'monat';
  const heute = tagesanfang(new Date());
  let freiVon = new Date(heute.getFullYear(), heute.getMonth(), 1);
  let freiBis = heute;
  let verkaeufe: Buchung[] = [];
  let alleZeigen = false;
  let ladeTimer = 0;

  function bereich(): { von: Date; bis: Date; label: string } {
    const jetzt = new Date();
    const tagesbeginn = tagesanfang(jetzt);
    const morgen = new Date(tagesbeginn);
    morgen.setDate(tagesbeginn.getDate() + 1);
    switch (zeitraum) {
      case 'heute':
        return { von: tagesbeginn, bis: morgen, label: `heute, ${datum(tagesbeginn.toISOString())}` };
      case 'woche': {
        const wochenanfang = new Date(tagesbeginn);
        wochenanfang.setDate(tagesbeginn.getDate() - ((tagesbeginn.getDay() + 6) % 7));
        return { von: wochenanfang, bis: morgen, label: `diese Woche (seit ${datum(wochenanfang.toISOString())})` };
      }
      case 'monat': {
        const erster = new Date(tagesbeginn.getFullYear(), tagesbeginn.getMonth(), 1);
        return {
          von: erster,
          bis: morgen,
          label: `im ${tagesbeginn.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}`,
        };
      }
      case 'frei': {
        const bis = new Date(freiBis);
        bis.setDate(bis.getDate() + 1);
        return { von: freiVon, bis, label: `vom ${datum(freiVon.toISOString())} bis ${datum(freiBis.toISOString())}` };
      }
    }
  }

  // ---------- Verkauf eintragen ----------

  function renderEintragen(): void {
    const ziel = element<HTMLElement>(root, '#vk-auswahl');
    const teil = gewaehlt !== null ? store.teil(gewaehlt) : undefined;
    const sucheFeld = element<HTMLElement>(root, '#vk-suche-box');
    sucheFeld.hidden = !!teil;

    if (teil) {
      const neu = teil.bestand - menge;
      ziel.innerHTML = `
        <div class="vk-gewaehlt">
          <div class="vk-teil">
            <span class="mini-label">Teil</span>
            ${teil.marke ? `<span class="teil-marke">${esc(teil.marke)}</span>` : ''}<div class="vk-teil-name">${esc(teil.bezeichnung)}</div>
            <button type="button" class="link-knopf" data-vk-aendern>anderes Teil wählen</button>
          </div>
          <div class="feld">
            <span class="label">Auf Lager</span>
            <span class="bestand-zahl bestand-${status(teil.bestand)}">${zahl(teil.bestand)}</span>
          </div>
          <div class="feld">
            <label for="vk-menge">Menge</label>
            <div class="buchen">
              <button type="button" class="btn-rund btn-rund-gross" data-vk-schritt="-1" aria-label="Weniger">−</button>
              <input id="vk-menge" type="number" min="1" step="1" inputmode="numeric" class="menge menge-mittel" value="${menge}" data-zurueckhalten>
              <button type="button" class="btn-rund btn-rund-gross" data-vk-schritt="1" aria-label="Mehr">+</button>
            </div>
          </div>
          <button type="submit" class="btn btn-primaer btn-gross">Als verkauft eintragen</button>
        </div>
        <p class="grau" id="vk-vorschau">Der Lagerbestand sinkt dabei automatisch: <strong class="${neu < 0 ? 'text-rot' : 'dunkel'}">${zahl(teil.bestand)} → ${zahl(neu)}</strong></p>`;
      return;
    }

    const suchtext = suche.trim();
    if (!suchtext) {
      ziel.innerHTML = store.teile.length
        ? '<p class="hinweis">Teil suchen und anklicken.</p>'
        : '<p class="hinweis">Noch keine Teile im Lager. <a href="#/teil/neu">Erstes Teil anlegen</a></p>';
      return;
    }
    const treffer = store.teile
      .filter((kandidat) => passtZuSuche(kandidat, store.kategorie(kandidat.kategorie_id), suchtext))
      .slice(0, MAX_VORSCHLAEGE);
    ziel.innerHTML = treffer.length
      ? `<div class="treffer-liste treffer-raster">${treffer
          .map(
            (eintrag) => `<button type="button" class="treffer-knopf" data-vk-waehle="${eintrag.id}">
              <span>${eintrag.marke ? `<span class="teil-marke">${esc(eintrag.marke)}</span>` : ''}<span class="treffer-name">${esc(eintrag.bezeichnung)}</span><span class="treffer-ort">${esc(
                [store.kategorie(eintrag.kategorie_id)?.name, eintrag.lagerort ? `Lagerort ${eintrag.lagerort}` : '']
                  .filter(Boolean)
                  .join(' · '),
              )}</span></span>
              <span class="treffer-zahl treffer-${status(eintrag.bestand)}">${zahl(eintrag.bestand)}</span>
            </button>`,
          )
          .join('')}</div>`
      : `<p class="hinweis">Nichts gefunden für „${esc(suchtext)}“.</p>`;
  }

  // ---------- Auswertung ----------

  function renderAuswertung(): void {
    const auswahl = bereich();
    element<HTMLElement>(root, '#vk-titel').textContent = `Verkauft ${auswahl.label}`;
    root.querySelectorAll<HTMLButtonElement>('[data-zeitraum]').forEach((knopf) => {
      knopf.setAttribute('aria-pressed', String(knopf.dataset.zeitraum === zeitraum));
    });
    element<HTMLElement>(root, '#vk-frei').hidden = zeitraum !== 'frei';

    const summe = verkaeufe.reduce((zwischensumme, buchung) => zwischensumme + -buchung.menge, 0);
    const nachTeil = new Map<string, { name: string; kat: string; menge: number }>();
    verkaeufe.forEach((buchung) => {
      const key = buchung.teil_id !== null ? `id:${buchung.teil_id}` : `name:${buchung.teil_bezeichnung}`;
      const aktuell = buchung.teil_id !== null ? store.teil(buchung.teil_id) : undefined;
      const eintrag = nachTeil.get(key) ?? {
        name: aktuell?.bezeichnung ?? buchung.teil_bezeichnung,
        kat: (aktuell ? store.kategorie(aktuell.kategorie_id)?.name : buchung.kategorie_name) ?? '',
        menge: 0,
      };
      eintrag.menge += -buchung.menge;
      nachTeil.set(key, eintrag);
    });
    const rangliste = [...nachTeil.values()].sort(
      (erster, zweiter) => zweiter.menge - erster.menge || erster.name.localeCompare(zweiter.name),
    );
    const top = rangliste[0];

    element<HTMLElement>(root, '#vk-kacheln').innerHTML = `
      <div class="karte kachel-stat"><span class="grau fett">Teile verkauft</span>
        <span class="kachel-zahl">${zahl(summe)} <span class="kachel-einheit">Stück</span></span></div>
      <div class="karte kachel-stat"><span class="grau fett">Verkäufe</span>
        <span class="kachel-zahl">${zahl(verkaeufe.length)}</span></div>
      <div class="karte kachel-stat"><span class="grau fett">Am meisten verkauft</span>
        ${top ? `<span class="kachel-top">${esc(top.name)}</span><span class="grau">${zahl(top.menge)} Stück</span>` : '<span class="kachel-top grau">–</span>'}
      </div>`;

    element<HTMLElement>(root, '#vk-nach-teil').innerHTML = rangliste.length
      ? `${rangliste
          .map(
            (eintrag) => `<div class="summen-zeile">
              <div><div class="fett">${esc(eintrag.name)}</div><div class="grau klein">${esc(eintrag.kat)}</div></div>
              <span class="zahl-gross">${zahl(eintrag.menge)}</span>
            </div>`,
          )
          .join('')}
        <div class="summen-zeile summen-total"><span class="fett">Summe</span><span class="zahl-gross">${zahl(summe)}</span></div>`
      : '<p class="karte-leer">In diesem Zeitraum wurde nichts verkauft.</p>';

    const liste = alleZeigen ? verkaeufe : verkaeufe.slice(0, MAX_EINZELNE_VERKAEUFE);
    element<HTMLElement>(root, '#vk-einzeln').innerHTML = verkaeufe.length
      ? `${liste
          .map(
            (buchung) => `<div class="verkauf-zeile">
              <div class="grau klein"><div class="fett dunkel">${esc(datum(buchung.erstellt_am).slice(0, KURZDATUM_ZEICHEN))}</div>${esc(zeit(buchung.erstellt_am))}</div>
              <div class="fett">${esc(buchung.teil_bezeichnung)}</div>
              <span class="zahl-mittel rechts">${zahl(-buchung.menge)}</span>
              <button type="button" class="btn btn-klein" data-vk-storno="${buchung.id}" title="Verkauf rückgängig machen">Rückgängig</button>
            </div>`,
          )
          .join('')}
        ${
          verkaeufe.length > 15 && !alleZeigen
            ? `<div class="liste-fuss"><button type="button" class="link-knopf" data-vk-alle>Alle ${verkaeufe.length} Verkäufe anzeigen</button></div>`
            : ''
        }`
      : '<p class="karte-leer">Keine Verkäufe in diesem Zeitraum.</p>';
  }

  async function ladeVerkaeufe(): Promise<void> {
    const auswahl = bereich();
    try {
      verkaeufe = await backend.buchungen({
        arten: ['verkauf'],
        von: auswahl.von,
        bis: auswahl.bis,
        nurAktive: true,
        limit: ABFRAGE_LIMIT,
      });
      renderAuswertung();
    } catch (fehler) {
      toast(fehlerText(fehler), { fehler: true });
    }
  }

  return {
    mount(wurzel) {
      root = wurzel;
      root.innerHTML = `
        <div class="seiten-kopf"><h1>Verkauf</h1></div>
        <form class="karte karte-polster stapel" id="vk-form" aria-labelledby="vk-eintragen">
          <h2 id="vk-eintragen" class="h-klein">Verkauf eintragen</h2>
          <div class="suche-feld suche-feld-klein" id="vk-suche-box">
            <label for="vk-suche" class="nur-sr">Teil suchen</label>
            <span class="suche-icon">${ICON.suche}</span>
            <input id="vk-suche" type="search" class="input" autocomplete="off" placeholder="Welches Teil wurde verkauft? Name, Artikelnummer …">
          </div>
          <div id="vk-auswahl"></div>
        </form>

        <section class="stapel">
          <div class="seiten-kopf seiten-kopf-klein">
            <h2 class="h-gross" id="vk-titel">Verkauft</h2>
            <div class="segment" role="group" aria-label="Zeitraum">
              <button type="button" data-zeitraum="heute">Heute</button>
              <button type="button" data-zeitraum="woche">Diese Woche</button>
              <button type="button" data-zeitraum="monat">Dieser Monat</button>
              <button type="button" data-zeitraum="frei">Zeitraum wählen …</button>
            </div>
          </div>
          <div class="frei-zeitraum" id="vk-frei" hidden>
            <div class="feld"><label for="vk-von">Von</label><input id="vk-von" type="date" class="input" value="${isoTag(freiVon)}"></div>
            <div class="feld"><label for="vk-bis">Bis</label><input id="vk-bis" type="date" class="input" value="${isoTag(freiBis)}"></div>
          </div>
          <div class="kacheln kacheln-3" id="vk-kacheln"></div>
          <div class="zwei-spalten zwei-spalten-gleich">
            <section class="karte karte-liste">
              <div class="karte-kopf"><h3>Nach Teil</h3></div>
              <div id="vk-nach-teil"></div>
            </section>
            <section class="karte karte-liste">
              <div class="karte-kopf"><h3>Einzelne Verkäufe</h3></div>
              <div id="vk-einzeln"></div>
            </section>
          </div>
        </section>`;

      const sucheInput = element<HTMLInputElement>(root, '#vk-suche');
      sucheInput.addEventListener('input', () => {
        suche = sucheInput.value;
        renderEintragen();
      });

      root.addEventListener('click', async (ereignis) => {
        const ziel = ereignis.target as HTMLElement;
        const wahl = ziel.closest<HTMLElement>('[data-vk-waehle]');
        if (wahl) {
          gewaehlt = Number(wahl.dataset.vkWaehle);
          menge = 1;
          renderEintragen();
          root.querySelector<HTMLInputElement>('#vk-menge')?.select();
          return;
        }
        if (ziel.closest('[data-vk-aendern]')) {
          gewaehlt = null;
          renderEintragen();
          sucheInput.focus();
          sucheInput.select();
          return;
        }
        const schritt = ziel.closest<HTMLElement>('[data-vk-schritt]');
        if (schritt) {
          menge = Math.max(1, menge + Number(schritt.dataset.vkSchritt));
          renderEintragen();
          return;
        }
        const zeitraumKnopf = ziel.closest<HTMLElement>('[data-zeitraum]');
        if (zeitraumKnopf) {
          zeitraum = zeitraumKnopf.dataset.zeitraum as Zeitraum;
          alleZeigen = false;
          renderAuswertung();
          void ladeVerkaeufe();
          return;
        }
        if (ziel.closest('[data-vk-alle]')) {
          alleZeigen = true;
          renderAuswertung();
          return;
        }
        const storno = ziel.closest<HTMLElement>('[data-vk-storno]');
        if (storno) {
          const buchung = verkaeufe.find((kandidat) => kandidat.id === Number(storno.dataset.vkStorno));
          if (buchung) {
            await stornierenMitMeldung(buchung);
            void ladeVerkaeufe();
          }
        }
      });

      root.addEventListener('input', (ereignis) => {
        const eingabe = ereignis.target as HTMLInputElement;
        if (eingabe.id === 'vk-menge') {
          menge = Math.max(0, ganzzahl(eingabe.value, 0));
          const teil = gewaehlt !== null ? store.teil(gewaehlt) : undefined;
          const vorschau = root.querySelector<HTMLElement>('#vk-vorschau strong');
          if (teil && vorschau) {
            vorschau.textContent = `${zahl(teil.bestand)} → ${zahl(teil.bestand - menge)}`;
            vorschau.className = teil.bestand - menge < 0 ? 'text-rot' : 'dunkel';
          }
        }
      });

      root.addEventListener('change', (ereignis) => {
        const eingabe = ereignis.target as HTMLInputElement;
        if (eingabe.id === 'vk-von' || eingabe.id === 'vk-bis') {
          const von = vonIsoTag(element<HTMLInputElement>(root, '#vk-von').value);
          const bis = vonIsoTag(element<HTMLInputElement>(root, '#vk-bis').value);
          if (von && bis) {
            [freiVon, freiBis] = von <= bis ? [von, bis] : [bis, von];
            void ladeVerkaeufe();
          }
        }
      });

      element<HTMLFormElement>(root, '#vk-form').addEventListener('submit', async (ereignis) => {
        ereignis.preventDefault();
        const teil = gewaehlt !== null ? store.teil(gewaehlt) : undefined;
        if (!teil) return;
        if (menge <= 0) {
          toast('Bitte eine Menge größer als 0 eingeben.', { fehler: true });
          return;
        }
        const buchung = await verkaufen(teil, menge);
        if (buchung) {
          gewaehlt = null;
          menge = 1;
          suche = '';
          sucheInput.value = '';
          renderEintragen();
          sucheInput.focus();
          void ladeVerkaeufe();
        }
      });

      renderEintragen();
      renderAuswertung();
      void ladeVerkaeufe();
      sucheInput.focus();
    },
    update() {
      renderEintragen();
      window.clearTimeout(ladeTimer);
      ladeTimer = window.setTimeout(() => void ladeVerkaeufe(), AUSWERTUNG_VERZOEGERUNG_MS);
    },
    unmount() {
      window.clearTimeout(ladeTimer);
    },
  };
}
