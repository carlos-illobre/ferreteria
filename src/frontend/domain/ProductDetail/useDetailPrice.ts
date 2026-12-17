// The window keeps its own markup and discount (they also go to whoever opened it) and the price
// that comes out of them (RF-PR-01).
import { useState } from "preact/hooks";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { ProductDetailProps } from "./ProductDetail";

export interface DetailPrice {
  markup: number | null;
  discount: number | null;
  price: number | null;
  pick: (markup: number) => void;
  applyDiscount: (isOn: boolean) => void;
}

export const useDetailPrice = (props: ProductDetailProps): DetailPrice => {
  const { product } = props;
  const [markup, setMarkup] = useState(props.markup);
  const [discount, setDiscount] = useState(props.lineDiscount);
  const price = priceFromCost(product, markup, product.lastOrderDiscount ? null : (discount ?? 0)).unitPrice;
  return {
    markup,
    discount,
    price,
    pick: (value) => {
      setMarkup(value);
      props.onMarkup(value);
    },
    applyDiscount: (isOn) => {
      setDiscount(isOn ? (props.suggestedDiscount ?? null) : null);
      props.onDiscount(isOn);
    },
  };
};
