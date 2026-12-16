/**
 * Modul: src/backend.ts
 *
 * Datenzugriff: Schnittstelle `Backend` mit zwei Umsetzungen.
 *
 * - `supabaseBackend` für den echten Betrieb (REST und Datenbankfunktionen bei Supabase)
 * - `createDemoBackend()` für den Demo-Modus ohne Server (Daten im `localStorage`,
 *   Abgleich zwischen Browser-Tabs über einen `BroadcastChannel`)
 *
 * Welche Umsetzung gilt, entscheidet `istDemoModus` beim Start. Der Rest des
 * Programms kennt nur die Schnittstelle (Dependency Inversion, ADR-002).
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import type { RealtimeChannel } from '@supabase/supabase-js';
import { config } from './config';
import { supabase } from './supabase';
import type { Buchung, BuchungsArt, Kategorie, Teil, TeilEingabe, Vorlage } from './types';

/** Obergrenze der Abfragen ohne eigene Angabe; die Werkstatt hat deutlich weniger Datensätze. */
const STANDARD_LIMIT = 5000;
/** Künstliche Wartezeit im Demo-Modus, damit sich der Ablauf wie mit Netzwerk anfühlt. */
const DEMO_VERZOEGERUNG_MS = 60;
/** Erste vergebene Nummer im Demo-Modus; die Startkategorien belegen 1 bis 5. */
const DEMO_ERSTE_ID = 100;

/** Tabellen, deren Änderungen über die Live-Aktualisierung gemeldet werden. */
export type Tabelle = 'kategorien' | 'teile' | 'buchungen';

/** Filter für `Backend.buchungen`. Alle Angaben sind optional und werden verknüpft. */
export interface BuchungsFilter {
  arten?: BuchungsArt[];
  von?: Date;
  bis?: Date;
  limit?: number;
  nurAktive?: boolean;
}

/**
 * Alle Lese- und Schreibzugriffe des Programms auf die Daten.
 *
 * Fehler der Datenbank werden als Ausnahme weitergegeben; die Aufrufer übersetzen
 * sie mit `fehlerText()` in eine verständliche Meldung.
 */
export interface Backend {
  /** `true` im Demo-Modus. */
  readonly istDemo: boolean;
  /** Liefert die E-Mail-Adresse der aktuellen Sitzung oder `null`. Rest der früheren Anmeldung. */
  aktuelleEmail(): Promise<string | null>;
  /**
   * Meldet mit E-Mail und Passwort an. Rest der früheren Anmeldung, derzeit nicht aufgerufen.
   * @throws Fehler bei falschen Zugangsdaten.
   */
  anmelden(email: string, passwort: string): Promise<void>;
  /** Beendet die Sitzung. Rest der früheren Anmeldung, derzeit nicht aufgerufen. */
  abmelden(): Promise<void>;
  /** Registriert eine Funktion, die nach dem Abmelden aufgerufen wird. Rest der früheren Anmeldung. */
  beiAbmeldung(hoerer: () => void): void;

  /** Liest alle Kategorien, sortiert nach `sortierung` und Name. */
  kategorien(): Promise<Kategorie[]>;
  /** Liest alle Teile mit aktuellem Bestand. */
  teile(): Promise<Teil[]>;
  /**
   * Liest gespeicherte Buchungen, neueste zuerst.
   *
   * @param filter Arten, Zeitraum (`von` einschließlich, `bis` ausschließlich), Höchstzahl und ob nur nicht stornierte Buchungen kommen.
   */
  buchungen(filter: BuchungsFilter): Promise<Buchung[]>;

  /**
   * Legt ein Teil mit Bestand 0 an.
   * @returns Das gespeicherte Teil mit seiner neuen `id`.
   */
  teilAnlegen(daten: TeilEingabe): Promise<Teil>;
  /** Ändert die Stammdaten eines Teils; der Bestand bleibt unverändert. */
  teilAendern(id: number, daten: TeilEingabe): Promise<void>;
  /**
   * Löscht ein Teil. Gespeicherte Verkäufe bleiben erhalten und verlieren nur den Bezug zum Teil
   * (`on delete set null`).
   */
  teilLoeschen(id: number): Promise<void>;

  /**
   * Legt eine Kategorie an.
   * @throws Fehler, wenn der Name schon vergeben ist.
   */
  kategorieAnlegen(name: string, vorlage: Vorlage): Promise<void>;
  /**
   * Benennt eine Kategorie um.
   * @throws Fehler, wenn der Name schon vergeben ist.
   */
  kategorieUmbenennen(id: number, name: string): Promise<void>;
  /**
   * Löscht eine Kategorie.
   * @throws Fehler, solange noch Teile zu ihr gehören (`on delete restrict`).
   */
  kategorieLoeschen(id: number): Promise<void>;

