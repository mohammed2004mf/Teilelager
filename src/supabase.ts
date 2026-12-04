/**
 * Modul: src/supabase.ts
 *
 * Erzeugt den Supabase-Client für den echten Betrieb.
 *
 * Das Modul kapselt die Bibliothek `@supabase/supabase-js`; nur `backend.ts`
 * greift darauf zu. Die Einstellung „angemeldet bleiben“ stammt aus der
 * früheren Anmeldung.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import { config } from './config';

const MERKEN_KEY = 'teilelager.angemeldetBleiben';

/**
 * Führt eine Aktion aus, die auf den Browserspeicher zugreift.
 *
 * Der Zugriff kann fehlschlagen (privater Modus, gesperrter Speicher).
 *
 * @param aktion Auszuführende Aktion.
 * @param fallback Ergebnis, falls die Aktion einen Fehler wirft.
 */
function sicher<T>(aktion: () => T, fallback: T): T {
  try {
    return aktion();
  } catch {
    return fallback;
  }
}

/**
 * Legt fest, ob die Sitzung den Neustart des Browsers übersteht.
 *
 * @param wert `true`: Sitzung in `localStorage`, sonst nur in `sessionStorage`.
 */
export function setzeAngemeldetBleiben(wert: boolean): void {
  sicher(() => localStorage.setItem(MERKEN_KEY, wert ? '1' : '0'), undefined);
}

/** Liefert, ob die Sitzung den Neustart des Browsers überstehen soll (Standard: ja). */
function angemeldetBleiben(): boolean {
  return sicher(() => localStorage.getItem(MERKEN_KEY) !== '0', true);
}

const speicher: SupportedStorage = {
  getItem: (key) => sicher(() => localStorage.getItem(key) ?? sessionStorage.getItem(key), null),
  setItem: (key, value) => {
    sicher(() => {
      if (angemeldetBleiben()) {
        localStorage.setItem(key, value);
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);
      }
    }, undefined);
  },
  removeItem: (key) => {
    sicher(() => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }, undefined);
  },
};

/** Gemeinsamer Supabase-Client. Ohne Konfiguration zeigt er auf eine Platzhalteradresse und wird nicht benutzt. */
export const supabase = createClient(
  config.supabaseUrl || 'https://nicht-eingerichtet.supabase.co',
  config.supabaseAnonKey || 'nicht-eingerichtet',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: speicher,
      storageKey: 'teilelager.auth',
    },
    realtime: {
      params: { eventsPerSecond: 10 },
    },
  },
);
