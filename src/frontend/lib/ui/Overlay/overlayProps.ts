import type { ComponentChildren } from "preact";
import type { IconName } from "../Icon/Icon";

export interface OverlayProps {
  title?: string;
  subtitle?: string;
  icon?: IconName;
  children: ComponentChildren;
  foot?: ComponentChildren;
  closeLabel?: string;
  onClose: () => void;
}
