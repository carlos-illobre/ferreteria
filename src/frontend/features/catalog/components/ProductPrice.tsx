// CU-06 RF-PR-01 RF-PR-02 RF-PR-03 RF-PR-04 RF-LP-13 RF-US-22
import type { JSX } from "preact";
import { Help } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { ProductMarkup } from "@domain/ProductDetail/ProductMarkup";
import { ProductMore } from "@domain/ProductDetail/ProductMore";
import { ProductPriceHero } from "@domain/ProductDetail/ProductPriceHero";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { SupplierRow } from "@domain/ProductRow/SupplierRow";
import type { Product } from "@shared/sell/types";
import { useMarkup } from "../useMarkup";

export interface ProductPriceProps {
  product: Product;
}

const FormulaHelp = (): JSX.Element => (
  <Help title="Cómo sale el precio" width={360}>
    <p>El precio sale de la lista del proveedor, en este orden:</p>
    <ol>
      <li>El precio de la lista, menos el descuento del último pedido.</li>
      <li>Más el porcentaje que elegís (300, 200, 100, 50 o 25).</li>
      <li>Al final, más el IVA, si la lista no lo trae.</li>
    </ol>
    <p>El precio por unidad no se redondea: en la venta se redondea solo el total, al final.</p>
    <p>El porcentaje que elijas queda recordado para este producto.</p>
  </Help>
);

// Sale price and stock, the markup (chosen with «Cambiar productos»), how the price comes out (open) and «Más datos».
export const ProductPrice = ({ product }: ProductPriceProps): JSX.Element => {
  const { markup, price, markups, pick } = useMarkup(product);
  return (
    <>
      <ProductPriceHero product={product} price={price} help={<FormulaHelp />} />
      {canDo("products.edit") && <ProductMarkup markups={markups} value={markup} onChange={pick} />}
      <ProductPricing product={product} markup={markup} lineDiscount={null} />
      <SupplierRow product={product} />
      <ProductMore product={product} />
    </>
  );
};
