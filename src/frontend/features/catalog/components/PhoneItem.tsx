// CU-06 RF-VE-01 RF-VE-02 RF-IN-11 RF-LP-17
import type { JSX } from "preact";
import { useEntryMarks } from "@lib/motion/useEntryMarks";
import { Pill, Thumb } from "@lib/ui/index";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { ListPrice } from "./ListPrice";
import text from "./catalogText.module.css";
import styles from "./CatalogPhone.module.css";

export interface PhoneItemProps {
  product: Product;
}

// A product of the list (docs/ux/maqueta catalog.html renderPhone): photo, name, brand and presentation, supplier and stock, and its list price.
export const PhoneItem = ({ product }: PhoneItemProps): JSX.Element => {
  const catalog = useCatalog();
  const isLast = catalog.openId.value === product.id;
  // The photo takes a new one; the rest of the item opens the product's page.
  const open = (event: MouseEvent): void => {
    if ((event.target as Element).closest("[role='button']")) return;
    catalog.openId.value = product.id;
    catalog.pageId.value = product.id;
  };
  return (
    <button type="button" class={styles.item} {...useEntryMarks("rows")} onClick={open}>
      <Thumb
        src={product.photoUrl}
        class={styles.thumb}
        {...photoLabels(product)}
        onClick={(thumb) => photoMorph.open(thumb, () => (catalog.photoId.value = product.id))}
      />
      <span class={styles.main}>
        <span class={text.row} data-back-target={isLast || undefined}>
          {product.name}
        </span>
        <span class={text.quieter}>{`${product.brand} · ${product.presentation}`}</span>
        <span class={text.quieter}>
          {`${product.supplier} · `}
          <StockLabel product={product} />
          {product.isDiscontinued && (
            <>
              {" "}
              <Pill tone="urgent">Discontinuado</Pill>
            </>
          )}
        </span>
      </span>
      <span class={styles.end}>
        <span class={text.row}>
          <ListPrice product={product} />
        </span>
      </span>
    </button>
  );
};
