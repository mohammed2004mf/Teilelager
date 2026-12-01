# Entwurfsprinzipien

| Prinzip | Umsetzung im Teilelager | Konsequenz |
|---|---|---|
| Lose Kopplung | Die Seiten rufen die Schnittstelle [Backend](../../src/backend.ts) auf. Supabase und der lokale Demo-Modus implementieren dieselben Operationen. | Die Oberfläche kann in beiden Betriebsarten arbeiten. Datenbanksperren und Transaktionen müssen separat mit Supabase geprüft werden. |
| Information Hiding | Der [Store](../../src/store.ts) kapselt die Registrierung der Live-Verbindung und fasst Änderungsmeldungen vor dem Nachladen zusammen. | Seiten abonnieren Änderungen ohne Kenntnis der Kanalverwaltung. Die öffentlich zugänglichen Teile- und Kategorienlisten begrenzen die Kapselung. |
| Gemeinsame Buchungslogik | Verkauf und Storno verwenden die Abläufe in [buchung.ts](../../src/ui/buchung.ts). | Die Bestätigung eines Stornos ist an einer Stelle definiert. Dialoge, HTML-Darstellung und Buchungsabläufe im selben Modul erschweren isolierte Tests. |

Die [Architektursichten](../architecture/sichten.md) ordnen diese Module ein. Wie sich die Entscheidungen auf gleichzeitige Buchungen auswirken, zeigt [TC-01](../testing/akzeptanztests.md#tc-01).
