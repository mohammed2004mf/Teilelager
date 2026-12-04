/**
 * Modul: src/config.ts
 *
 * Konfiguration aus den Umgebungsvariablen von Vite (`.env.local`).
 *
 * Ist Supabase nicht eingerichtet, startet das Programm im Demo-Modus
 * (siehe `backend.ts`). Die Benutzerliste stammt aus der früheren Anmeldung
 * und wird nur noch für Anzeigenamen genutzt (technische Schuld, siehe
 * `docs/architecture/architekturstil.md`).
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

/** Bekannter Benutzer mit Anzeigename und E-Mail-Adresse. */
export interface Benutzer {
  name: string;
  email: string;
}

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
const benutzerRaw = (
  import.meta.env.VITE_BENUTZER ?? 'Mahmud:mahmud@teilelager.app,Kravan:kravan@teilelager.app'
).trim();

/**
 * Zerlegt die Benutzerliste aus `VITE_BENUTZER` (Format `Name:email,Name:email`).
 *
 * @param raw Rohtext der Umgebungsvariable.
 * @returns Die gültigen Einträge; Einträge ohne Namen oder ohne @ in der Adresse entfallen.
 */
function parseBenutzer(raw: string): Benutzer[] {
  return raw
    .split(',')
    .map((eintrag) => eintrag.trim())
    .filter(Boolean)
    .map((eintrag) => {
      const i = eintrag.indexOf(':');
      return {
        name: eintrag.slice(0, i).trim(),
        email: eintrag
          .slice(i + 1)
          .trim()
          .toLowerCase(),
      };
    })
    .filter((benutzer) => benutzer.name && benutzer.email.includes('@'));
}

/** Eingelesene Konfiguration. `istEingerichtet` ist wahr, wenn Adresse und Schlüssel von Supabase plausibel sind. */
export const config = {
  supabaseUrl: url,
  supabaseAnonKey: anonKey,
  benutzer: parseBenutzer(benutzerRaw),
  istEingerichtet: url.startsWith('https://') && anonKey.length > 20,
};

/**
 * Liefert den Anzeigenamen zu einer E-Mail-Adresse.
 *
 * @param email E-Mail-Adresse oder nichts.
 * @returns Name aus der Benutzerliste, sonst der Teil vor dem @ mit großem Anfangsbuchstaben, ohne Adresse „Unbekannt“.
 */
export function nameZuEmail(email: string | undefined | null): string {
  if (!email) return 'Unbekannt';
  const treffer = config.benutzer.find((benutzer) => benutzer.email === email.toLowerCase());
  if (treffer) return treffer.name;
  const lokal = email.split('@')[0] ?? email;
  return lokal.charAt(0).toUpperCase() + lokal.slice(1);
}
