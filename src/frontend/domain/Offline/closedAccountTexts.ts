// RF-SC-25 (CU-25): the sales of an account that was taken away: they never go in. Said as the ones nobody can read, but for what
// happened to them.
import type { TakeOutTexts } from "./takeOutTexts";
import { unreadableTexts } from "./unreadableTexts";

const one = {
  count: "1 de una cuenta quitada",
  name: "1 venta de una cuenta quitada",
  damaged: "Quien la hizo ya no tiene cuenta: no se va a registrar.",
  ask: "¿Sacar la venta de una cuenta quitada?",
};

const several = (count: number): typeof one => ({
  count: `${count} de cuentas quitadas`,
  name: `${count} ventas de cuentas quitadas`,
  damaged: "Quienes las hicieron ya no tienen cuenta: no se van a registrar.",
  ask: `¿Sacar las ${count} ventas de cuentas quitadas?`,
});

export const closedAccountTexts = (count: number): TakeOutTexts => ({
  ...unreadableTexts(count),
  ...(count === 1 ? one : several(count)),
});
