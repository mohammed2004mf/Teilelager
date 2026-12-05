/**
 * Modul: src/views/teilForm.ts
 *
 * Seite „Teil anlegen / bearbeiten“: Formular mit den Feldern der Kategorie-Vorlage, Anfangsbestand und Löschen.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { backend } from '../backend';
import { store } from '../store';
import type { Kategorie, Teil, TeilEingabe, View, Vorlage } from '../types';
import { element } from '../ui/dom';
import { frage } from '../ui/modal';
import { toast } from '../ui/toast';
import { esc, fehlerText, ganzzahl, leerZuNull, reifenGroesse, zahl, zahlOderNull } from '../util';

/**
 * Baut ein beschriftetes Eingabefeld des Formulars.
 *
 * @param name Name des Feldes; zugleich Spaltenname und Teil der Element-ID `f-<name>`.
 * @param label Beschriftung (wird maskiert).
 * @param wert Vorbelegung.
 * @param optionen Typ, Platzhalter, Breite, Zusatz in Klammern, Pflichtfeld, große Zahl und Hilfetext.
 * @returns HTML des Feldes.
 */
function feld(
  name: string,
  label: string,
  wert: string | number | null | undefined,
  optionen: {
    typ?: string;
    platzhalter?: string;
    breit?: boolean;
    zusatz?: string;
    pflicht?: boolean;
    gross?: boolean;
    hilfe?: string;
  } = {},
): string {
  return `<div class="feld${optionen.breit ? ' feld-breit' : ''}">
    <label for="f-${name}">${esc(label)}${optionen.zusatz ? ` <span class="label-zusatz">${esc(optionen.zusatz)}</span>` : ''}</label>
    <input id="f-${name}" name="${name}" type="${optionen.typ ?? 'text'}" class="input${optionen.gross ? ' input-zahl-gross' : ''}"
      value="${esc(wert ?? '')}"${optionen.platzhalter ? ` placeholder="${esc(optionen.platzhalter)}"` : ''}${optionen.pflicht ? ' required' : ''}
      ${optionen.typ === 'number' ? 'step="any" inputmode="decimal"' : ''}>
    ${optionen.hilfe ? `<span class="feld-hilfe">${esc(optionen.hilfe)}</span>` : ''}
  </div>`;
}

/**
 * Baut die Zusatzfelder der Vorlage einer Kategorie (Öl, Filter, Reifen).
 *
 * @param vorlage Vorlage der gewählten Kategorie.
 * @param werte Vorbelegung der Felder.
 * @returns HTML der Zusatzfelder; leer bei der Standardvorlage.
 */