  /**
   * Bucht einen Verkauf oder Zugang über die Datenbankfunktion `buchen`.
   *
   * Die Datenbank sperrt dabei die Zeile des Teils, sodass gleichzeitige
   * Buchungen nacheinander ablaufen (ADR-003). Nur Verkäufe werden gespeichert.
   * @param teilId Betroffenes Teil.
   * @param art `verkauf` verringert, `zugang` erhöht den Bestand.
   * @param menge Positive Stückzahl.
   * @param notiz Optionaler Vermerk.
   * @returns Die Buchung mit dem neuen Bestand in `bestand_nachher`.
   * @throws Fehler bei Menge ≤ 0 oder unbekanntem Teil.
   */
  buchen(teilId: number, art: 'zugang' | 'verkauf', menge: number, notiz?: string): Promise<Buchung>;
  /**
   * Setzt den Bestand auf einen Zielwert (Nachzählen, Wegnehmen, Anfangsbestand).
   *
   * @param neuerBestand Absoluter Zielwert, nicht die Differenz.
   * @returns Die Korrektur mit dem neuen Bestand oder `null`, wenn sich nichts geändert hat.
   * @throws Fehler bei unbekanntem Teil.
   */
  korrigieren(teilId: number, neuerBestand: number, notiz?: string): Promise<Buchung | null>;
  /**
   * Nimmt eine Menge weg, ohne sie als Verkauf zu zählen (Schwund, Eigenverbrauch).
   *
   * Die Änderung ist relativ und läuft in der Datenbank in einem Schritt. Dadurch geht
   * gleichzeitiges Wegnehmen von zwei Geräten nicht verloren (Fehler #41, NFR-06).
   * Der Bestand darf ins Minus gehen. Es wird kein Verlauf gespeichert.
   * @param menge Positive Stückzahl.
   * @returns Die Änderung mit dem neuen Bestand in `bestand_nachher`.
   * @throws Fehler bei Menge ≤ 0 oder unbekanntem Teil.
   */
  wegnehmen(teilId: number, menge: number, notiz?: string): Promise<Buchung>;
  /**
   * Macht einen Verkauf rückgängig, ohne ihn zu löschen.
   *
   * Die Datenbank kennzeichnet den Verkauf als storniert, legt eine
   * Gegenbuchung an und erhöht den Bestand, falls das Teil noch existiert.
   * @returns Die Gegenbuchung.
   * @throws Fehler, wenn die Buchung schon storniert ist oder selbst ein Storno ist.
   */
  stornieren(buchungId: number): Promise<Buchung>;

  /**
   * Meldet Änderungen an den Tabellen, auch von anderen Geräten (Live-Aktualisierung).
   *
   * @param hoerer Wird je geänderter Tabelle aufgerufen.
   * @returns Funktion, die die Meldungen wieder abbestellt.
   */
  aufAenderungen(hoerer: (tabelle: Tabelle) => void): () => void;
}

// ---------------------------------------------------------------------
// Supabase (echter Betrieb)
// ---------------------------------------------------------------------

/**
 * Gibt die Daten einer Supabase-Antwort zurück oder wirft deren Fehler.
 *
 * @param res Antwort mit `data` und `error`.
 * @returns Die Daten der Antwort.
 * @throws Den Fehler von Supabase, falls die Antwort einen enthält.
 */
function pruefe<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

