// CU-10 RF-VE-08 RF-GE-05: voiding a sale and returning products, shown or told at once and sent once «Deshacer» goes by.
// What is given back of a purchase on account is what the window said: if it changed before it was sent, nothing is done
// and the window opens again with the new amount.
import { noticeRefused } from "@domain/RefusedSave/noticeRefused";
import { refusedAs } from "@domain/RefusedSave/refusedAs";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { replaceById } from "@shared/arrays/replaceById";
import { givenBackText, notGivenBack } from "@shared/sales/givenBackText";
import type { DaySale, PaidPart, ReturnSale } from "@shared/sales/types";
import { getSalesData, getSalesDay, saveReturn, saveVoid } from "./api";
import type { Picked, ReasonKind, Sales } from "./createSales";

export interface BackWanted {
  sale: DaySale;
  reason: string;
  // What the window said is given back of what was paid on account.
  money: PaidPart[];
  // The window as it was left, to open it again.
  picked: Omit<Picked, "onSeen">;
}

export interface VoidWanted extends BackWanted {
  // RF-VE-08: whether its money was given back; null, it was not asked.
  isMoneyBack: boolean | null;
}

export interface SaleBackActions {
  voidSale: (wanted: VoidWanted) => void;
  registerReturn: (wanted: BackWanted, lines: ReturnSale["lines"]) => void;
}

interface Back extends BackWanted {
  kind: ReasonKind;
  send: (key: string) => Promise<DaySale>;
  failedText: string;
  savedText: string;
}

// The sale as the server answered it, if the day it belongs to is still shown.
const putSale = (sales: Sales, saved: DaySale): void => {
  sales.day.value = { ...sales.day.value, sales: replaceById(sales.day.value.sales, saved.id, saved) };
};

// The day again, with what moved in its cash, and which day is today: the screen may be open since the day before; if it does not
// come, what is shown stays.
const refreshDay = async (sales: Sales): Promise<void> => {
  const { date } = sales.day.value;
  const fresh = await Promise.all([getSalesDay(date), getSalesData()]).catch(() => null);
  if (!fresh || sales.day.value.date !== date) return;
  const [day, data] = fresh;
  Object.assign(sales.data, { today: data.today, now: data.now });
  sales.day.value = day;
};

const whichSale = (sale: DaySale): string =>
  sale.time ? `la venta de las ${sale.time}` : "la venta en papel";

// What the server does not do, and why the window opens again.
const askedAgain: Record<string, string> = {
  refund_changed: "cambió lo que hay que devolver",
  // It was opened the day it was sold, and it is another day (RF-VE-08).
  money_back_unsaid: "falta decir si se devolvió la plata",
};

// The notice stays, on any screen, until the window is seen; «Reintentar» works if the amount is again the one said.
const askAgain = async (sales: Sales, back: Back, because: string): Promise<void> => {
  const hide = noticeRefused({ ...back, because });
  await refreshDay(sales);
  sales.layer.value = { kind: back.kind, saleId: back.sale.id, picked: { ...back.picked, onSeen: hide } };
};

const sendBack = async (sales: Sales, back: Back, key: string): Promise<void> => {
  try {
    putSale(sales, await back.send(key));
  } catch (error) {
    const refused = refusedAs(error, Object.keys(askedAgain));
    if (!refused) throw error;
    void askAgain(sales, back, String(askedAgain[String(refused.code)]));
    // Nothing was done: the screen goes back to how it was, without «No se pudo…» twice.
    throw refused;
  }
  if (back.money.length) await refreshDay(sales);
};

const toldOf = (money: PaidPart[]) => money.map(({ method, amount }) => ({ method, amount }));

const saidBack = (money: PaidPart[], isMoneyBack: boolean | null): string => {
  if (isMoneyBack === false) return ` ${notGivenBack}`;
  return money.length ? ` Se devolvieron ${givenBackText(money)}.` : "";
};

// RF-VE-08: everything sold goes back to the stock and the void stays in Actividad. RF-VE-09: voided the day it was sold,
// its money is not in that cash any more.
const voidSale = (sales: Sales, wanted: VoidWanted): void => {
  const { sale, reason, money, isMoneyBack } = wanted;
  const put = saidBack(money, isMoneyBack);
  const { today, now } = sales.data;
  const isToday = sales.day.value.date === today;
  const voidNote = `Anulada ${isToday ? "" : `el ${dayMonth(today)} `}a las ${now}. Motivo: «${reason}».${put}`;
  putSale(sales, { ...sale, voidNote, inCash: isToday ? 0 : sale.inCash });
  const texts = {
    failedText: `No se pudo anular ${whichSale(sale)}`,
    savedText: `Se anuló ${whichSale(sale)}`,
  };
  const send = (key: string) =>
    saveVoid({ saleId: sale.id, reason, moneyBack: toldOf(money), isMoneyBack }, key);
  sendWithUndo({
    toast: { text: texts.savedText, isOk: true },
    send: (key) => sendBack(sales, { ...wanted, ...texts, kind: "void", send }, key),
    undo: () => putSale(sales, sale),
    ...texts,
  });
};

// RF-VE-08: the sale then says what the customer kept.
const registerReturn = (sales: Sales, wanted: BackWanted, lines: ReturnSale["lines"]): void => {
  const { sale, reason, money } = wanted;
  const texts = {
    failedText: "No se pudo registrar la devolución",
    savedText: "Se registró la devolución",
  };
  const send = (key: string) => saveReturn({ saleId: sale.id, reason, lines, moneyBack: toldOf(money) }, key);
  sendWithUndo({
    toast: { text: texts.savedText, isOk: true },
    send: (key) => sendBack(sales, { ...wanted, ...texts, kind: "return", send }, key),
    undo: () => undefined,
    ...texts,
  });
};

export const saleBackActions = (sales: Sales): SaleBackActions => ({
  voidSale: (wanted) => voidSale(sales, wanted),
  registerReturn: (wanted, lines) => registerReturn(sales, wanted, lines),
});