function spezialHtml(vorlage: Vorlage, werte: Partial<Teil>): string {
  switch (vorlage) {
    case 'oel':
      return `<section class="karte karte-polster karte-akzent stapel">
        <h2 class="h-klein">Angaben zum Öl / zur Flüssigkeit</h2>
        <div class="feld-raster">
          ${feld('viskositaet', 'Viskosität', werte.viskositaet, { platzhalter: 'z. B. 5W-30' })}
          ${feld('freigabe', 'Freigabe', werte.freigabe, { platzhalter: 'z. B. VW 504 00 / 507 00' })}
          ${feld('gebinde', 'Gebindegröße', werte.gebinde, { platzhalter: 'z. B. 5 L' })}
        </div>
      </section>`;
    case 'filter':
      return `<section class="karte karte-polster karte-akzent stapel">
        <h2 class="h-klein">Angaben zum Filter</h2>
        <div class="feld-raster">
          ${feld('hersteller', 'Hersteller', werte.hersteller, { platzhalter: 'z. B. MANN, MAHLE, BOSCH' })}
        </div>
      </section>`;
    case 'reifen': {
      const saison = werte.saison ?? null;
      const radio = (wert: string) =>
        `<label class="wahl-chip"><input type="radio" name="saison" value="${wert}"${saison === wert ? ' checked' : ''}>${wert}</label>`;
      return `<section class="karte karte-polster karte-akzent stapel">
        <h2 class="h-klein">Angaben zum Reifen</h2>
        <div class="feld-raster feld-raster-3">
          ${feld('breite', 'Breite', werte.breite, { typ: 'number', zusatz: '(mm)', platzhalter: 'z. B. 205', gross: true })}
          ${feld('hoehe', 'Höhe', werte.hoehe, { typ: 'number', zusatz: '(Querschnitt in %)', platzhalter: 'z. B. 55', gross: true })}
          ${feld('zoll', 'Zoll', werte.zoll, { zusatz: '(Felgendurchmesser)', platzhalter: 'z. B. 16 oder R16C', gross: true })}
        </div>
        <p class="grau">Ergibt die Reifengröße: <strong class="dunkel" id="reifen-vorschau">${esc(
          reifenGroesse({
            breite: werte.breite ?? null,
            hoehe: werte.hoehe ?? null,
            zoll: werte.zoll ?? null,
            reifen_index: werte.reifen_index ?? null,
          }) || '–',
        )}</strong></p>
        <div class="feld-raster">
          ${feld('reifen_index', 'Last-/Geschwindigkeitsindex', werte.reifen_index, { platzhalter: 'z. B. 91V' })}
          ${feld('dot', 'DOT (Woche/Jahr)', werte.dot, { platzhalter: 'z. B. 2325' })}
        </div>
        <fieldset class="feldgruppe">
          <legend>Saison</legend>
          <div class="chip-reihe">${radio('Sommer')}${radio('Winter')}${radio('Ganzjahr')}${radio('Wild')}</div>
        </fieldset>
      </section>`;
    }
    default:
      return '';
  }
}

/**
 * Erzeugt das Formular.
 * @param teilId Zu bearbeitendes Teil; `null` legt ein neues Teil an.
 */
