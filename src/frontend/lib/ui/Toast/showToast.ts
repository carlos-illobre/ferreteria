// A short message at the bottom; with onUndo (or an action) it offers a button and stays a bit longer.
import { toastList, type ToastItem } from "./toastList";

let nextId = 1;

const hide = (id: number): void => {
  toastList.value = toastList.value.filter((toast) => toast.id !== id);
};

export const showToast = (toast: Omit<ToastItem, "id">): (() => void) => {
  const id = nextId++;
  toastList.value = [...toastList.value, { ...toast, id }];
  const timer = setTimeout(() => hide(id), toast.onUndo || toast.action ? 5000 : 3200);
  return () => {
    clearTimeout(timer);
    hide(id);
  };
};
