// CU-13 RF-CO-08 RF-IN-11
import type { JSX } from "preact";
import { Icon, Thumb } from "@modules/ui-kit/client/ui/index";
import { photoTap } from "@domain/ProductPhoto/photoTap";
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
      {...photoTap(product, () => (receive.photoId.value = product.id))}
    />
  );
};
