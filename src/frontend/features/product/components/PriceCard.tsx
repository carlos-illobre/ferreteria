// CU-07 RF-PR-01 RF-PR-02 RF-PR-04 RF-LP-14 RF-US-07
import type { JSX } from "preact";
import { formatPercent } from "@lib/format/formatPercent";
import { Card, CardBody, Help } from "@lib/ui/index";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { useProductRecord } from "../useProductRecord";
import { PriceCompare } from "./PriceCompare";
import { PriceHero } from "./PriceHero";
import { StatusPill } from "./StatusPill";

const PriceHelp = ({ supplier, discount }: { supplier: string; discount: number | null }): JSX.Element => (
  <Help title="El precio de venta" width={360}>
    <p>{`El precio sale de la lista de ${supplier}:`}</p>
    <ol>
      <li>
        {discount ? (
          <>
            Precio de lista menos el <b>{formatPercent(discount)}</b> de descuento del último pedido.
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
  const record = useProductRecord();
  const { product, status } = record.file.value;
  const help = (
    <>
      <StatusPill status={status} />
      <PriceHelp supplier={product.supplier} discount={product.lastOrderDiscount} />
    </>
  );
  return (
    <Card
      title="Precio"
      help={help}
      isHeadTight
      isFill
      isPop
      isFootStacked
      foot={<AddToSaleButton productId={product.id} isDisabled={status === "notForSale"} />}
    >
      <CardBody isScroll>
        <PriceHero />
        <MarkupPicker
          markups={record.data.settings.markups}
          value={record.markup.value}
          onChange={(markup) => (record.markup.value = markup)}
        />
        <ProductPricing
          product={product}
          markup={record.markup.value}
          lineDiscount={null}
          hasNotes={false}
          isGeneric
        />
        <PriceCompare />
      </CardBody>
    </Card>
  );
};
