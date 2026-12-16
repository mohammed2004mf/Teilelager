/**
 * Integrationstests: echte Seiten (Lagerliste, Bestand ändern, Verkauf) zusammen mit Store,
 * Buchungsablauf und Demo-Backend. Nur Rückfrage und Meldung sind durch Testdoubles ersetzt.
 * Die Tests bedienen die Seiten über das DOM (Klicks, Eingaben) wie ein Mitarbeiter und prüfen
 * die Anzeige sowie den Datenstand im Backend.
 *
 * Teststufe: Integrationstest (QS I, Folie 12). Bekannte Fehler sind mit `it.fails` markiert
 * und im Testbericht verzeichnet.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { neuesLager, eingabe as teilEingabe } from '../hilfen';

const frage = vi.fn<() => Promise<boolean>>();
const toast = vi.fn();
vi.mock('../../src/ui/modal', () => ({ frage }));
vi.mock('../../src/ui/toast', () => ({ toast }));

const BESTAND = 10;

/** Die Buchungen des Demo-Backends dauern etwa 60 ms; so lange wartet jeder Test auf nachlaufende Buchungen. */
const NACHLAUF_MS = 250;
const warten = (ms: number) => new Promise((fertig) => setTimeout(fertig, ms));

afterEach(async () => {
  await warten(NACHLAUF_MS);
});

beforeEach(() => {
  frage.mockReset();
  toast.mockReset();
  document.body.innerHTML = '';
});

/** Lager mit einem Teil und die drei Seiten, jeweils in einen eigenen Container eingehängt. */
async function aufbau(bestand = BESTAND) {
  const lager = await neuesLager(bestand);
  const { lagerlisteView } = await import('../../src/views/lagerliste');
  const { zugangView } = await import('../../src/views/zugang');
  const { verkaufView } = await import('../../src/views/verkauf');
  const mounten = (seite: { mount(wurzel: HTMLElement): void }) => {
    const wurzel = document.createElement('div');
    document.body.append(wurzel);
    seite.mount(wurzel);
    return wurzel;
  };
  return { ...lager, lagerlisteView, zugangView, verkaufView, mounten };
}

/** Wartet, bis die Bedingung erfüllt ist (die Seiten laden und zeichnen asynchron). */
const warteAuf = (bedingung: () => void) => vi.waitFor(bedingung, { timeout: 2000 });

/** Klickt ein Element und gibt den Seiten Zeit, die Buchung abzuschließen. */
function klick(element: Element | null): void {
  if (!element) throw new Error('Element nicht gefunden');
  (element as HTMLElement).click();
}

