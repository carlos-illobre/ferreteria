// CU-11 RF-IN-04 RF-GE-05 RNF-08: sends a count once its «Deshacer» is gone (ADR-0027 §3). One of the same product not sent
// yet, or that failed, is not sent any more: the new one replaces it, and a late «Reintentar» never brings it back.
import { sendWithUndo, type SendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { saveCount } from "./api";
import type { CountBefore } from "./countBefore";
import type { Count } from "./createCount";

export interface SendCount {
  before: CountBefore;
  quantity: number;
  toast: SendWithUndo["toast"];
  undo: () => void;
}

const forget = (store: Count, productId: string): void => {
  const others = Object.entries(store.unsent.value).filter(([id]) => id !== productId);
  store.unsent.value = Object.fromEntries(others);
};

export const sendCount = (store: Count, { before, quantity, toast, undo }: SendCount): void => {
  const { id, name } = before.product;
  const failedText = `No se pudo guardar el conteo de ${name}`;
  let isReplaced = false;
  store.unsent.value[id]?.drop();
  sendWithUndo({
    toast,
    send: async (key) => {
      try {
        await saveCount({ productId: id, quantity, unit: before.product.unit }, key);
      } catch (error) {
        if (!isReplaced) throw error;
      }
      if (!isReplaced) forget(store, id);
    },
    undo: () => {
      forget(store, id);
      undo();
    },
    failedText,
    savedText: `Se guardó el conteo de ${name}`,
  });
  // The ones just added.
  const waiting = [...waitingSends].at(-1);
  const toastId = toastList.value.at(-1)?.id;
  const hideToast = (): void => {
    toastList.value = toastList.value.filter((shown) => shown.id !== toastId);
  };
  const drop = (): void => {
    isReplaced = true;
    waiting?.drop();
    toastList.value = toastList.value.filter(({ failure, text }) => !failure || text !== failedText);
  };
  store.unsent.value = { ...store.unsent.value, [id]: { before, drop, hideToast } };
};
