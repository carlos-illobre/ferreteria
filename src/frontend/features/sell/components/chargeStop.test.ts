// CU-09 RF-GE-14: «Cobrar», off, says why, in whole words also on the phone's short button.
import { expect, it } from "vitest";
import { chargeStop } from "./chargeStop";

const facts = { isEmpty: false, pending: 0, isAccountInCut: false, full: "Cobrar $ 95.000 · Efectivo" };

it.each([
  ["CU-09: it can charge", {}, null],
  ["RF-GE-14: the sale is empty", { isEmpty: true }, "Primero buscá o escaneá un producto."],
  ["RF-PR-03: a price is missing", { pending: 2 }, "Falta el precio de 2 productos."],
  ["RF-SC-01: the account in a cut", { isAccountInCut: true }, "Cuenta corriente: necesita internet."],
])("%s", (_, some, why) => {
  expect(chargeStop({ ...facts, ...some })).toBe(why);
});
