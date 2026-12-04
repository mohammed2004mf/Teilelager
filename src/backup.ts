/**
 * Modul: src/backup.ts
 *
 * Sicherung aller Daten als Excel-Datei.
 *
 * Derzeit nicht eingebunden: Der Knopf wurde am 02.11.2026 entfernt. Das Modul
 * verletzt außerdem die Schichtung, weil es eine Seite importiert. Es ist als
 * technische Schuld dokumentiert und soll in v0.9 bereinigt werden.
 *
 * Autor: Mohammed
 * Erstellt: 26.10.2026
 */

import ExcelJS from 'exceljs';
import { backend } from './backend';
import { store } from './store';
import { artName } from './ui/buchung';
import { reifenGroesse } from './util';
import { vorlageName } from './views/kategorien';

/** Die Adresse der erzeugten Datei darf erst nach dem Start des Downloads freigegeben werden. */
const URL_FREIGABE_MS = 5000;
/** Obergrenze, damit die Sicherung wirklich alle Buchungen enthält. */
const ALLE_BUCHUNGEN = 1_000_000;
/** Millisekunden pro Minute, für die Umrechnung der Zeitzonenabweichung. */
const MS_PRO_MINUTE = 60_000;

/** Alle Daten als Excel-Datei herunterladen (Sicherung) */
export async function sicherungHerunterladen(): Promise<void> {
  await store.laden();
  const buchungen = await backend.buchungen({ limit: ALLE_BUCHUNGEN });

  const mappe = new ExcelJS.Workbook();
  mappe.creator = 'Teilelager';
  mappe.created = new Date();

  const kopfStil = (blatt: ExcelJS.Worksheet) => {
    const kopf = blatt.getRow(1);
    kopf.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    kopf.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4E89' } };
    blatt.views = [{ state: 'frozen', ySplit: 1 }];
    blatt.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: blatt.columnCount } };
  };

  // Teile
  const wsTeile = mappe.addWorksheet('Teile');
  wsTeile.columns = [
    { header: 'ID', key: 'id', width: 7 },
    { header: 'Kategorie', key: 'kategorie', width: 20 },
    { header: 'Bezeichnung', key: 'bezeichnung', width: 38 },
    { header: 'Bestand', key: 'bestand', width: 9 },
    { header: 'Einheit', key: 'einheit', width: 9 },
    { header: 'Lagerort', key: 'lagerort', width: 11 },
    { header: 'Artikelnummer', key: 'artikelnummer', width: 18 },
    { header: 'Barcode (EAN)', key: 'ean', width: 16 },
    { header: 'Lieferant', key: 'lieferant', width: 18 },
    { header: 'Passende Fahrzeuge', key: 'fahrzeuge', width: 30 },
    { header: 'Viskosität', key: 'viskositaet', width: 11 },
    { header: 'Freigabe', key: 'freigabe', width: 20 },
    { header: 'Gebinde', key: 'gebinde', width: 9 },
    { header: 'Hersteller', key: 'hersteller', width: 14 },
    { header: 'Reifengröße', key: 'groesse', width: 18 },
    { header: 'Breite', key: 'breite', width: 8 },
    { header: 'Höhe', key: 'hoehe', width: 7 },
    { header: 'Zoll', key: 'zoll', width: 7 },
    { header: 'Index', key: 'reifen_index', width: 8 },
    { header: 'Saison', key: 'saison', width: 10 },
    { header: 'Marke', key: 'marke', width: 14 },
    { header: 'DOT', key: 'dot', width: 8 },
  ];
  store.teile.forEach((teil) => {
    wsTeile.addRow({
      ...teil,
      kategorie: store.kategorie(teil.kategorie_id)?.name ?? '',
      groesse: reifenGroesse(teil),
      zoll: teil.zoll,
    });
  });
  kopfStil(wsTeile);

  // Buchungen (inkl. Verkäufe)
  const wsBuch = mappe.addWorksheet('Buchungen');
  wsBuch.columns = [
    { header: 'Datum', key: 'datum', width: 18, style: { numFmt: 'dd.mm.yyyy hh:mm' } },
    { header: 'Art', key: 'art', width: 12 },
    { header: 'Teil', key: 'teil', width: 38 },
    { header: 'Kategorie', key: 'kategorie', width: 20 },
    { header: 'Menge (±)', key: 'menge', width: 10 },
    { header: 'Bestand danach', key: 'bestand', width: 14 },
    { header: 'Rückgängig gemacht', key: 'storniert', width: 18 },
    { header: 'Notiz', key: 'notiz', width: 24 },
    { header: 'Buchungs-ID', key: 'id', width: 12 },
    { header: 'Teil-ID', key: 'teil_id', width: 9 },
  ];
  buchungen.forEach((buchung) => {
    wsBuch.addRow({
      // Excel kennt keine Zeitzonen: Ortszeit als "Wandzeit" eintragen
      datum: (() => {
        const zeitpunkt = new Date(buchung.erstellt_am);
        return new Date(zeitpunkt.getTime() - zeitpunkt.getTimezoneOffset() * MS_PRO_MINUTE);
      })(),
      art: artName(buchung.art),
      teil: buchung.teil_bezeichnung,
      kategorie: buchung.kategorie_name ?? '',
      menge: buchung.menge,
      bestand: buchung.bestand_nachher,
      storniert: buchung.storniert ? 'ja' : '',
      notiz: buchung.notiz ?? '',
      id: buchung.id,
      teil_id: buchung.teil_id,
    });
  });
  kopfStil(wsBuch);

  // Kategorien
  const wsKat = mappe.addWorksheet('Kategorien');
  wsKat.columns = [
    { header: 'ID', key: 'id', width: 7 },
    { header: 'Name', key: 'name', width: 26 },
    { header: 'Vorlage', key: 'vorlage', width: 14 },
    { header: 'Reihenfolge', key: 'sortierung', width: 12 },
  ];
  store.kategorien.forEach((kategorie) => {
    wsKat.addRow({ ...kategorie, vorlage: vorlageName(kategorie.vorlage) });
  });
  kopfStil(wsKat);

  const puffer = await mappe.xlsx.writeBuffer();
  const blob = new Blob([puffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const datum = new Date();
  const zweistellig = (zahl: number) => String(zahl).padStart(2, '0');
  link.href = url;
  link.download = `Teilelager_Sicherung_${datum.getFullYear()}-${zweistellig(datum.getMonth() + 1)}-${zweistellig(datum.getDate())}_${zweistellig(datum.getHours())}-${zweistellig(datum.getMinutes())}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), URL_FREIGABE_MS);
}
