// CU-26 RF-RS-13 RF-RS-25 RF-RS-26 ADR-0028 §6: an open receipt and what is done to it, one thing after the other: each goes from the version the
// one before left, but a step decided over what is on screen. If one is not saved, what was asked after it is not done: it counted on it.
import { type ReadonlySignal, signal, type Signal } from "@preact/signals";
import type { MonthNews } from "@modules/payslip/shared/monthTypes";
import type { ReceiptData, ReceiptRef } from "@shared/payslips/types";
import { getReceipt, saveNews } from "./api";
import { createOnTheirWay } from "./createOnTheirWay";
import { type PayrollSaving, savePayroll } from "./savePayroll";

export type ReceiptAction = (ref: ReceiptRef, key: string) => Promise<unknown>;
export type ActionWords = Omit<PayrollSaving, "reload">;

export interface OpenReceipt {
  receipt: Signal<ReceiptData>;
  // What happened in the month, as it is being written: it is ahead of the receipt while it is saved.
  news: Signal<MonthNews>;
  // Something of one's own is on its way, or its new amounts are: until then nothing is decided over the ones on screen.
  isSaving: ReadonlySignal<boolean>;
  act: (action: ReceiptAction, words: ActionWords) => Promise<void>;
  // A step over what is on screen: it goes with the version seen now, not with the one there is when its turn comes. Changed meanwhile, it is
  // refused and the receipt shows as it is.
  decide: (action: ReceiptAction, words: ActionWords) => Promise<void>;
  addTo: (id: keyof MonthNews, amount: number) => Promise<void>;
  // Reads it again: something of its employee changed.
  refresh: () => Promise<void>;
}

// One action, from the version there is: whether it was done. refresh reads the receipt again.
const runOnce = async (
  receipt: ReceiptData,
  action: ReceiptAction,
  { refresh, ...words }: ActionWords & { refresh: () => Promise<void> },
): Promise<boolean> => {
  const { id, version: seen } = receipt;
  let isDone = false;
  let shown: Promise<void> = Promise.resolve();
  const save = async (key: string): Promise<void> => {
    await action({ id, seen }, key);
    isDone = true;
  };
  const reload = (): void => {
    // What could not be read again stays as it was: the next save says that it changed.
    shown = refresh().catch(() => undefined);
  };
  await savePayroll(save, { ...words, reload });
  await shown;
  return isDone;
};

// The action from the version the person saw, whatever there is when its turn comes.
const over =
  (seen: number, action: ReceiptAction): ReceiptAction =>
  ({ id }, key) =>
    action({ id, seen }, key);

export const createReceipt = (first: ReceiptData): OpenReceipt => {
  const receipt = signal(first);
  const news = signal(first.news);
  let last: Promise<void> = Promise.resolve();
  let failures = 0;
  let isWaiting = false;

  const { isAny: isSaving, counted } = createOnTheirWay();

  const refresh = (): Promise<void> =>
    counted(async () => {
      receipt.value = await getReceipt(first.id);
      if (!isWaiting) news.value = receipt.value.news;
    });
  const act: OpenReceipt["act"] = (asked, words) => {
    const before = failures;
    // Also when «Reintentar» does it, out of turn.
    const action: ReceiptAction = (ref, key) => counted(() => asked(ref, key));
    last = last.then(async () => {
      if (failures !== before || (await runOnce(receipt.value, action, { ...words, refresh }))) return;
      failures += 1;
      isWaiting = false;
      news.value = receipt.value.news;
    });
    return counted(() => last);
  };
  const decide: OpenReceipt["decide"] = (action, words) => act(over(receipt.value.version, action), words);
  // Several taps in a row are saved together: the save takes what is written by the time it goes, and tried again, the same.
  const createSave = (): ReceiptAction => {
    let written: MonthNews | null = null;
    return (ref, key) => {
      if (!written) isWaiting = false;
      written ??= news.value;
      return saveNews({ ...ref, news: written }, key);
    };
  };
  const addTo: OpenReceipt["addTo"] = (id, amount) => {
    news.value = { ...news.value, [id]: Math.max(0, news.value[id] + amount) };
    if (isWaiting) return last;
    isWaiting = true;
    return act(createSave(), { failed: "No se pudo guardar qué pasó en el mes", saved: null });
  };
  return { receipt, news, isSaving, act, decide, addTo, refresh };
};
