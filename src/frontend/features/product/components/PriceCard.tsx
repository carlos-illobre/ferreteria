// CU-07 RF-PR-01 RF-PR-02 RF-PR-04 RF-LP-14 RF-US-07
import type { JSX } from "preact";
import { Help } from "@lib/ui/index";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { useProduct } from "../useProduct";
import { PriceCompare } from "./PriceCompare";
import { PriceHero } from "./PriceHero";
import { ProductCard } from "./ProductCard";
import { StatusPill } from "./StatusPill";
import styles from "./card.module.css";
import price from "./PriceCard.module.css";

const PriceHelp = ({ supplier, discount }: { supplier: string; discount: number | null }): JSX.Element => (
  <Help title="El precio de venta" width={360}>
    <p>{`El precio sale de la lista de ${supplier}:`}</p>
    <ol>
      <li>
        {discount ? (
          <>
            Precio de lista menos el <b>{`${discount} %`}</b> de descuento del último pedido.
          </>
        ) : (
          "Precio de lista."
        )}
      </li>
      <li>Más el porcentaje elegido.</li>
      <li>Al final, más el IVA (21 %), porque la lista no lo trae.</li>
    </ol>
    <p>El precio por unidad no se redondea: en la venta se redondea solo el total, al final.</p>
    <p>El porcentaje que elijas queda recordado para este producto.</p>
  </Help>
);

// RF-PR-01..05, RF-PR-09: the suggested sale price, its markup, how it comes out, and the prices to
// compare it with; «Agregar a la venta» at the bottom (not for a product not for sale, RF-LP-14).
export const PriceCard = (): JSX.Element => {
  const state = useProduct();
  const { product, status } = state.file.value;
  const head = (
    <>
      <StatusPill status={status} />
      <PriceHelp supplier={product.supplier} discount={product.lastOrderDiscount} />
    </>
  );
  return (
    <ProductCard title="Precio" head={head} class={price.card}>
      <div class={`${styles.body} ${price.body}`}>
        <PriceHero />
        <MarkupPicker
          markups={state.data.settings.markups}
          value={state.markup.value}
          onChange={(markup) => (state.markup.value = markup)}
        />
        <ProductPricing
          product={product}
          markup={state.markup.value}
          lineDiscount={null}
          hasNotes={false}
          isGeneric
        />
        <PriceCompare />
      </div>
      <div class={price.foot}>
        <AddToSaleButton productId={product.id} isDisabled={status === "notForSale"} />
      </div>
    </ProductCard>
  );
};
