import type { ComponentChildren } from "preact";
import type { IconName } from "../Icon/Icon";

export interface OverlayProps {
  title?: string;
  subtitle?: string;
  icon?: IconName | undefined;
  children: ComponentChildren;
  foot?: ComponentChildren;
  closeLabel?: string;
  // Desktop width in px, when the dialog is not the usual 520.
  width?: number | undefined;
  onClose: () => void;
}
