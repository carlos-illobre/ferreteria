// RF-GE-02 / RF-GE-05: a save that failed. Unlike showToast, it does not go away by itself: it stays,
// even on another screen, until «Reintentar» works (or, when closable, the user closes it).
import { toastList, type ToastFailure } from "./toastList";
import { toastSettings } from "./toastSettings";

let nextId = -1;

export interface ShowFailure extends ToastFailure {
  text: string;
}

// The notices being tried again, from wherever, and when each ends; and the ones saved at last, which stay up a moment more
// saying so.
export const retrying = new Map<number, Promise<boolean>>();
export const savedNotices = new Set<number>();

// Tapped twice, it is sent once.
const retryOf = (id: number, onRetry: () => Promise<boolean>) => (): Promise<boolean> => {
  const going = retrying.get(id);
  if (going) return going;
  const ended = onRetry()
    .then((isSaved) => {
      if (isSaved) savedNotices.add(id);
      return isSaved;
    })
    .finally(() => retrying.delete(id));
  retrying.set(id, ended);
  return ended;
};

export const showFailure = ({ text, ...failure }: ShowFailure): (() => void) => {
  const id = nextId--;
  const place = failure.place ?? toastSettings.placeOf();
  toastList.value = [
    ...toastList.value,
    { id, text, failure: { ...failure, onRetry: retryOf(id, failure.onRetry), place } },
  ];
  return () => {
    toastList.value = toastList.value.filter((toast) => toast.id !== id);
  };
};