describe('IT-01 Schnellbuchung in der Lagerliste (US-10, US-05, UC-01, UC-03)', () => {
  it('zeigt das Teil mit seinem Bestand', async () => {
    const { lagerlisteView, mounten } = await aufbau();
    const wurzel = mounten(lagerlisteView());
    await warteAuf(() => expect(wurzel.textContent).toContain('Ölfilter W 712'));
    expect(wurzel.querySelector('.bestand-zahl')?.textContent).toBe(String(BESTAND));
  });

  it('Verkauf mit „−“ senkt den Bestand in Anzeige, Store und Backend', async () => {
    const { lagerlisteView, mounten, store, id, aktuell } = await aufbau();
    const seite = lagerlisteView();
    const wurzel = mounten(seite);
    klick(wurzel.querySelector('[data-buchen="verkauf"]'));
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(BESTAND - 1));
    seite.update();
    expect(wurzel.querySelector('.bestand-zahl')?.textContent).toBe(String(BESTAND - 1));
    expect((await aktuell()).bestand).toBe(BESTAND - 1);
  });

  it('Zugang mit „+“ und Menge 4 erhöht den Bestand um 4', async () => {
    const { lagerlisteView, mounten, store, id, aktuell } = await aufbau();
    const wurzel = mounten(lagerlisteView());
    const mengenfeld = wurzel.querySelector<HTMLInputElement>('input.menge');
    if (!mengenfeld) throw new Error('Mengenfeld fehlt');
    mengenfeld.value = '4';
    klick(wurzel.querySelector('[data-buchen="zugang"]'));
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(BESTAND + 4));
    expect((await aktuell()).bestand).toBe(BESTAND + 4);
  });

  it('Verkauf über den Bestand hinaus: bucht erst nach bestätigter Rückfrage', async () => {
    frage.mockResolvedValue(true);
    const { lagerlisteView, mounten, store, id } = await aufbau(2);
    const wurzel = mounten(lagerlisteView());
    const mengenfeld = wurzel.querySelector<HTMLInputElement>('input.menge');
    if (!mengenfeld) throw new Error('Mengenfeld fehlt');
    mengenfeld.value = '5';
    klick(wurzel.querySelector('[data-buchen="verkauf"]'));
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(-3));
    expect(frage).toHaveBeenCalledOnce();
  });

  it('Verkauf über den Bestand hinaus: abgelehnte Rückfrage ändert nichts', async () => {
    frage.mockResolvedValue(false);
    const { lagerlisteView, mounten, aktuell } = await aufbau(2);
    const wurzel = mounten(lagerlisteView());
    const mengenfeld = wurzel.querySelector<HTMLInputElement>('input.menge');
    if (!mengenfeld) throw new Error('Mengenfeld fehlt');
    mengenfeld.value = '5';
    klick(wurzel.querySelector('[data-buchen="verkauf"]'));
    await warteAuf(() => expect(frage).toHaveBeenCalledOnce());
    expect((await aktuell()).bestand).toBe(2);
  });

  // TC-02, Issue #42 (behoben): Menge 0 und negative Mengen buchen nichts und zeigen einen Hinweis.
  it.each(['0', '-3'])('Menge %s bucht nichts und zeigt einen Hinweis (#42)', async (eingabe) => {
    const { lagerlisteView, mounten, store, id } = await aufbau();
    const wurzel = mounten(lagerlisteView());
    const mengenfeld = wurzel.querySelector<HTMLInputElement>('input.menge');
    if (!mengenfeld) throw new Error('Mengenfeld fehlt');
    mengenfeld.value = eingabe;
    klick(wurzel.querySelector('[data-buchen="verkauf"]'));
    klick(wurzel.querySelector('[data-buchen="zugang"]'));
    await warten(NACHLAUF_MS);
    expect(store.teil(id)?.bestand).toBe(BESTAND);
    expect(toast).toHaveBeenCalledWith('Bitte eine Menge größer als 0 eingeben.', { fehler: true });
  });
});

describe('IT-05 Filter in der Lagerliste (US-08)', () => {
  // TC-20, Issue #43 (behoben): „Filter zurücksetzen“ ist auch bei Treffern erreichbar.
  it('Filter zurücksetzen erscheint bei aktivem Filter und stellt alle Teile wieder her (#43)', async () => {
    const { lagerlisteView, mounten, backend, store } = await aufbau();
    await backend.teilAnlegen(teilEingabe({ bezeichnung: 'Bremsbelag' }));
    await store.laden();
    const wurzel = mounten(lagerlisteView());
    const knopf = wurzel.querySelector<HTMLElement>('#filter-zuruecksetzen');
    expect(knopf?.hidden).toBe(true);
    const suche = wurzel.querySelector<HTMLInputElement>('#lager-suche');
    if (!suche) throw new Error('Suchfeld fehlt');
    suche.value = 'Bremsbelag';
    suche.dispatchEvent(new Event('input', { bubbles: true }));
    expect(knopf?.hidden).toBe(false);
    expect(wurzel.querySelectorAll('[data-teil-id]')).toHaveLength(1);
    klick(knopf);
    expect(knopf?.hidden).toBe(true);
    expect(suche.value).toBe('');
    expect(wurzel.querySelectorAll('[data-teil-id]')).toHaveLength(2);
  });
});

