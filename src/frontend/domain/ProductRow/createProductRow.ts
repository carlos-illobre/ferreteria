// RF-LP-23 RF-LP-24 ADR-0067 §8: a product's row in its supplier's sheet, as it came, and «Está mal»: saying that its price is wrong, and settling it. It is
// asked for only once it is opened: the server reads the supplier's file each time.
import { signal, type Signal } from "@preact/signals";
import type { HttpError } from "@lib/http/HttpError";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { ProductRow, SettlePrice } from "@shared/lists/productRowTypes";
import { getProductRow, reportPrice, settlePrice } from "./productRowApi";

export interface ProductRowStore {
  // null: on its way; failed: it could not be brought.
  row: Signal<ProductRow | "failed" | null>;
  // What is being written of a wrong price; null: nobody is saying it.
  note: Signal<string | null>;
  sending: Signal<"report" | SettlePrice["result"] | null>;
  load: () => Promise<void>;
  report: () => void;
  settle: (result: SettlePrice["result"]) => void;
}

type Signals = Pick<ProductRowStore, "row" | "note" | "sending">;

const load = async ({ row }: Signals, productId: string): Promise<void> => {
  row.value = null;
  row.value = await getProductRow(productId).catch(() => "failed" as const);
};

interface Doubting {
  store: Signals;
  productId: string;
  // Where else the product is shown.
  onDoubt: (isDoubted: boolean) => void;
}

const report = ({ store, productId, onDoubt }: Doubting): void => {
  const { row, note, sending } = store;
  const said = (note.value ?? "").trim();
  sending.value = "report";
  const save = async (key: string): Promise<void> => {
    const doubt = await reportPrice({ productId, ...(said && { note: said }) }, key);
    if (row.value && row.value !== "failed") row.value = { ...row.value, doubt };
    note.value = null;
    onDoubt(true);
    showToast({ text: "Precio en duda: se puede vender igual", icon: "triangle-alert" });
  };
  const texts = {
    text: "No se pudo avisar que el precio está mal",
    retriedText: "Se avisó que el precio está mal",
  };
  void saveOrRetry(save, { ...texts, isClosable: true }).finally(() => void (sending.value = null));
};

const unchanged =
  "El precio sigue siendo el que avisaron que está mal. Cuando entre la lista corregida, probá otra vez.";

const settle = ({ store, productId, onDoubt }: Doubting, result: SettlePrice["result"]): void => {
  const { row, sending } = store;
  sending.value = result;
  const save = async (key: string): Promise<void> => {
    row.value = await settlePrice({ productId, result }, key);
    onDoubt(false);
    showToast({ isOk: true, text: "El precio ya no está en duda" });
  };
  // Nothing to try again: somebody settled it first, and the row of now says so; or its price is still the one that was reported.
  const isSettled = (error: unknown): boolean => {
    const { code } = error as HttpError;
    if (code === "price_unchanged") showToast({ text: unchanged, icon: "info" });
    if (code !== "doubt_settled") return code === "price_unchanged";
    onDoubt(false);
    void load(store, productId);
    return true;
  };
  const texts = {
    text: "No se pudo resolver el precio en duda",
    retriedText: "Se resolvió el precio en duda",
  };
  void saveOrRetry(save, { ...texts, isClosable: true, settle: isSettled }).finally(
    () => void (sending.value = null),
  );
};

export const createProductRow = (
  productId: string,
  onDoubt: (isDoubted: boolean) => void,
): ProductRowStore => {
  const store: Signals = { row: signal(null), note: signal(null), sending: signal(null) };
  const doubting = { store, productId, onDoubt };
  return {
    ...store,
    load: () => load(store, productId),
    report: () => report(doubting),
    settle: (result) => settle(doubting, result),
  };
};
