# Reflexion – Teilelager

**Stand:** 16.12.2026
**Issue:** #25

## Was lief gut?

Im Rahmen der Lehrveranstaltung Software Engineering habe ich eine Webanwendung zur Lagerverwaltung für die Kfz-Werkstatt NAS Wallsbüll entwickelt. Ziel des Projekts war es, die bisherige papierbasierte Lagerverwaltung durch eine digitale Lösung zu ersetzen und dem Werkstattinhaber einen besseren Überblick über seine Bestände und Verkäufe zu ermöglichen.

Besonders positiv fand ich den direkten Praxisbezug des Projekts. Durch meine bisherigen beruflichen Erfahrungen im Kfz-Bereich und in der Lagerlogistik konnte ich mich gut in die Anforderungen des Auftraggebers hineinversetzen. Mir war es wichtig, keine unnötig komplexe Anwendung zu entwickeln, sondern eine Lösung, die im tatsächlichen Arbeitsalltag einen Mehrwert bietet.

Mit TypeScript, Supabase und Vercel konnte ich eine Webanwendung entwickeln, die auf unterschiedlichen Endgeräten genutzt werden kann. Besonders zufrieden bin ich mit der zentralen Bestandsverwaltung, der Erfassung von Verkäufen und Lieferungen sowie der Live-Aktualisierung der Daten.

Auch die Organisation des Projekts mithilfe von GitHub, Issues, Meilensteinen und einzelnen Releases hat mir dabei geholfen, den Entwicklungsfortschritt nachvollziehbar zu gestalten.

## Herausforderungen und Verbesserungspotenzial

Eine meiner größten Herausforderungen bestand darin, die bereits entwickelte Anwendung mit den methodischen Anforderungen der Lehrveranstaltung in Einklang zu bringen. Da ich mit der Implementierung begonnen hatte, bevor sämtliche Anforderungen und Architekturentscheidungen vollständig dokumentiert waren, musste ich einige Dokumentationen nachträglich erstellen und mit dem vorhandenen Quellcode abgleichen.

Bei einem zukünftigen Projekt würde ich deshalb stärker darauf achten, die Anforderungen, Architektur und den grundlegenden Entwurf bereits vor der Implementierung zu erarbeiten und während der Entwicklung kontinuierlich zu aktualisieren.

Auch die Qualitätssicherung hat mir gezeigt, dass eine scheinbar funktionierende Anwendung nicht automatisch fehlerfrei ist. Beispielsweise wurde beim Testen festgestellt, dass bei gleichzeitigen Bestandsänderungen auf mehreren Geräten eine Buchung verloren gehen konnte. Weitere Fehler betrafen die Eingabe ungültiger Mengen und die Darstellung auf mobilen Geräten. Diese Fehler wurden korrigiert und im Demo-Modus erneut überprüft.

Verbesserungspotenzial besteht insbesondere bei den Tests mit einer separaten Supabase-Testdatenbank. Dadurch könnte ich die Datenbankfunktionen und die Live-Aktualisierung unter realistischeren Bedingungen überprüfen, ohne produktive Daten zu gefährden. Außerdem würde ich bei einer zukünftigen Erweiterung das Thema Zugriffsschutz stärker berücksichtigen.

## Welche Artefakte haben mir am meisten geholfen?

Besonders hilfreich waren für mich folgende Artefakte:

- **User Stories und Use Cases:** Sie haben mir geholfen, die Anwendung aus Sicht des Werkstattinhabers zu betrachten und die benötigten Funktionen sowie deren Abläufe verständlich zu beschreiben.
- **UML-Diagramme:** Durch Klassen-, Komponenten- und Sequenzdiagramme konnte ich die Struktur der Anwendung sowie das Zusammenspiel zwischen Benutzeroberfläche, Backend und Datenbank besser nachvollziehen.
- **Architecture Decision Records (ADRs):** Die Dokumentation der Architekturentscheidungen hat mir geholfen, technische Entscheidungen nicht nur umzusetzen, sondern auch mögliche Alternativen und deren Vor- und Nachteile zu betrachten.
- **Testfälle und Traceability-Matrix:** Diese Artefakte waren besonders wertvoll, da sie die Verbindung zwischen Anforderungen, Implementierung und Qualitätssicherung sichtbar machen. Dadurch konnte ich nachvollziehen, welche Anforderungen umgesetzt und getestet wurden und an welchen Stellen noch Verbesserungsbedarf besteht.

## Reflexion über den Einsatz künstlicher Intelligenz

Während des Projekts habe ich künstliche Intelligenz als unterstützendes Werkzeug eingesetzt, insbesondere bei der Dokumentation, Implementierung und Erstellung von Testfällen. Die Einzelheiten stehen in [`ki-nutzung.md`](../ki-nutzung.md).

Dabei wurde mir bewusst, dass KI die Entwicklungsarbeit erleichtern kann, ihre Ergebnisse jedoch kritisch überprüft werden müssen. Gerade bei fachlichen Anforderungen, technischen Entscheidungen und der Übereinstimmung zwischen Dokumentation und Quellcode bleibt die eigene Auseinandersetzung mit dem Projekt entscheidend.

Bei zukünftigen Projekten möchte ich KI weiterhin gezielt einsetzen und gleichzeitig noch stärker auf die eigenständige Überprüfung und das Verständnis der erstellten Ergebnisse achten.

## Persönliches Fazit

Insgesamt war das Projekt Teilelager für mich eine wertvolle und praxisnahe Erfahrung. Ich konnte die theoretischen Inhalte der Lehrveranstaltung mit einem realen betrieblichen Problem verbinden und mein Verständnis für den gesamten Softwareentwicklungsprozess erweitern.

Meine wichtigste Erkenntnis ist, dass professionelle Softwareentwicklung weit über das reine Programmieren hinausgeht. Eine gute Anforderungsanalyse, nachvollziehbare Architekturentscheidungen, saubere Dokumentation und systematische Qualitätssicherung sind ebenso wichtig wie eine funktionierende Anwendung.

Rückblickend bin ich mit dem Ergebnis meines Projekts zufrieden. Die gewonnenen Erfahrungen und Erkenntnisse möchte ich sowohl bei zukünftigen Hochschulprojekten als auch in meinem späteren Berufsleben als Wirtschaftsinformatiker nutzen.
