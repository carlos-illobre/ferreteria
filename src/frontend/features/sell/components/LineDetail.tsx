// CU-09 CU-06 RF-PR-02
import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { ProductDetail } from "@domain/ProductDetail/ProductDetail";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { LineActions } from "./LineActions";

// The product of a line, as in Productos: a markup chosen there goes to the line, unless it is at a
// manual price (docs/ux/lineamientos.md).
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
      onUnit={(chosen) => sell.chooseUnit(line, chosen)}
      onMarkup={(markup) => isManual || sell.setMarkup(line, markup)}
      onDiscount={(isOn) => sell.setSupplierDiscount(line, isOn)}
      onBackToCalculated={() => sell.backToCalculated(line)}
      onPhoto={() => (sell.photoId.value = product.id)}
      onBarcode={() => (sell.barcodeId.value = product.id)}
      onOpenCard={() => route(`${import.meta.env.BASE_URL}product/${product.id}`)}
      onClose={() => (sell.detailId.value = null)}
    >
      {!useViewport().isPhone.value && <LineActions line={line} />}
    </ProductDetail>
  );
};

export const LineDetail = (): JSX.Element | null => {
  const sell = useSell();
  const line = sell.lines.value.find(({ productId }) => productId === sell.detailId.value);
  return line ? <Detail key={line.productId} line={line} /> : null;
};
