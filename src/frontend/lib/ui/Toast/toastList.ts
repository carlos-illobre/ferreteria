import { signal } from "@preact/signals";
import type { IconName } from "../Icon/Icon";

export interface ToastItem {
  id: number;
  text: string;
  icon?: IconName;
  isOk?: boolean;
  onUndo?: () => void;
  // Once undone, a second toast says so with the undo icon («Volvió el valor de antes»).
  undoneText?: string;
  // Any other button, drawn like «Deshacer» (e.g. «Ver»); the toast closes after it.
  action?: ToastAction;
  // A save that failed (RF-GE-02, RF-GE-05): it stays until «Reintentar» works, which resolves true.
  failure?: ToastFailure;
}

export interface ToastFailure {
  onRetry: () => Promise<boolean>;
  // Once saved, the toast says so with a check and goes away.
  retriedText: string;
  // Only when what failed is still on screen: closing loses nothing.
  isClosable?: boolean;
}

export interface ToastAction {
  label: string;
  icon?: IconName;
  onClick: () => void;
}

// The toasts on screen, oldest first; showToast adds, ToastStack renders.
export const toastList = signal<ToastItem[]>([]);
