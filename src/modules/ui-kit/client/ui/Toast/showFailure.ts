// RF-GE-02 / RF-GE-05: a save that failed. Unlike showToast, it does not go away by itself: it stays,
// even on another screen, until «Reintentar» works (or, when closable, the user closes it).
import { toastList, type ToastFailure } from "./toastList";
import { toastSettings } from "./toastSettings";

let nextId = -1;

export interface ShowFailure extends ToastFailure {
  text: string;
}

export const showFailure = ({ text, ...failure }: ShowFailure): (() => void) => {
  const id = nextId--;
  const place = failure.place ?? toastSettings.placeOf();
  toastList.value = [...toastList.value, { id, text, failure: { ...failure, place } }];
  return () => {
    toastList.value = toastList.value.filter((toast) => toast.id !== id);
  };
};
