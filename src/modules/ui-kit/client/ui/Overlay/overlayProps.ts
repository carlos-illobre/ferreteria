// What every window takes (Dialog, Sheet, Drawer).
import type { ComponentChildren } from "preact";
import type { IconName } from "../Icon/Icon";

export interface OverlayProps {
  title?: string;
  subtitle?: string;
  icon?: IconName | undefined;
  children: ComponentChildren;
  foot?: ComponentChildren;
  // The foot's buttons one under the other, full width (the entry's sheets).
  isFootStacked?: boolean;
  // The icon only on the computer: the phone's sheet goes without it.
  isIconDesktopOnly?: boolean;
  closeLabel?: string;
  // Desktop width in px, when the dialog is not the usual 520.
  width?: number | undefined;
  onClose: () => void;
  // A click outside of it, when it is not onClose too.
  onOutside?: (() => void) | undefined;
}

// Dialog and Sheet, as Overlay draws them.
export type OverlayFormProps = OverlayProps & { onOutside: () => void };
