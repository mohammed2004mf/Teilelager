/**
 * Modul: src/ui/dom.ts
 *
 * Zugriff auf Elemente, die eine Seite selbst in ihr HTML geschrieben hat.
 *
 * Die Seiten bauen ihren Inhalt aus Vorlagen auf und greifen danach über
 * IDs auf einzelne Elemente zu. Fehlt ein solches Element, passen Vorlage und
 * Code nicht zusammen. Das ist ein Programmierfehler und soll sofort mit einer
 * klaren Meldung auffallen, statt später als `null`-Zugriff.
 *
 * Autor: Mohammed
 * Erstellt: 04.12.2026
 */

/**
 * Sucht ein Element unterhalb von `wurzel`.
 *
 * @param wurzel Bereich, in dem gesucht wird (meist der Seitencontainer).
 * @param selektor CSS-Selektor, zum Beispiel `#vk-suche`.
 * @returns Das erste passende Element.
 * @throws Error, wenn kein Element passt.
 */
export function element<T extends Element = HTMLElement>(wurzel: ParentNode, selektor: string): T {
  const treffer = wurzel.querySelector<T>(selektor);
  if (!treffer) throw new Error(`Element ${selektor} fehlt im Seitenaufbau.`);
  return treffer;
}
