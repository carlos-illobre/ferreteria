// CU-06 RF-VE-10 RF-US-22
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { canDo } from "../Access/canDo";
import styles from "./BarcodeButton.module.css";

export interface BarcodeButtonProps {
  product: Product;
  // As wide as the large photo it goes under.
  isWide?: boolean;
  onClick: () => void;
}

// The button under a product's photo that opens its barcode: with one, a plain button; without, dashed like the photo's
// empty box, which invites to put it (docs/ux/lineamientos.md). It asks for «Cambiar productos».
export const BarcodeButton = ({ product, isWide, onClick }: BarcodeButtonProps): JSX.Element | null => {
  if (!canDo("products.edit")) return null;
  const label = product.barcode ? "Ver el código" : "Ponerle el código de barras";
  return (
    <Button
      size="sm"
      isIcon
      icon="barcode"
      class={`${styles.button} ${isWide ? styles.isWide : ""} ${product.barcode ? "" : styles.isEmpty}`}
      label={label}
      tip={label}
      data-more
      onClick={onClick}
    />
  );
};