describe('IT-02 Seite „Bestand ändern“ (US-05, US-06, UC-03, UC-04)', () => {
  /** Wählt das Teil in der Trefferliste und setzt die Menge. */
  async function waehle(wurzel: HTMLElement, menge: number) {
    await warteAuf(() => expect(wurzel.querySelector('[data-waehle]')).not.toBeNull());
    klick(wurzel.querySelector('[data-waehle]'));
    const feld = wurzel.querySelector<HTMLInputElement>('#zugang-menge');
    if (!feld) throw new Error('Mengenfeld fehlt');
    feld.value = String(menge);
    feld.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** Schickt das Formular mit dem gewünschten Knopf („plus“ oder „minus“) ab. */
  function absenden(wurzel: HTMLElement, richtung: 'plus' | 'minus') {
    const knopf = wurzel.querySelector<HTMLButtonElement>(`#zugang-form [data-richtung="${richtung}"]`);
    if (!knopf) throw new Error('Knopf fehlt');
    const form = wurzel.querySelector<HTMLFormElement>('#zugang-form');
    form?.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: knopf }));
  }

  it('Hinzufügen erhöht den Bestand und zeigt die Rückmeldung', async () => {
    const { zugangView, mounten, store, id, aktuell } = await aufbau();
    const wurzel = mounten(zugangView(null));
    await waehle(wurzel, 5);
    absenden(wurzel, 'plus');
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(BESTAND + 5));
    await warteAuf(() => expect(wurzel.textContent).toContain('5 hinzugefügt'));
    expect((await aktuell()).bestand).toBe(BESTAND + 5);
  });

  it('Wegnehmen senkt den Bestand und wird nicht als Verkauf gezählt', async () => {
    const { zugangView, mounten, store, id, backend } = await aufbau();
    const wurzel = mounten(zugangView(null));
    await waehle(wurzel, 3);
    absenden(wurzel, 'minus');
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(BESTAND - 3));
    const verkaeufe = await backend.buchungen({ arten: ['verkauf'] });
    expect(verkaeufe).toHaveLength(0);
  });

  it('Nachzählen setzt den Bestand auf den eingetragenen Wert', async () => {
    const { zugangView, mounten, store, id } = await aufbau();
    const wurzel = mounten(zugangView(id));
    await warteAuf(() => expect(wurzel.querySelector('#korrektur-form')).not.toBeNull());
    const feld = wurzel.querySelector<HTMLInputElement>('#gezaehlt');
    if (!feld) throw new Error('Feld fehlt');
    feld.value = '7';
    wurzel
      .querySelector<HTMLFormElement>('#korrektur-form')
      ?.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(7));
  });

  it('Bestand = Startbestand + Zugänge − Verkäufe aus dem Verlauf (NFR-06)', async () => {
    const { lagerlisteView, mounten, backend, store, id } = await aufbau(0);
    const wurzel = mounten(lagerlisteView());
    const zugaenge = ['zugang', 'zugang', 'verkauf', 'zugang', 'verkauf'].filter((art) => art === 'zugang').length;
    let erwartet = 0;
    for (const art of ['zugang', 'zugang', 'verkauf', 'zugang', 'verkauf']) {
      erwartet += art === 'zugang' ? 1 : -1;
      klick(wurzel.querySelector(`[data-buchen="${art}"]`));
      await warteAuf(() => expect(store.teil(id)?.bestand).toBe(erwartet));
    }
    const verlauf = await backend.buchungen({ arten: ['verkauf'] });
    const verkauft = verlauf.reduce((zwischensumme, buchung) => zwischensumme + buchung.menge, 0);
    expect(verlauf).toHaveLength(2);
    expect(store.teil(id)?.bestand).toBe(zugaenge + verkauft);
  });
});

