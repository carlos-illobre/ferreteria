// CU-10 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13
import { formatMoney } from "@lib/format/formatMoney";
import { showToast } from "@lib/ui/index";
import type { CashDifference, CashOpening } from "@shared/sales/types";
import { getSalesDay } from "./api";
import type { Sales } from "./createSales";

const setSale = (sales: Sales, saleId: string, voidNote: string | null): void => {
  const day = sales.day.value;
  sales.day.value = {
    ...day,
    sales: day.sales.map((sale) => (sale.id === saleId ? { ...sale, voidNote } : sale)),
  };
};

// RF-VE-08: everything sold goes back to the stock and the void is listed in Anomalías.
export const voidSale = (sales: Sales, saleId: string, reason: string): void => {
  const sale = sales.day.value.sales.find(({ id }) => id === saleId);
  if (!sale) return;
  setSale(sales, saleId, `Anulada a las ${sales.data.now}. Motivo: «${reason}».`);
  showToast({
    text: sale.time ? `Se anuló la venta de las ${sale.time}` : "Se anuló la venta en papel",
    isOk: true,
    onUndo: () => setSale(sales, saleId, null),
  });
};

export const registerReturn = (): void => {
  showToast({ text: "Se registró la devolución", isOk: true, onUndo: () => undefined });
};

// RF-VE-13: the hour and the change in the drawer.
export const openCash = (sales: Sales, opening: CashOpening): void => {
  sales.day.value = { ...sales.day.value, opening };
  showToast({
    text: `Caja abierta a las ${opening.time} · cambio ${formatMoney(opening.change)}`,
    isOk: true,
    onUndo: () => (sales.day.value = { ...sales.day.value, opening: null }),
  });
};

// RF-VE-09: the differences of the count go to Anomalías.
export const closeCash = (sales: Sales, differences: CashDifference[], onSee: () => void): void => {
  const { user: by, now: time } = sales.data;
  sales.day.value = { ...sales.day.value, close: { time, by, differences } };
  const reopen = (): void => {
    sales.day.value = { ...sales.day.value, close: null };
    showToast({ text: "La caja volvió a quedar abierta", icon: "undo-2" });
  };
  if (!differences.length)
    return void showToast({ text: "Caja cerrada · todo coincidió", isOk: true, onUndo: reopen });
  showToast({
    text: "Caja cerrada · la diferencia quedó en Anomalías",
    icon: "triangle-alert",
    onUndo: reopen,
    action: { label: "Ver", onClick: onSee },
  });
};

// «Ver el cierre»: when it was closed and who counted.
export const showClose = ({ day }: Sales): void => {
  const { close, pastLabel } = day.value;
  if (!close) return;
  const when = pastLabel
    ? `Cierre del ${pastLabel.slice(-5)} a las ${close.time}`
    : `Cierre de las ${close.time}`;
  showToast({ text: `${when} · lo contó ${close.by}`, icon: "lock" });
};

// RF-VE-12: the sales and the cash register of another day; today again with «Volver a hoy».
export const showDay = async (sales: Sales, date?: string): Promise<void> => {
  sales.day.value = await getSalesDay(date);
  sales.filter.value = "all";
};

// RF-VE-05: the paper sales are saved with their day, marked «En papel».
export const savePaper = (count: number, date: string): void => {
  const what = count === 1 ? "Se guardó la venta" : `Se guardaron las ${count} ventas`;
  showToast({
    text: `${what} del ${date.slice(8, 10)}/${date.slice(5, 7)} · quedan marcadas «En papel»`,
    isOk: true,
    onUndo: () => showToast({ text: "Se sacaron las ventas en papel recién cargadas", icon: "undo-2" }),
  });
};