export function teilFormView(teilId: number | null): View {
  let root: HTMLElement;
  const istNeu = teilId === null;
  // Beim "Speichern und nächstes" die Kategorie behalten
  let letzteKategorie: number | null = null;

  function vorlageVon(katId: number): Vorlage {
    return store.kategorie(katId)?.vorlage ?? 'standard';
  }

  function render(): void {
    const werte: Partial<Teil> | undefined = teilId === null ? {} : store.teil(teilId);
    if (!werte) {
      root.innerHTML = `<section class="karte leer-zustand"><h2>Teil nicht gefunden</h2>
        <p>Vielleicht wurde es gerade gelöscht.</p><a href="#/lager" class="btn">Zur Lagerliste</a></section>`;
      return;
    }
    if (store.kategorien.length === 0) {
      root.innerHTML = `<section class="karte leer-zustand"><h2>Zuerst eine Kategorie anlegen</h2>
        <p>Jedes Teil gehört zu einer Kategorie.</p><a href="#/kategorien" class="btn btn-primaer">Zu den Kategorien</a></section>`;
      return;
    }
    const katId = werte.kategorie_id ?? letzteKategorie ?? store.kategorien[0].id;
    const kats: Kategorie[] = store.kategorien;

    root.innerHTML = `
      <div class="seite-schmal stapel-gross">
        <div>
          <a href="#/lager" class="zurueck">← Zurück zur Lagerliste</a>
          <h1>${istNeu ? 'Neues Teil anlegen' : 'Teil bearbeiten'}</h1>
        </div>
        <form id="teil-form" class="stapel-gross" novalidate>
          <section class="karte karte-polster stapel">
            <h2 class="h-klein">Grunddaten</h2>
            <div class="feld-raster">
              ${feld('marke', 'Marke', werte.marke, { platzhalter: 'z. B. LIQUI MOLY, MANN, Continental' })}
              ${feld('bezeichnung', 'Bezeichnung', werte.bezeichnung, {
                zusatz: '– optional',
                platzhalter: 'z. B. Benzin System Reiniger',
                hilfe: 'Leer lassen: Der Name wird aus Kategorie und Angaben gebildet.',
              })}
              <div class="feld">
                <label for="f-kategorie">Kategorie</label>
                <select id="f-kategorie" name="kategorie_id" class="input">
                  ${kats.map((kategorie) => `<option value="${kategorie.id}"${kategorie.id === katId ? ' selected' : ''}>${esc(kategorie.name)}</option>`).join('')}
                </select>
                <span class="feld-hilfe">Die Felder darunter passen sich der Kategorie an.</span>
              </div>
              ${feld('artikelnummer', 'Artikelnummer', werte.artikelnummer, { platzhalter: 'z. B. vom Lieferschein' })}
              ${feld('lieferant', 'Lieferant', werte.lieferant)}
              ${feld('ean', 'Barcode (EAN)', werte.ean, { zusatz: '– optional' })}
            </div>
          </section>
          <div id="spezial">${spezialHtml(vorlageVon(katId), werte)}</div>
          <section class="karte karte-polster stapel">
            <h2 class="h-klein">Lager und Bestand</h2>
            <div class="feld-raster">
              ${feld('lagerort', 'Lagerort (Regal/Fach)', werte.lagerort, { platzhalter: 'z. B. B1-2' })}
              ${
                istNeu
                  ? feld('anfangsbestand', 'Anfangsbestand', 0, { typ: 'number' })
                  : `<div class="feld"><span class="label">Aktueller Bestand</span>
                      <div class="bestand-anzeige"><strong class="riesen-zahl-klein">${zahl(werte.bestand ?? 0)}</strong>
                      <a href="#/zugang/${werte.id}">Zugang / Korrektur →</a></div></div>`
              }
              <div class="feld">
                <label for="f-einheit">Einheit</label>
                <select id="f-einheit" name="einheit" class="input">
                  <option${werte.einheit !== 'Packung' ? ' selected' : ''}>Stück</option>
                  <option${werte.einheit === 'Packung' ? ' selected' : ''}>Packung</option>
                </select>
              </div>
              <div class="feld feld-breit">
                <label for="f-fahrzeuge">Passende Fahrzeuge</label>
                <textarea id="f-fahrzeuge" name="fahrzeuge" class="input" rows="2" placeholder="z. B. Golf 7, Audi A3 8V">${esc(werte.fahrzeuge ?? '')}</textarea>
              </div>
            </div>
          </section>
          <p class="form-fehler" role="alert" hidden></p>
          <div class="knopf-reihe">
            ${!istNeu ? '<button type="button" class="btn btn-gefahr-rand" data-loeschen>Teil löschen</button><span class="abstand"></span>' : ''}
            <a href="#/lager" class="btn">Abbrechen</a>
            ${istNeu ? '<button type="submit" class="btn" data-weiter="1">Speichern und nächstes Teil</button>' : ''}
            <button type="submit" class="btn btn-primaer" data-weiter="0">${istNeu ? 'Teil speichern' : 'Änderungen speichern'}</button>
          </div>
        </form>
      </div>`;
    if (istNeu) root.querySelector<HTMLInputElement>('#f-bezeichnung')?.focus();
  }

  /** Gleiche Artikelnummer oder gleiche Marke + Bezeichnung = gibt es schon */
  function findeDoppeltes(eingabe: TeilEingabe): Teil | undefined {
    const normalisiere = (text: string | null | undefined) => (text ?? '').toLowerCase().replace(/[\s\-/.]/g, '');
    return store.teile.find(
      (teil) =>
        (normalisiere(eingabe.artikelnummer) !== '' &&
          normalisiere(teil.artikelnummer) === normalisiere(eingabe.artikelnummer)) ||
        (normalisiere(teil.bezeichnung) === normalisiere(eingabe.bezeichnung) &&
          normalisiere(teil.marke) === normalisiere(eingabe.marke)),
    );
  }

  function eingabeAusForm(form: HTMLFormElement): TeilEingabe {
    const formular = new FormData(form);
    const kategorieId = Number(formular.get('kategorie_id'));
    const vorlage = vorlageVon(kategorieId);
    const ganz = (zahl: number | null) => (zahl === null ? null : Math.round(zahl));
    const eingabe: TeilEingabe = {
      kategorie_id: kategorieId,
      bezeichnung: leerZuNull(formular.get('bezeichnung')) ?? '',
      artikelnummer: leerZuNull(formular.get('artikelnummer')),
      ean: leerZuNull(formular.get('ean')),
      lieferant: leerZuNull(formular.get('lieferant')),
      lagerort: leerZuNull(formular.get('lagerort')),
      fahrzeuge: leerZuNull(formular.get('fahrzeuge')),
      einheit: formular.get('einheit') === 'Packung' ? 'Packung' : 'Stück',
      viskositaet: vorlage === 'oel' ? leerZuNull(formular.get('viskositaet')) : null,
      freigabe: vorlage === 'oel' ? leerZuNull(formular.get('freigabe')) : null,
      gebinde: vorlage === 'oel' ? leerZuNull(formular.get('gebinde')) : null,
      hersteller: vorlage === 'filter' ? leerZuNull(formular.get('hersteller')) : null,
      breite: vorlage === 'reifen' ? ganz(zahlOderNull(formular.get('breite'))) : null,
      hoehe: vorlage === 'reifen' ? ganz(zahlOderNull(formular.get('hoehe'))) : null,
      zoll: vorlage === 'reifen' ? leerZuNull(formular.get('zoll')) : null,
      reifen_index: vorlage === 'reifen' ? (leerZuNull(formular.get('reifen_index'))?.toUpperCase() ?? null) : null,
      saison: vorlage === 'reifen' ? ((leerZuNull(formular.get('saison')) as TeilEingabe['saison']) ?? null) : null,
      marke: leerZuNull(formular.get('marke')),
      dot: vorlage === 'reifen' ? leerZuNull(formular.get('dot')) : null,
    };
    // Bezeichnung ist optional; die Datenbank braucht aber einen Namen (Anzeige, Buchungen).
    if (!eingabe.bezeichnung) eingabe.bezeichnung = automatischeBezeichnung(eingabe, vorlage);
    return eingabe;
  }

  /** Name aus Kategorie und den wichtigsten Angaben, z. B. „Reifen 165/65 R15 81T“ */
  function automatischeBezeichnung(eingabe: TeilEingabe, vorlage: Vorlage): string {
    const kat = store.kategorie(eingabe.kategorie_id)?.name ?? 'Teil';
    let angabe = '';
    if (vorlage === 'reifen') angabe = reifenGroesse(eingabe);
    else if (vorlage === 'oel') angabe = [eingabe.viskositaet, eingabe.gebinde].filter(Boolean).join(' ');
    else if (vorlage === 'filter') angabe = eingabe.hersteller ?? '';
    if (!angabe) angabe = eingabe.artikelnummer ? `Art.-Nr. ${eingabe.artikelnummer}` : '';
    return angabe ? `${kat} ${angabe}` : kat;
  }

  return {
    mount(wurzel) {
      root = wurzel;
      render();

      root.addEventListener('change', (ereignis) => {
        const ziel = ereignis.target as HTMLElement;
        if (ziel.id === 'f-kategorie') {
          const katId = Number((ziel as HTMLSelectElement).value);
          const werte = teilId === null ? {} : (store.teil(teilId) ?? {});
          element<HTMLElement>(root, '#spezial').innerHTML = spezialHtml(vorlageVon(katId), werte);
        }
      });

      root.addEventListener('input', (ereignis) => {
        const eingabe = ereignis.target as HTMLInputElement;
        if (['f-breite', 'f-hoehe', 'f-zoll', 'f-reifen_index'].includes(eingabe.id)) {
          const wert = (id: string) => root.querySelector<HTMLInputElement>(`#${id}`)?.value ?? '';
          const groesse = reifenGroesse({
            breite: zahlOderNull(wert('f-breite')),
            hoehe: zahlOderNull(wert('f-hoehe')),
            zoll: wert('f-zoll').trim() || null,
            reifen_index: wert('f-reifen_index').trim().toUpperCase() || null,
          });
          const ziel = root.querySelector<HTMLElement>('#reifen-vorschau');
          if (ziel) ziel.textContent = groesse || '–';
        }
      });

      root.addEventListener('submit', async (ereignis) => {
        ereignis.preventDefault();
        const form = ereignis.target as HTMLFormElement;
        const submitter = (ereignis as SubmitEvent).submitter as HTMLButtonElement | null;
        const weiter = submitter?.dataset.weiter === '1';
        const fehler = element<HTMLElement>(root, '.form-fehler');
        const daten = eingabeAusForm(form);
        fehler.hidden = true;
        if (istNeu) {
          const vorhanden = findeDoppeltes(daten);
          if (vorhanden) {
            const kat = store.kategorie(vorhanden.kategorie_id);
            const istBestaetigt = await frage({
              titel: 'Dieses Teil gibt es schon im Lager',
              text: `<strong>${esc([vorhanden.marke, vorhanden.bezeichnung].filter(Boolean).join(' '))}</strong>${
                vorhanden.artikelnummer ? ` (Art.-Nr. ${esc(vorhanden.artikelnummer)})` : ''
              } ist bereits eingetragen${kat ? ` in „${esc(kat.name)}“` : ''}.`,
              hinweis: `Aktuell auf Lager: <strong>${zahl(vorhanden.bestand)} ${esc(vorhanden.einheit)}</strong>${
                vorhanden.lagerort ? ` · Lagerort ${esc(vorhanden.lagerort)}` : ''
              }. Neue Stückzahl bitte über „Bestand ändern“ eintragen.`,
              ja: 'Trotzdem neu anlegen',
              nein: 'Abbrechen',
              warnung: true,
            });
            if (!istBestaetigt) return;
          }
        }
        form.querySelectorAll<HTMLButtonElement>('button').forEach((knopf) => {
          knopf.disabled = true;
        });
        try {
          if (teilId === null) {
            const neu = await backend.teilAnlegen(daten);
            const anfang = ganzzahl(String(new FormData(form).get('anfangsbestand') ?? '0'), 0);
            if (anfang !== 0) await backend.korrigieren(neu.id, anfang, 'Anfangsbestand');
            await store.laden();
            store.melde('teile');
            toast(`„${daten.bezeichnung}“ wurde angelegt.`);
            if (weiter) {
              letzteKategorie = daten.kategorie_id;
              render();
            } else {
              location.hash = '#/lager';
            }
          } else {
            await backend.teilAendern(teilId, daten);
            await store.laden();
            store.melde('teile');
            toast('Änderungen gespeichert.');
            location.hash = '#/lager';
          }
        } catch (err) {
          fehler.textContent = fehlerText(err);
          fehler.hidden = false;
          form.querySelectorAll<HTMLButtonElement>('button').forEach((knopf) => {
            knopf.disabled = false;
          });
        }
      });

      root.addEventListener('click', async (ereignis) => {
        if (!(ereignis.target as HTMLElement).closest('[data-loeschen]')) return;
        if (teilId === null) return;
        const teil = store.teil(teilId);
        if (!teil) return;
        const istBestaetigt = await frage({
          titel: 'Teil löschen?',
          text: `<strong>${esc(teil.bezeichnung)}</strong> wird endgültig aus der Lagerliste entfernt.`,
          hinweis: 'Die bisherigen Verkäufe bleiben in der Verkaufsübersicht erhalten.',
          ja: 'Endgültig löschen',
          gefahr: true,
        });
        if (!istBestaetigt) return;
        try {
          await backend.teilLoeschen(teil.id);
          await store.laden();
          store.melde('teile');
          toast(`„${teil.bezeichnung}“ wurde gelöscht.`);
          location.hash = '#/lager';
        } catch (err) {
          toast(fehlerText(err), { fehler: true });
        }
      });
    },
    update() {
      // Formular nicht überschreiben, während jemand tippt.
      // Nur reagieren, wenn das bearbeitete Teil inzwischen gelöscht wurde.
      if (teilId !== null && !store.teil(teilId)) render();
    },
  };
}
