# Akzeptanztests für Bestandsänderungen

Die Fälle sind für einen isolierten Testbestand vorgesehen. Die Erwartungen folgen den Anforderungen. Die Durchführung über die Oberfläche und gegen eine Testdatenbank steht aus.

### TC-01

**Gleichzeitiges Wegnehmen · US-06, NFR-06, Q-03.** Zwei Geräte zeigen für dasselbe Teil 10 Stück. Auf beiden Geräten je 1 Stück wegnehmen, bevor die Anzeige des anderen Geräts aktualisiert wird. Nach dem Neuladen müssen beide Geräte 8 anzeigen. Der Backend-Versuch im Demo-Modus mit zwei aus demselben Ausgangsbestand berechneten Zielwerten ergab 9. Im SQL-Pfad nimmt die Korrekturfunktion ebenfalls einen absoluten Zielwert entgegen.

### TC-02

**Menge null · US-05, US-10, NFR-04.** Mit Bestand 5 jeweils die Menge 0 für Verkauf, Zugang und die beiden Schnellbuchungen in der Lagerliste eingeben und auslösen. Nach jedem Versuch müssen Bestand 5 und die Anzahl aktiver Verkäufe unverändert sein. Eine Rückmeldung soll zur Eingabekorrektur auffordern. Laut Code setzt die Schnellbuchung 0 auf 1. Jeden Bedienweg einzeln protokollieren.

### TC-03

**Storno und zweiter Versuch · US-12, UC-02.** Bei Bestand 10 drei Stück verkaufen. Nach dem Verkauf werden 7, nach dem bestätigten Storno wieder 10 erwartet. Der ursprüngliche Verkauf ist inaktiv und genau eine Gegenbuchung verweist darauf. Ein zweiter Stornoversuch auf denselben Verkauf muss abgewiesen werden. Im Demo-Backend wurden Bestand 7, Rückkehr auf 10 und Ablehnung des zweiten Versuchs beobachtet.

### TC-04

**Storno nach Löschen · US-03, US-12, UC-02.** Ein Teil verkaufen, anschließend aus dem Lager löschen und den weiterhin sichtbaren Verkauf stornieren. Nach Bestätigung verschwindet der Verkauf aus der aktiven Verkaufsliste. Das Teil bleibt gelöscht. In der Testdatenbank müssen der stornierte Verkauf und genau eine verknüpfte Gegenbuchung ohne Teilbezug vorhanden sein.
