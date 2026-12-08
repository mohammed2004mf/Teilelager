/**
 * Läuft vor jeder Testdatei: bricht ab, falls Zugangsdaten zu einer echten Datenbank geladen sind,
 * und startet jeden Testfall mit leerem Browserspeicher.
 */
import { beforeEach } from 'vitest';
import { config } from '../src/config';

if (config.istEingerichtet) {
  throw new Error('Tests abgebrochen: Es sind Supabase-Zugangsdaten geladen. Tests laufen nur im Demo-Modus.');
}

beforeEach(() => {
  localStorage.clear();
});
