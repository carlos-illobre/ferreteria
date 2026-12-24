// Tests only (ADR-0046): the toast a store test looks at, the last one shown.
import { toastList, type ToastItem } from "./toastList";

export const lastToast = (): ToastItem | undefined => toastList.value.at(-1);
