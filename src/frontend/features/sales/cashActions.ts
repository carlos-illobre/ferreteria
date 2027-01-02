// CU-10 RF-VE-09 RF-VE-13 RNF-08 RF-GE-05 RF-US-22
import { canDo } from "@domain/Access/canDo";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { anomalySeerOf } from "@shared/anomalies/anomalyCatalog";
import type { CashClose, CashOpening, SalesDay } from "@shared/sales/types";
import { reopenCash, saveChange, saveOpening } from "./api";
import type { Sales } from "./createSales";

export interface CashActions {
  openCash: (opening: Omit<CashOpening, "by">) => void;
  correctChange: (change: number) => Promise<void>;
  closeCash: (close: CashClose, onSee: () => void) => void;
  showClose: () => void;
}

const setOpening = (sales: Sales, opening: CashOpening | null): void => {
  sales.day.value = { ...sales.day.value, opening };
};

// RF-VE-13: the hour and the change in the drawer, shown at once and sent once «Deshacer» goes by.
const openCash = (sales: Sales, { time, change }: Omit<CashOpening, "by">): void => {
  const { date: day } = sales.day.value;
  const said = { time, change, by: sales.data.user };
  setOpening(sales, said);
  const text = `Caja abierta a las ${time} · cambio ${formatMoney(change)}`;
  sendWithUndo({
    toast: { text, isOk: true },
    send: async (key) => {
      const opening = await saveOpening({ day, time, change }, key);
      if (sales.day.value.date === day) setOpening(sales, opening);
    },
    // A sale may have opened it meanwhile, by itself: that one stays.
    undo: () => void (sales.day.value.opening === said && setOpening(sales, null)),
    failedText: "No se pudo abrir la caja",
    savedText: text,
  });
};

// RF-VE-13: the change of the one that opened by itself; the window stays until it is saved (RF-GE-02).
const correctChange = async (sales: Sales, change: number): Promise<void> => {
  const { date: day } = sales.day.value;
  const key = crypto.randomUUID();
  const text = `Cambio corregido: ${formatMoney(change)}`;
  await saveOrRetry(
    async () => {
      const cash = await saveChange({ day, change }, key);
      sales.layer.value = null;
      if (sales.day.value.date === day) sales.day.value = { ...sales.day.value, ...cash };
      showToast({ text, isOk: true });
    },
    { text: "No se pudo corregir el cambio", retriedText: text },
  );
};

// How it was before its count: open, or closed by itself (RF-VE-09), which the server no longer says once it is counted.
type Before = Pick<SalesDay, "date" | "uncounted">;

const againText = ({ uncounted }: Before): string =>
  `La caja volvió a quedar ${uncounted ? "sin contar" : "abierta"}`;

// RNF-08: «Deshacer» leaves the cash register as it was; another day shown by then stays as it is.
const reopen = (sales: Sales, before: Before): void => {
  const { date, uncounted } = before;
  if (sales.day.value.date === date) sales.day.value = { ...sales.day.value, close: null, uncounted };
  const key = crypto.randomUUID();
  void saveOrRetry(() => reopenCash(date, key), {
    text: uncounted ? "No se pudo deshacer el cierre" : "No se pudo volver a abrir la caja",
    retriedText: againText(before),
  });
};

// RF-VE-09: the close the server saved; its differences went to Anomalías.
const closeCash = (sales: Sales, close: CashClose, onSee: () => void): void => {
  const before = sales.day.value;
  sales.day.value = { ...before, close };
  const undo = { onUndo: () => reopen(sales, before), undoneText: againText(before) };
  if (!close.differences.length)
    return void showToast({ text: "Caja cerrada · todo coincidió", isOk: true, ...undo });
  showToast({
    text: "Caja cerrada · la diferencia quedó en Anomalías",
    icon: "triangle-alert",
    ...undo,
    ...(canDo(anomalySeerOf("cashDifference")) && { action: { label: "Ver", onClick: onSee } }),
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

// Opening and closing the day's cash register.
export const cashActions = (sales: Sales): CashActions => ({
  openCash: (opening) => openCash(sales, opening),
  correctChange: (change) => correctChange(sales, change),
  closeCash: (close, onSee) => closeCash(sales, close, onSee),
  showClose: () => showClose(sales),
});
