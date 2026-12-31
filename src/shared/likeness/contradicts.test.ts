// RF-VE-17: what was picked for a text is not chosen again if it says something else.
import { expect, it } from "vitest";
import { contradicts } from "./contradicts";
import { readProduct } from "./readProduct";

it.each([
  ["llave T 10", "Llave L 10", true],
  ["llave T 10", "Llave combinada 10 mm", false],
  ["ramal y pvc", "Ramal T PVC", true],
  ["ramal y pvc", "Ramal Y PVC", false],
  ["mecha .8", "Mecha 8 mm", true],
  ["caño 1/2", "Caño termofusión 20 mm", false],
  ["cerradura manija", "Cerradura SIN manija", true],
  ["la de siempre", "Cinta aisladora azul 20 m", false],
])("«%s», for «%s»: %s", (written, name, expected) => {
  const product = { id: "p", name, brand: null, presentation: null, isDiscontinued: false };
  expect(contradicts(written, readProduct(product))).toBe(expected);
});
