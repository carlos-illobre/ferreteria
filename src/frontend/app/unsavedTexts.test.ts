// S11 NEW-7 NEW-20: the words of the window at «Salir»: three cases never mixed, and that leaving loses it.
import { expect, it } from "vitest";
import type { Unsaved } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { lostText, nameOf, stateText, unsureText } from "./unsavedTexts";

const sale: Unsaved = {
  id: "1",
  kind: "sale",
  state: "failed",
  text: "No se pudo guardar el cobro de $ 95.000",
};
const other: Unsaved = { id: "2", state: "unsure", text: "No se pudieron guardar los roles." };

it("S11 NEW-20: says what was being done, never what came of it", () => {
  expect([nameOf(sale), nameOf(other)]).toEqual(["Guardar el cobro de $ 95.000", "Guardar los roles"]);
});

it("S11 NEW-20: not saved, nobody knows, or still waiting", () => {
  expect([stateText(sale, false), stateText(sale, true)]).toEqual(["No se guardó.", "Sigue sin guardarse."]);
  expect(stateText({ ...sale, state: "unsure" }, true)).toBe(
    "No sabemos si se guardó. Fijate en Ventas del día antes de cobrar de nuevo.",
  );
  expect(stateText(other, false)).toBe("No sabemos si se guardó. Fijate antes de hacerlo de nuevo.");
  expect(stateText({ ...sale, state: "waiting" }, false)).toBe("Esperando la respuesta del servidor…");
});

it("S11 NEW-7 RF-VE-05: leaving loses it; a sale can be loaded from paper, only by who may", () => {
  const lost = "Si salís igual, lo que no se guardó se pierde.";
  expect([lostText([other], true), lostText([sale], false)]).toEqual([lost, lost]);
  expect(lostText([sale, other], true)).toBe(
    `${lost} Una venta la podés cargar después en «Cargar ventas en papel».`,
  );
});

it("S11 NEW-20: the notice of one that may have been saved says it with the window's words", () => {
  expect(unsureText(sale)).toBe(
    "Guardar el cobro de $ 95.000. No sabemos si se guardó. Fijate en Ventas del día antes de cobrar de nuevo.",
  );
  expect(unsureText({ text: "No se pudo guardar el pedido" })).toBe(
    "Guardar el pedido. No sabemos si se guardó. Fijate antes de hacerlo de nuevo.",
  );
  expect(unsureText({ text: "No se pudo empezar la copia" })).toBe(
    "Empezar la copia. No sabemos si se hizo. Fijate antes de hacerlo de nuevo.",
  );
});
