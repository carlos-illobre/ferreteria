// The toasts on screen, oldest first; showToast adds, ToastStack renders.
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
  // Where it was done (toastSettings.placeOf, S5 UI-1).
  place?: string;
  // Something that could not be loaded: nothing of the person's is lost.
  isLoad?: boolean;
  // Whether it may have been saved all the same (S11 NEW-20).
  isUnsure?: () => boolean;
  // The host's word for what it is (S11 NEW-7: a sale).
  kind?: string | undefined;
}

export interface ToastAction {
  label: string;
  icon?: IconName;
  onClick: () => void;
}

export const toastList = signal<ToastItem[]>([]);
