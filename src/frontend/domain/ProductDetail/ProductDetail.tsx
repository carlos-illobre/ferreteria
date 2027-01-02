// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13 RF-US-22
import type { ComponentChildren, JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import { canDo } from "../Access/canDo";
import { ProductHead } from "../ProductHead/ProductHead";
import { SaleUnitField } from "../SaleUnit/SaleUnitField";
import { SupplierRow } from "../ProductRow/SupplierRow";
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
  // What else can be done from where it was opened: the line's quantity, price by hand and «Sacar».
  children?: ComponentChildren;
  // RF-VE-18: what it is sold by.
  onUnit: (chosen: ChosenUnit) => void;
  onMarkup: (markup: number) => void;
  onDiscount: (isOn: boolean) => void;
  onBackToCalculated: () => void;
  onPhoto: () => void;
  onBarcode: () => void;
  onOpenCard: () => void;
  onClose: () => void;
}

// The product's screen opens with «Ver productos».
const DetailFoot = ({ onOpenCard, onClose }: ProductDetailProps): JSX.Element => (
  <OverlayFoot
    start={
      canDo("products.view") && (
        <Button variant="plain" icon="external-link" onClick={onOpenCard}>
          Ver la ficha completa
        </Button>
      )
    }
  >
    <Button variant="soft" onClick={onClose}>
      Cerrar
    </Button>
  </OverlayFoot>
);

// All the data of a product, the same as in Productos: sale price, stock, markup, how the price comes
// out and «Más datos» (docs/ux/lineamientos.md). A markup
// chosen here also goes to whoever opened it (the line of the sale).
export const ProductDetail = (props: ProductDetailProps): JSX.Element => {
  const { product } = props;
  const { markup, discount, price, pick, applyDiscount } = useDetailPrice(props);
  // An empty datum leaves no dot of its own.
  const sub = [product.brand, product.presentation, product.supplier].filter(Boolean).join(" · ");
  return (
    <Overlay
      title="Producto"
      icon="package"
      isIconDesktopOnly
      width={460}
      foot={<DetailFoot {...props} />}
      onClose={props.onClose}
    >
      <div class={styles.detail}>
        <ProductHead product={product} sub={sub} onPhoto={props.onPhoto} onBarcode={props.onBarcode} />
        {props.children}
        {props.manualPrice !== null && (
          <ManualNotice price={props.manualPrice} onBack={props.onBackToCalculated} />
        )}
        <ProductPriceHero product={product} price={price} />
        <ProductMarkup markups={props.markups} value={markup} onChange={pick} isStart />
        <SaleUnitField product={product} onChoose={props.onUnit} />
        <ProductPricing
          product={product}
          markup={markup}
          lineDiscount={discount}
          suggestedDiscount={props.suggestedDiscount}
          onDiscount={applyDiscount}
        />
        <SupplierRow product={product} />
        <ProductMore product={product} />
      </div>
    </Overlay>
  );
};
