// CU-09 RF-PR-03 RF-SC-01: what «Cobrar» says.
import { expect, it } from "vitest";
import { chargeLabel } from "./chargeLabel";

const full = "Cobrar $ 95.000 · Efectivo";

it.each([
  ["RF-VE-04: the total and how it is paid", {}, [full, "Cobrar"]],
  [
    "RF-PR-03: the lines without price",
    { pending: 2 },
    ["Falta el precio de 2 productos", "Faltan 2 precios"],
  ],
  [
    "RF-SC-01: the account needs internet",
    { isAccountInCut: true },
    ["Cuenta corriente: necesita internet", "Necesita internet"],
  ],
])("%s", (_, facts, labels) => {
  const all = { pending: 0, isAccountInCut: false, full, ...facts };
  expect([chargeLabel(all), chargeLabel({ ...all, isShort: true })]).toEqual(labels);
});
