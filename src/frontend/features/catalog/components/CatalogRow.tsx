// CU-06 RF-VE-01 RF-VE-02 RF-VE-10 RF-IN-11 RF-LP-17 RF-US-22
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Pill, RowName, TableCell, TableRow, Thumb } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { MarkedName } from "@domain/ProductFinder/MarkedName";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { ListPrice } from "./ListPrice";
import styles from "./CatalogTable.module.css";
import { thumbOf } from "@domain/ProductFinder/thumbOf";

export interface CatalogRowProps {
  product: Product;
  isOpen: boolean;
}

// The row's own name is the row.
const isOnControl = (event: MouseEvent): boolean =>
  (event.target as Element).closest("button:not([data-mark-main]), [role='button']") !== null;

// The photo (a new one, tapping it) with the barcode button under it (RF-VE-10), with «Cambiar productos».
const PhotoCol = ({ product }: { product: Product }): JSX.Element => {
  const catalog = useCatalog();
  const tap = photoTap(product, () => (catalog.photoId.value = product.id));
  return (
    <span class={styles.photoCol}>
      <Thumb src={thumbOf(product)} {...tap} data-more={tap.tip} />
      {canDo("products.edit") && (
        <Button
          variant="plain"
          size="sm"
          isIcon
          icon="barcode"
          data-more
          class={styles.barcode}
          label="Actualizar el código de barras"
          tip="Actualizar el código de barras"
          onClick={() => (catalog.barcodeId.value = product.id)}
        />
      )}
    </span>
  );
};

// The name with brand, presentation and code.
const Name = ({ product }: { product: Product }): JSX.Element => (
  <span class={styles.nm}>
    <RowName>
      <MarkedName name={product.name} words={useCatalog().words.value} />
    </RowName>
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
    <TableRow isOpen={isOpen} onClick={(event) => isOnControl(event) || catalog.open(product.id)}>
      <TableCell isLead>
        <PhotoCol product={product} />
        <Name product={product} />
      </TableCell>
      <TableCell>
        <Pill tone="outline">{product.supplier}</Pill>
      </TableCell>
      <TableCell isRight>
        <StockLabel product={product} />
      </TableCell>
      <TableCell isRight class={text.row}>
        <ListPrice product={product} />
      </TableCell>
    </TableRow>
  );
};
