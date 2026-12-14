// CU-06 RF-VE-01 RF-VE-02 RF-VE-10 RF-IN-11 RF-LP-17
import type { JSX } from "preact";
import { useEntryMarks } from "@lib/motion/useEntryMarks";
import { Button, Icon, Pill, Thumb } from "@lib/ui/index";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { ListPrice } from "./ListPrice";
import text from "./catalogText.module.css";
import styles from "./CatalogTable.module.css";

export interface CatalogRowProps {
  product: Product;
  isOpen: boolean;
}

const isOnControl = (event: MouseEvent): boolean =>
  (event.target as Element).closest("button, [role='button']") !== null;

// The photo (a new one, tapping it) with the barcode button under it (RF-VE-10).
const PhotoCol = ({ product }: { product: Product }): JSX.Element => {
  const catalog = useCatalog();
  return (
    <span class={styles.photoCol}>
      <Thumb
        src={product.photoUrl}
        {...photoLabels(product)}
        onClick={(thumb) => photoMorph.open(thumb, () => (catalog.photoId.value = product.id))}
      />
      <Button
        variant="plain"
        size="sm"
        isIcon
        class={styles.barcode}
        label="Actualizar el código de barras"
        tip="Actualizar el código de barras"
        onClick={() => (catalog.barcodeId.value = product.id)}
      >
        <Icon name="barcode" size="s" />
      </Button>
    </span>
  );
};

// The name with brand, presentation and code; the open one is where the title of its screen comes back.
const Name = ({ product, isOpen }: CatalogRowProps): JSX.Element => (
  <span class={styles.nm}>
    <span class={text.row} data-row-name data-back-target={isOpen || undefined}>
      {product.name}
    </span>
    <span class={text.quieter}>
      {`${product.brand} · ${product.presentation} · ${product.code}`}
      {product.isDiscontinued && (
        <>
          {" "}
          <Pill tone="urgent">Discontinuado</Pill>
        </>
      )}
    </span>
  </span>
);

// A product of the page; a click on the row shows it in the side card.
export const CatalogRow = ({ product, isOpen }: CatalogRowProps): JSX.Element => {
  const catalog = useCatalog();
  return (
    <tr
      class={isOpen ? styles.isOpen : ""}
      {...useEntryMarks("rows")}
      onClick={(event) => isOnControl(event) || catalog.open(product.id, event.currentTarget)}
    >
      <td>
        <PhotoCol product={product} />
        <Name product={product} isOpen={isOpen} />
      </td>
      <td>
        <Pill tone="outline">{product.supplier}</Pill>
      </td>
      <td class={styles.r}>
        <StockLabel product={product} />
      </td>
      <td class={`${styles.r} ${text.row}`}>
        <ListPrice product={product} />
      </td>
    </tr>
  );
};