const supabaseBackend: Backend = {
  istDemo: false,

  async aktuelleEmail() {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.email ?? null;
  },
  async anmelden(email, passwort) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: passwort });
    if (error) throw error;
  },
  async abmelden() {
    await supabase.auth.signOut();
  },
  beiAbmeldung(hoerer) {
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') hoerer();
    });
  },

  async kategorien() {
    return pruefe(await supabase.from('kategorien').select('*').order('sortierung').order('name')) as Kategorie[];
  },
  async teile() {
    return pruefe(await supabase.from('teile').select('*').order('bezeichnung')) as Teil[];
  },
  async buchungen(filter) {
    let abfrage = supabase.from('buchungen').select('*').order('erstellt_am', { ascending: false });
    if (filter.arten?.length) abfrage = abfrage.in('art', filter.arten);
    if (filter.von) abfrage = abfrage.gte('erstellt_am', filter.von.toISOString());
    if (filter.bis) abfrage = abfrage.lt('erstellt_am', filter.bis.toISOString());
    if (filter.nurAktive) abfrage = abfrage.eq('storniert', false);
    abfrage = abfrage.limit(filter.limit ?? STANDARD_LIMIT);
    return pruefe(await abfrage) as Buchung[];
  },

  async teilAnlegen(daten) {
    return pruefe(await supabase.from('teile').insert(daten).select('*').single()) as Teil;
  },
  async teilAendern(id, daten) {
    pruefe(await supabase.from('teile').update(daten).eq('id', id));
  },
  async teilLoeschen(id) {
    pruefe(await supabase.from('teile').delete().eq('id', id));
  },

  async kategorieAnlegen(name, vorlage) {
    const max = pruefe(
      await supabase.from('kategorien').select('sortierung').order('sortierung', { ascending: false }).limit(1),
    ) as { sortierung: number }[];
    const sortierung = (max[0]?.sortierung ?? 0) + 10;
    pruefe(await supabase.from('kategorien').insert({ name, vorlage, sortierung }));
  },
  async kategorieUmbenennen(id, name) {
    pruefe(await supabase.from('kategorien').update({ name }).eq('id', id));
  },
  async kategorieLoeschen(id) {
    pruefe(await supabase.from('kategorien').delete().eq('id', id));
  },

  async buchen(teilId, art, menge, notiz) {
    return pruefe(
      await supabase.rpc('buchen', { p_teil_id: teilId, p_art: art, p_menge: menge, p_notiz: notiz ?? null }),
    ) as Buchung;
  },
  async korrigieren(teilId, neuerBestand, notiz) {
    const buchung = pruefe(
      await supabase.rpc('korrigieren', { p_teil_id: teilId, p_neuer_bestand: neuerBestand, p_notiz: notiz ?? null }),
    ) as Buchung | null;
    return buchung?.teil_id ? buchung : null;
  },
  async wegnehmen(teilId, menge, notiz) {
    return pruefe(
      await supabase.rpc('wegnehmen', { p_teil_id: teilId, p_menge: menge, p_notiz: notiz ?? null }),
    ) as Buchung;
  },
  async stornieren(buchungId) {
    return pruefe(await supabase.rpc('stornieren', { p_buchung_id: buchungId })) as Buchung;
  },

  aufAenderungen(hoerer) {
    const kanal: RealtimeChannel = supabase
      .channel('teilelager-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kategorien' }, () => hoerer('kategorien'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teile' }, () => hoerer('teile'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'buchungen' }, () => hoerer('buchungen'))
      .subscribe();
    return () => {
      void supabase.removeChannel(kanal);
    };
  },
};

// ---------------------------------------------------------------------
// Demo-Modus: läuft komplett im Browser, ohne Supabase.
// Zum Ausprobieren vor der Einrichtung. Zwei Browser-Tabs synchronisieren sich live.
// ---------------------------------------------------------------------

/** Gesamter Datenbestand des Demo-Modus; er wird als Ganzes in `localStorage` gespeichert. */
interface DemoDaten {
  kategorien: Kategorie[];
  teile: Teil[];
  buchungen: Buchung[];
  naechsteId: number;
  angemeldet: string | null;
}

const DEMO_KEY = 'teilelager.demo';

/** Liefert den Startbestand des Demo-Modus: die fünf Startkategorien ohne Teile und Buchungen. */
function demoStart(): DemoDaten {
  return {
    kategorien: [
      { id: 1, name: 'Öle & Flüssigkeiten', vorlage: 'oel', sortierung: 10 },
      { id: 2, name: 'Filter', vorlage: 'filter', sortierung: 20 },
      { id: 3, name: 'Reifen', vorlage: 'reifen', sortierung: 30 },
      { id: 4, name: 'Bremsen', vorlage: 'standard', sortierung: 40 },
      { id: 5, name: 'Sonstiges', vorlage: 'standard', sortierung: 50 },
    ],
    teile: [],
    buchungen: [],
    naechsteId: DEMO_ERSTE_ID,
    angemeldet: null,
  };
}

/** Liest den Demo-Bestand aus `localStorage`; ist keiner vorhanden oder lesbar, startet der Demo-Modus neu. */
function ladeDemo(): DemoDaten {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw) as DemoDaten;
  } catch {
    /* ignorieren */
  }
  return demoStart();
}

/**
 * Erzeugt das Backend des Demo-Modus.
 *
 * Es setzt die Regeln der Datenbankfunktionen `buchen`, `korrigieren` und
 * `stornieren` im Browser nach; mehrere Tabs erfahren Änderungen über einen `BroadcastChannel`.
 */
