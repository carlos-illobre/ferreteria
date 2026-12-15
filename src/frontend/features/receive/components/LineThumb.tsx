// CU-13 RF-CO-08 RF-IN-11
import type { JSX } from "preact";
import { Icon, Thumb } from "@lib/ui/index";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import type { Product } from "@shared/sell/types";
import { useReceive } from "../useReceive";
import styles from "./LineThumb.module.css";

// The product's photo (a tap enlarges it or takes one); a provisional product has none yet.
export const LineThumb = ({ product }: { product: Product | undefined }): JSX.Element => {
  const receive = useReceive();
  if (!product)
    return (
      <span class={styles.provisional}>
        <Icon name="package-plus" />
      </span>
    );
  return (
    <Thumb
      src={product.photoUrl}
      size="sm"
      {...photoLabels(product)}
      onClick={() => (receive.photoId.value = product.id)}
    />
  );
};
