// RF-US-36: what is lost with a role, said in one sentence.
import { expect, it } from "vitest";
import { lossText } from "./lossText";

const many = (count: number): string[] => Array.from({ length: count }, (_, index) => `P${index + 1}`);

it.each<[string[], boolean, string]>([
  [[], false, "Va a poder hacer lo mismo que ahora."],
  [[], true, "Vas a poder hacer lo mismo que ahora."],
  [["Caja"], false, "Pierde este permiso, que ningún otro rol le da: Caja."],
  [["Caja", "Vender"], true, "Perdés estos permisos, que ningún otro rol te da: Caja y Vender."],
  [many(9), false, "Pierde estos permisos, que ningún otro rol le da: P1, P2, P3, P4, P5, P6, P7, P8 y P9."],
  [
    many(20),
    false,
    "Pierde estos permisos, que ningún otro rol le da: P1, P2, P3, P4, P5, P6, P7, P8 y 12 más.",
  ],
])("RF-US-36: %j, oneself %s", (lost, isYou, said) => {
  expect(lossText(lost, isYou)).toBe(said);
});
