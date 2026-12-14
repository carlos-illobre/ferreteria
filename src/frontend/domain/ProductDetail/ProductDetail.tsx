// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { JSX } from "preact";
import { Button, Icon, Overlay, useViewport } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { ProductHead } from "../ProductHead/ProductHead";
import { ManualNotice } from "./ManualNotice";
import { ProductMarkup } from "./ProductMarkup";
import { ProductMore } from "./ProductMore";
import { ProductPriceHero } from "./ProductPriceHero";
import { ProductPricing } from "./ProductPricing";
import { useDetailPrice } from "./useDetailPrice";
import styles from "./ProductDetail.module.css";

export interface ProductDetailProps {
  product: Product;
  markups: number[];
  markup: number | null;
  // The suggested discount applied to a product without orders (RF-PR-08); null when it is not.
  lineDiscount: number | null;
  suggestedDiscount?: number | undefined;
  // The manual price of this sale, if there is one (RF-PR-05).
  manualPrice: number | null;
  onMarkup: (markup: number) => void;
  onDiscount: (isOn: boolean) => void;
  onBackToCalculated: () => void;
  onPhoto: (thumb: HTMLElement) => void;
  onBarcode: () => void;
  onOpenCard: () => void;
  onClose: () => void;
}

const DetailFoot = ({ onOpenCard, onClose }: ProductDetailProps): JSX.Element => (
  <>
    <Button variant="plain" onClick={onOpenCard}>
      <Icon name="external-link" size="s" />
      Ver la ficha completa
    </Button>
    <span class={styles.spacer} />
    <Button variant="soft" onClick={onClose}>
      Cerrar
    </Button>
  </>
);

// All the data of a product, the same as in Productos: sale price, stock, markup, how the price comes
// out and «Más datos» (docs/ux/lineamientos.md; docs/ux/maqueta/fb.js FB.productDetail). A markup
// chosen here also goes to whoever opened it (the line of the sale).
export const ProductDetail = (props: ProductDetailProps): JSX.Element => {
  const { product } = props;
  const isPhone = useViewport().isPhone.value;
  const { markup, discount, price, pick, applyDiscount } = useDetailPrice(props);
  const sub = `${product.brand} · ${product.presentation} · ${product.supplier}`;
  return (
    <Overlay
      title="Producto"
      icon={isPhone ? undefined : "package"}
      width={460}
      foot={<DetailFoot {...props} />}
      onClose={props.onClose}
    >
      <div class={styles.detail}>
        <ProductHead product={product} sub={sub} onPhoto={props.onPhoto} onBarcode={props.onBarcode} />
        {props.manualPrice !== null && (
          <ManualNotice price={props.manualPrice} onBack={props.onBackToCalculated} />
        )}
        <ProductPriceHero product={product} price={price} />
        <ProductMarkup markups={props.markups} value={markup} onChange={pick} />
        <ProductPricing
          product={product}
          markup={markup}
          lineDiscount={discount}
          suggestedDiscount={props.suggestedDiscount}
          onDiscount={applyDiscount}
        />
        <ProductMore product={product} />
      </div>
    </Overlay>
  );
};
