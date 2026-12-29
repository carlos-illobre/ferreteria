// CU-10 RF-VE-05 RF-VE-08 RF-VE-12 RF-GE-05
import { countText } from "@modules/es-ar/shared/countText";
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { replaceById } from "@shared/arrays/replaceById";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { givenBackText } from "@shared/sales/givenBackText";
import type { DaySale, PaidPart, PaperSales, ReturnSale } from "@shared/sales/types";
import { getSalesDay, savePaperSales, saveReturn, saveVoid } from "./api";
import { cashActions, type CashActions } from "./cashActions";
import type { Sales } from "./createSales";

export interface SalesActions extends CashActions {
  voidSale: (sale: DaySale, reason: string, money: PaidPart[]) => void;
  registerReturn: (wanted: ReturnSale) => void;
  showDay: (date?: string) => Promise<void>;
  savePaper: (paper: PaperSales) => void;
}

interface VoidWanted {
  sale: DaySale;
  reason: string;
  money: PaidPart[];
}

// The sale as the server answered it, if the day it belongs to is still shown.
const putSale = (sales: Sales, saved: DaySale): void => {
  sales.day.value = { ...sales.day.value, sales: replaceById(sales.day.value.sales, saved.id, saved) };
};

const whichSale = (sale: DaySale): string =>
  sale.time ? `la venta de las ${sale.time}` : "la venta en papel";

// RF-VE-08: shown voided at once; sent once «Deshacer» goes by. Everything sold goes back to the stock and the
// void stays in Actividad; `money` is what is given back of what was paid on account.
const voidSale = (sales: Sales, { sale, reason, money }: VoidWanted): void => {
  const note = (voidNote: string | null): void => putSale(sales, { ...sale, voidNote });
  const back = money.length ? ` Se devolvieron ${givenBackText(money)}.` : "";
  note(`Anulada a las ${sales.data.now}. Motivo: «${reason}».${back}`);
  sendWithUndo({
    toast: { text: `Se anuló ${whichSale(sale)}`, isOk: true },
    send: async (key) => putSale(sales, await saveVoid({ saleId: sale.id, reason }, key)),
    undo: () => note(sale.voidNote),
    failedText: `No se pudo anular ${whichSale(sale)}`,
    savedText: `Se anuló ${whichSale(sale)}`,
  });
};

// RF-VE-08: what comes back goes to the stock once «Deshacer» goes by; the sale then says what the customer kept.
const registerReturn = (sales: Sales, wanted: ReturnSale): void =>
  sendWithUndo({
    toast: { text: "Se registró la devolución", isOk: true },
    send: async (key) => putSale(sales, await saveReturn(wanted, key)),
    undo: () => undefined,
    failedText: "No se pudo registrar la devolución",
    savedText: "Se registró la devolución",
  });

// Resolves whether the day came.
const isShown = async (sales: Sales, date?: string): Promise<boolean> => {
  const day = await getSalesDay(date).catch(() => null);
  if (!day) return false;
  sales.day.value = day;
  sales.filter.value = "all";
  return true;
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
  voidSale: (sale, reason, money) => voidSale(sales, { sale, reason, money }),
  registerReturn: (wanted) => registerReturn(sales, wanted),
  showDay: (date) => showDay(sales, date),
  savePaper: (paper) => savePaper(sales, paper),
});