function createDemoBackend(): Backend {
  let demoDaten = ladeDemo();
  const hoerer = new Set<(tabelle: Tabelle) => void>();
  let kanal: BroadcastChannel | null = null;
  try {
    kanal = new BroadcastChannel('teilelager-demo');
    kanal.onmessage = (ereignis: MessageEvent<Tabelle>) => {
      demoDaten = ladeDemo();
      hoerer.forEach((aufruf) => {
        aufruf(ereignis.data);
      });
    };
  } catch {
    kanal = null;
  }

  const speichern = (tabelle: Tabelle) => {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(demoDaten));
    } catch {
      /* ignorieren */
    }
    kanal?.postMessage(tabelle);
    hoerer.forEach((aufruf) => {
      aufruf(tabelle);
    });
  };
  const id = () => demoDaten.naechsteId++;
  const person = () => {
    const email = demoDaten.angemeldet ?? '';
    return config.benutzer.find((benutzer) => benutzer.email === email)?.name ?? 'Demo';
  };
  const warte = () => new Promise((weiter) => setTimeout(weiter, DEMO_VERZOEGERUNG_MS));
  const kopie = <T>(wert: T): T => JSON.parse(JSON.stringify(wert)) as T;
  const teilOder = (teilId: number): Teil => {
    const teil = demoDaten.teile.find((kandidat) => kandidat.id === teilId);
    if (!teil) throw new Error('Teil nicht gefunden');
    return teil;
  };
  const neueBuchung = (
    teil: Teil,
    art: BuchungsArt,
    menge: number,
    notiz: string | null,
    stornoVon: number | null = null,
  ) => {
    const buchung: Buchung = {
      id: id(),
      teil_id: teil.id,
      teil_bezeichnung: teil.bezeichnung,
      kategorie_name: demoDaten.kategorien.find((kategorie) => kategorie.id === teil.kategorie_id)?.name ?? null,
      art,
      menge,
      bestand_nachher: teil.bestand,
      person: person(),
      notiz,
      storniert: false,
      storno_von: stornoVon,
      erstellt_am: new Date().toISOString(),
    };
    // Wie in der echten Datenbank: nur Verkäufe kommen in den Verlauf
    if (art === 'verkauf' || art === 'storno') demoDaten.buchungen.unshift(buchung);
    return buchung;
  };

  return {
    istDemo: true,
    async aktuelleEmail() {
      demoDaten = ladeDemo();
      return demoDaten.angemeldet;
    },
    async anmelden(email, passwort) {
      await warte();
      if (passwort.length < 1) throw new Error('Bitte ein Passwort eingeben.');
      demoDaten.angemeldet = email;
      speichern('teile');
    },
    async abmelden() {
      demoDaten.angemeldet = null;
      speichern('teile');
    },
    beiAbmeldung() {
      /* im Demo nicht nötig */
    },

    async kategorien() {
      return kopie(
        [...demoDaten.kategorien].sort(
          (links, rechts) => links.sortierung - rechts.sortierung || links.name.localeCompare(rechts.name),
        ),
      );
    },
    async teile() {
      return kopie([...demoDaten.teile].sort((links, rechts) => links.bezeichnung.localeCompare(rechts.bezeichnung)));
    },
    async buchungen(filter) {
      let treffer = demoDaten.buchungen.filter((buchung) => {
        const zeitpunkt = new Date(buchung.erstellt_am).getTime();
        if (filter.arten?.length && !filter.arten.includes(buchung.art)) return false;
        if (filter.von && zeitpunkt < filter.von.getTime()) return false;
        if (filter.bis && zeitpunkt >= filter.bis.getTime()) return false;
        if (filter.nurAktive && buchung.storniert) return false;
        return true;
      });
      treffer = treffer.slice(0, filter.limit ?? STANDARD_LIMIT);
      return kopie(treffer);
    },

    async teilAnlegen(daten) {
      await warte();
      const jetzt = new Date().toISOString();
      const teil: Teil = { ...daten, id: id(), bestand: 0, erstellt_am: jetzt, geaendert_am: jetzt };
      demoDaten.teile.push(teil);
      speichern('teile');
      return kopie(teil);
    },
    async teilAendern(teilId, daten) {
      await warte();
      const teil = teilOder(teilId);
      Object.assign(teil, daten, { geaendert_am: new Date().toISOString() });
      speichern('teile');
    },
    async teilLoeschen(teilId) {
      await warte();
      demoDaten.teile = demoDaten.teile.filter((teil) => teil.id !== teilId);
      demoDaten.buchungen.forEach((buchung) => {
        if (buchung.teil_id === teilId) buchung.teil_id = null;
      });
      speichern('teile');
    },

    async kategorieAnlegen(name, vorlage) {
      await warte();
      if (demoDaten.kategorien.some((kategorie) => kategorie.name.toLowerCase() === name.toLowerCase())) {
        throw Object.assign(new Error('doppelt'), { code: '23505' });
      }
      const sortierung = Math.max(0, ...demoDaten.kategorien.map((kategorie) => kategorie.sortierung)) + 10;
      demoDaten.kategorien.push({ id: id(), name, vorlage, sortierung });
      speichern('kategorien');
    },
    async kategorieUmbenennen(katId, name) {
      await warte();
      if (
        demoDaten.kategorien.some((andere) => andere.id !== katId && andere.name.toLowerCase() === name.toLowerCase())
      ) {
        throw Object.assign(new Error('doppelt'), { code: '23505' });
      }
      const kategorie = demoDaten.kategorien.find((kandidat) => kandidat.id === katId);
      if (kategorie) kategorie.name = name;
      speichern('kategorien');
    },
    async kategorieLoeschen(katId) {
      await warte();
      if (demoDaten.teile.some((teil) => teil.kategorie_id === katId)) {
        throw Object.assign(new Error('fk'), { code: '23503' });
      }
      demoDaten.kategorien = demoDaten.kategorien.filter((kategorie) => kategorie.id !== katId);
      speichern('kategorien');
    },

    async buchen(teilId, art, menge, notiz) {
      await warte();
      if (menge <= 0) throw new Error('Die Menge muss größer als 0 sein');
      const teil = teilOder(teilId);
      const dlt = art === 'zugang' ? menge : -menge;
      teil.bestand += dlt;
      const buchung = neueBuchung(teil, art, dlt, notiz ?? null);
      speichern('buchungen');
      return kopie(buchung);
    },
    async korrigieren(teilId, neuerBestand, notiz) {
      await warte();
      const teil = teilOder(teilId);
      if (teil.bestand === neuerBestand) return null;
      const dlt = neuerBestand - teil.bestand;
      teil.bestand = neuerBestand;
      const buchung = neueBuchung(teil, 'korrektur', dlt, notiz ?? 'Korrektur');
      speichern('buchungen');
      return kopie(buchung);
    },
    async wegnehmen(teilId, menge, notiz) {
      await warte();
      if (menge <= 0) throw new Error('Die Menge muss größer als 0 sein');
      const teil = teilOder(teilId);
      teil.bestand -= menge;
      const buchung = neueBuchung(teil, 'korrektur', -menge, notiz ?? 'Weggenommen');
      speichern('buchungen');
      return kopie(buchung);
    },
    async stornieren(buchungId) {
      await warte();
      const buchung = demoDaten.buchungen.find((kandidat) => kandidat.id === buchungId);
      if (!buchung) throw new Error('Buchung nicht gefunden');
      if (buchung.art === 'storno') throw new Error('Eine Rückgängig-Buchung kann nicht rückgängig gemacht werden');
      if (buchung.storniert) throw new Error('Diese Buchung wurde schon rückgängig gemacht');
      const teil =
        buchung.teil_id !== null ? demoDaten.teile.find((kandidat) => kandidat.id === buchung.teil_id) : undefined;
      if (teil) teil.bestand -= buchung.menge;
      buchung.storniert = true;
      const stornoBuchung: Buchung = {
        id: id(),
        teil_id: buchung.teil_id,
        teil_bezeichnung: buchung.teil_bezeichnung,
        kategorie_name: buchung.kategorie_name,
        art: 'storno',
        menge: -buchung.menge,
        bestand_nachher: teil ? teil.bestand : null,
        person: person(),
        notiz: `Rückgängig: ${buchung.art}`,
        storniert: false,
        storno_von: buchung.id,
        erstellt_am: new Date().toISOString(),
      };
      demoDaten.buchungen.unshift(stornoBuchung);
      speichern('buchungen');
      return kopie(stornoBuchung);
    },

    aufAenderungen(neuerHoerer) {
      hoerer.add(neuerHoerer);
      return () => hoerer.delete(neuerHoerer);
    },
  };
}

/** Demo-Modus, wenn Supabase nicht eingerichtet ist oder `?demo` in der Adresse steht. */
export const istDemoModus = !config.istEingerichtet || new URLSearchParams(location.search).has('demo');

/** Die beim Start gewählte Umsetzung von `Backend`; alle anderen Module nutzen nur diese Konstante. */
export const backend: Backend = istDemoModus ? createDemoBackend() : supabaseBackend;
