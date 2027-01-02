// CU-06 RF-VE-01 RF-VE-02 RF-IN-11 RF-LP-17
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { ListItem, Pill, Thumb } from "@modules/ui-kit/client/ui/index";
import { MarkedName } from "@domain/ProductFinder/MarkedName";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import { DoubtPill } from "@domain/ProductRow/DoubtPill";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { ListPrice } from "./ListPrice";
import { thumbOf } from "@domain/ProductFinder/thumbOf";

export interface PhoneItemProps {
  product: Product;
}

// A product of the list: photo, name, brand and presentation, supplier and stock, and its list price.
export const PhoneItem = ({ product }: PhoneItemProps): JSX.Element => {
  const catalog = useCatalog();
  // The photo takes a new one; the rest of the item opens the product's page.
  const open = (event: MouseEvent): void => {
    if ((event.target as Element).closest("[role='button']")) return;
    catalog.openId.value = product.id;
    catalog.pageId.value = product.id;
  };
  return (
    <ListItem
      lead={
        <Thumb src={thumbOf(product)} {...photoTap(product, () => (catalog.photoId.value = product.id))} />
      }
      end={
        <span class={text.row}>
          <ListPrice product={product} />
        </span>
      }
      onClick={open}
    >
      <span class={text.row}>
        <MarkedName name={product.name} words={catalog.words.value} />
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
        <DoubtPill product={product} />
      </span>
    </ListItem>
  );
};
