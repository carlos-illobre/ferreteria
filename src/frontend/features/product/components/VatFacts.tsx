// CU-07 RF-LP-17 RF-PR-08
import type { JSX } from "preact";
import type { Product } from "@shared/sell/types";

// The VAT of the list and the discount of the last order, as facts of a list.
export const VatFacts = ({ product }: { product: Product }): JSX.Element => (
  <>
    <dt>IVA</dt>
    <dd>{`${product.vatRate} %, ${product.listIncludesVat ? "incluido" : "no incluido"}`}</dd>
    {product.lastOrderDiscount !== null && (
      <>
        <dt>Desc. último pedido</dt>
        <dd>{`${product.lastOrderDiscount} %`}</dd>
      </>
    )}
  </>
);
