// CU-10 RF-VE-05 RF-VE-12 RF-GE-05
import { countText } from "@modules/es-ar/shared/countText";
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { PaperSales } from "@shared/sales/types";
import { getSalesDay, savePaperSales } from "./api";
import { cashActions, type CashActions } from "./cashActions";
import type { Sales } from "./createSales";
import { filterSales } from "./saleFilters";
import { saleBackActions, type SaleBackActions } from "./saleBackActions";

export interface SalesActions extends CashActions, SaleBackActions {
  showDay: (date?: string) => Promise<void>;
  savePaper: (paper: PaperSales) => void;
  refresh: () => Promise<void>;
  chooseSeller: (id: string | null) => void;
}

// Resolves whether the day came.
const isShown = async (sales: Sales, date?: string): Promise<boolean> => {
  const day = await getSalesDay(date).catch(() => null);
  if (!day) return false;
  sales.day.value = day;
  sales.filter.value = "all";
  sales.sellerId.value = null;
  return true;
};

// RF-VE-20: only what one person sold, or everybody's. A filter that leaves them without sales goes back to «Todas».
const chooseSeller = (sales: Sales, id: string | null): void => {
  sales.sellerId.value = id;
  if (!filterSales(sales.sold.value, sales.filter.value).length) sales.filter.value = "all";
};

// RF-VE-12: the sales and the cash register of another day; today again with «Volver a hoy». If it cannot be
// loaded, a notice offers «Reintentar» (RF-GE-01).
const showDay = async (sales: Sales, date?: string): Promise<void> => {
  if (await isShown(sales, date)) return;
  showFailure({
    text: "No se pudo cargar ese día",
    isLoad: true,
    retriedText: "Se cargó el día",
    isClosable: true,
    onRetry: () => isShown(sales, date),
  });
};

// RF-VE-13: a sale was recorded somewhere. The same day again, with its filter and its window as they are; not while something done
// here waits for its «Deshacer», which the server does not know yet.
const refresh = async (sales: Sales): Promise<void> => {
  const { date } = sales.day.value;
  const day = await getSalesDay(date).catch(() => null);
  if (day && !waitingSends.size && sales.day.value.date === date) sales.day.value = day;
};

// RF-VE-05: the paper sales are saved with their day, marked «En papel», once «Deshacer» goes by; the day shown
// is loaded again if it is theirs.
const savePaper = (sales: Sales, paper: PaperSales): void => {
  const count = paper.sales.length;
  const what = count === 1 ? "la venta" : `las ${countText(count, "venta")}`;
  sendWithUndo({
    toast: {
      text: `Se ${count === 1 ? "guardó" : "guardaron"} ${what} del ${dayMonth(paper.day)} · quedan marcadas «En papel»`,
      isOk: true,
      undoneText: "Se sacaron las ventas en papel recién cargadas",
    },
    send: async (key) => {
      await savePaperSales(paper, key);
      if (sales.day.value.date === paper.day) await isShown(sales, paper.day);
    },
    undo: () => undefined,
    failedText: `No se pudo guardar ${what} en papel`,
    savedText: `Se guardó ${what} en papel`,
  });
};

// What is done with the day: void or return, open and close the cash register, see another day and load the
// paper sales (CU-10).
export const salesActions = (sales: Sales): SalesActions => ({
  ...cashActions(sales),
  ...saleBackActions(sales),
  showDay: (date) => showDay(sales, date),
  savePaper: (paper) => savePaper(sales, paper),
  refresh: () => refresh(sales),
  chooseSeller: (id) => chooseSeller(sales, id),
});