/** Tippt den Suchtext in das Suchfeld der Verkaufsseite. */
function sucheTeil(wurzel: HTMLElement): void {
  const feld = wurzel.querySelector<HTMLInputElement>('#vk-suche');
  if (!feld) throw new Error('Suchfeld fehlt');
  feld.value = 'Ölfilter';
  feld.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('IT-03 Verkauf erfassen, auswerten und rückgängig machen (US-10, US-12, US-13, UC-01, UC-02, UC-06)', () => {
  it('Verkauf auf der Verkaufsseite erscheint in der Auswertung', async () => {
    const { verkaufView, mounten, store, id } = await aufbau();
    const wurzel = mounten(verkaufView());
    sucheTeil(wurzel);
    await warteAuf(() => expect(wurzel.querySelector('[data-vk-waehle]')).not.toBeNull());
    klick(wurzel.querySelector('[data-vk-waehle]'));
    klick(wurzel.querySelector('[data-vk-schritt="1"]'));
    wurzel
      .querySelector<HTMLFormElement>('#vk-form')
      ?.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(BESTAND - 2));
    await warteAuf(() => expect(wurzel.querySelector('#vk-einzeln')?.textContent).toContain('Ölfilter W 712'));
    expect(wurzel.querySelector('#vk-kacheln')?.textContent).toContain('2');
  });

  it('Rückgängig stellt den Bestand wieder her und die Auswertung wird leer', async () => {
    frage.mockResolvedValue(true);
    const { verkaufView, mounten, store, id, backend } = await aufbau();
    await backend.buchen(id, 'verkauf', 3);
    await store.laden();
    const wurzel = mounten(verkaufView());
    await warteAuf(() => expect(wurzel.querySelector('[data-vk-storno]')).not.toBeNull());
    klick(wurzel.querySelector('[data-vk-storno]'));
    await warteAuf(() => expect(store.teil(id)?.bestand).toBe(BESTAND));
    await warteAuf(() => expect(wurzel.querySelector('#vk-einzeln')?.textContent).toContain('Keine Verkäufe'));
  });

  it('Abgelehnte Rückfrage lässt den Verkauf bestehen', async () => {
    frage.mockResolvedValue(false);
    const { verkaufView, mounten, store, id, backend } = await aufbau();
    await backend.buchen(id, 'verkauf', 3);
    await store.laden();
    const wurzel = mounten(verkaufView());
    await warteAuf(() => expect(wurzel.querySelector('[data-vk-storno]')).not.toBeNull());
    klick(wurzel.querySelector('[data-vk-storno]'));
    await warteAuf(() => expect(frage).toHaveBeenCalledOnce());
    expect(store.teil(id)?.bestand).toBe(BESTAND - 3);
  });
});

describe('IT-04 Zwei Geräte (NFR-06, Q-03)', () => {
  // TC-01, Issue #41: „Wegnehmen“ schreibt einen absoluten Wert; die zweite Buchung überschreibt die erste.
  it.fails('gleichzeitiges Wegnehmen auf zwei Geräten verliert keine Buchung (bekannter Fehler #41)', async () => {
    const { zugangView, mounten, id, aktuell } = await aufbau();
    const geraetA = mounten(zugangView(id));
    const geraetB = mounten(zugangView(id));
    await warteAuf(() => expect(geraetA.querySelector('#zugang-form')).not.toBeNull());
    await warteAuf(() => expect(geraetB.querySelector('#zugang-form')).not.toBeNull());
    for (const geraet of [geraetA, geraetB]) {
      const knopf = geraet.querySelector<HTMLButtonElement>('#zugang-form [data-richtung="minus"]');
      geraet
        .querySelector<HTMLFormElement>('#zugang-form')
        ?.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: knopf }));
    }
    await warten(NACHLAUF_MS);
    expect((await aktuell()).bestand).toBe(BESTAND - 2);
  });
});
