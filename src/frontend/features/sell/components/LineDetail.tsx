// CU-09 CU-06 RF-PR-02
import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { ProductDetail } from "@domain/ProductDetail/ProductDetail";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { detailMorph } from "@domain/ProductDetail/detailMorph";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";

// The product of a line, as in Productos: a markup chosen there goes to the line, unless it is at a
// manual price (docs/ux/lineamientos.md; docs/ux/maqueta/_fuente/pantallas/sell.html openDetail).
const Detail = ({ line }: { line: SaleLine }): JSX.Element => {
  const sell = useSell();
  const { route } = useLocation();
  const product = sell.productOf(line);
  const isManual = line.manualPrice !== null;
  return (
    <ProductDetail
      product={product}
      markups={sell.data.settings.markups}
      markup={isManual ? product.lastMarkup : line.markup}
      lineDiscount={line.supplierDiscount}
      suggestedDiscount={sell.data.settings.supplierDiscounts[product.supplier]}
      manualPrice={line.manualPrice}
      onMarkup={(markup) => isManual || sell.setMarkup(line, markup)}
      onDiscount={(isOn) => sell.setSupplierDiscount(line, isOn)}
      onBackToCalculated={() => sell.backToCalculated(line)}
      onPhoto={(thumb) => photoMorph.open(thumb, () => (sell.photoId.value = product.id))}
      onBarcode={() => (sell.barcodeId.value = product.id)}
      onOpenCard={() => route(`${import.meta.env.BASE_URL}product/${product.id}`)}
      onClose={() => detailMorph.close(() => (sell.detailId.value = null))}
    />
  );
};

export const LineDetail = (): JSX.Element | null => {
  const sell = useSell();
  const line = sell.lines.value.find(({ productId }) => productId === sell.detailId.value);
  return line ? <Detail key={line.productId} line={line} /> : null;
};
