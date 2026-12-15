// CU-12
import type { JSX } from "preact";
import { Icon, Thumb, type IconName } from "@lib/ui/index";
import type { OrderLine } from "@shared/orders/types";
import styles from "./LineThumb.module.css";

export interface LineThumbProps {
  line: OrderLine;
  class?: string | undefined;
}

// A product of the catalog shows its photo (or the camera that asks for one); one only the supplier's
// list has, the drawing of its kind (docs/ux/maqueta/fb.js FB.thumb with an icon).
export const LineThumb = ({ line, class: className = "" }: LineThumbProps): JSX.Element => {
  if (line.productId) return <Thumb src={line.photoUrl} class={className} />;
  return (
    <span class={`${styles.thumb} ${className}`}>
      <Icon name={(line.icon ?? "package") as IconName} />
    </span>
  );
};
