import { signal } from "@preact/signals";
import type { IconName } from "../Icon/Icon";

export interface ToastItem {
  id: number;
  text: string;
  icon?: IconName;
  isOk?: boolean;
  onUndo?: () => void;
}

// The toasts on screen, oldest first; showToast adds, ToastStack renders.
export const toastList = signal<ToastItem[]>([]);
