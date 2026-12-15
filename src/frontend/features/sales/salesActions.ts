// CU-10 RF-VE-05 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13
import { countText } from "@lib/format/countText";
import { formatMoney } from "@lib/format/formatMoney";
import { saveWithUndo, showToast } from "@lib/ui/index";
import { replaceById } from "@shared/arrays/replaceById";
import { dayMonth } from "@shared/dates/dayMonth";
import type { CashDifference, CashOpening } from "@shared/sales/types";
import { getSalesDay } from "./api";
import type { Sales } from "./createSales";

export interface SalesActions {
  voidSale: (saleId: string, reason: string) => void;
  registerReturn: () => void;
  openCash: (opening: CashOpening) => void;
  closeCash: (differences: CashDifference[], onSee: () => void) => void;
  showClose: () => void;
  showDay: (date?: string) => Promise<void>;
  savePaper: (count: number, date: string) => void;
}

// RF-VE-08: everything sold goes back to the stock and the void is listed in Anomalías.
const voidSale = (sales: Sales, saleId: string, reason: string): void => {
  const sale = sales.day.value.sales.find(({ id }) => id === saleId);
  if (!sale) return;
  saveWithUndo({
    save: (voidNote: string | null) =>
      (sales.day.value = {
        ...sales.day.value,
        sales: replaceById(sales.day.value.sales, saleId, { voidNote }),
      }),
    before: sale.voidNote,
    after: `Anulada a las ${sales.data.now}. Motivo: «${reason}».`,
    text: sale.time ? `Se anuló la venta de las ${sale.time}` : "Se anuló la venta en papel",
    isOk: true,
  });
};

// RF-VE-13: the hour and the change in the drawer.
const openCash = (sales: Sales, opening: CashOpening): void => {
  saveWithUndo({
    save: (value: CashOpening | null) => (sales.day.value = { ...sales.day.value, opening: value }),
    before: sales.day.value.opening,
    after: opening,
    text: `Caja abierta a las ${opening.time} · cambio ${formatMoney(opening.change)}`,
    isOk: true,
  });
};

// RF-VE-09: the differences of the count go to Anomalías.
const closeCash = (sales: Sales, differences: CashDifference[], onSee: () => void): void => {
  const { user: by, now: time } = sales.data;
  sales.day.value = { ...sales.day.value, close: { time, by, differences } };
  const undo = {
    onUndo: () => (sales.day.value = { ...sales.day.value, close: null }),
    undoneText: "La caja volvió a quedar abierta",
  };
  if (!differences.length)
    return void showToast({ text: "Caja cerrada · todo coincidió", isOk: true, ...undo });
  showToast({
    text: "Caja cerrada · la diferencia quedó en Anomalías",
    icon: "triangle-alert",
    ...undo,
    action: { label: "Ver", onClick: onSee },
  });
};

// «Ver el cierre»: when it was closed and who counted.
const showClose = ({ day }: Sales): void => {
  const { close, pastLabel } = day.value;
  if (!close) return;
  const when = pastLabel
    ? `Cierre del ${pastLabel.slice(-5)} a las ${close.time}`
    : `Cierre de las ${close.time}`;
  showToast({ text: `${when} · lo contó ${close.by}`, icon: "lock" });
};

// RF-VE-12: the sales and the cash register of another day; today again with «Volver a hoy».
const showDay = async (sales: Sales, date?: string): Promise<void> => {
  sales.day.value = await getSalesDay(date);
  sales.filter.value = "all";
};

// RF-VE-05: the paper sales are saved with their day, marked «En papel».
const savePaper = (count: number, date: string): void => {
  const what = count === 1 ? "Se guardó la venta" : `Se guardaron las ${countText(count, "venta")}`;
  showToast({
    text: `${what} del ${dayMonth(date)} · quedan marcadas «En papel»`,
    isOk: true,
    onUndo: () => undefined,
    undoneText: "Se sacaron las ventas en papel recién cargadas",
  });
};

// What is done with the day: void or return, open and close the cash register, see another day and
// load the paper sales (CU-10).
export const salesActions = (sales: Sales): SalesActions => ({
  voidSale: (saleId, reason) => voidSale(sales, saleId, reason),
  registerReturn: () => showToast({ text: "Se registró la devolución", isOk: true, onUndo: () => undefined }),
  openCash: (opening) => openCash(sales, opening),
  closeCash: (differences, onSee) => closeCash(sales, differences, onSee),
  showClose: () => showClose(sales),
  showDay: (date) => showDay(sales, date),
  savePaper,
});
