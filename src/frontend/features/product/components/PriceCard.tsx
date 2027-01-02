// CU-07 RF-PR-01 RF-PR-02 RF-PR-04 RF-LP-14 RF-US-07 RF-US-22
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Card, CardBody, Help } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { SupplierRow } from "@domain/ProductRow/SupplierRow";
import { DoubtPill } from "@domain/ProductRow/DoubtPill";
import { SaleUnitField } from "@domain/SaleUnit/SaleUnitField";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import type { Product } from "@shared/sell/types";
import { withMin } from "../withMin";
import { useProductRecord } from "../useProductRecord";
import { PriceCompare } from "./PriceCompare";
import { PriceHero } from "./PriceHero";
import { RecordMarkup } from "./RecordMarkup";
import { StatusPill } from "./StatusPill";

const PriceHelp = ({ product }: { product: Product }): JSX.Element => (
  <Help title="El precio de venta" width={360}>
    <p>{`El precio sale de la lista de ${product.supplier}:`}</p>
    <ol>
      <li>
        {product.lastOrderDiscount ? (
          <>
            Precio de lista menos el <b>{formatPercent(product.lastOrderDiscount)}</b> de descuento del último
            pedido.
          </>
        ) : (
          "Precio de lista."
        )}
      </li>
      <li>Más el porcentaje elegido.</li>
      <li>
        {product.listIncludesVat
          ? "El IVA no se suma: ya viene incluido en la lista."
          : `Al final, más el IVA (${formatPercent(product.vatRate)}), porque la lista no lo trae.`}
      </li>
    </ol>
    <p>El precio por unidad no se redondea: en la venta se redondea solo el total, al final.</p>
    <p>El porcentaje que elijas queda recordado para este producto.</p>
  </Help>
);

const Sell = ({ id, isNotForSale }: { id: string; isNotForSale: boolean }): JSX.Element => (
  <AddToSaleButton productId={id} isNotForSale={isNotForSale} shortcut="product.sell" />
);

// RF-PR-01..05, RF-PR-09: the suggested sale price, its markup, how it comes out, and the prices to
// compare it with; «Agregar a la venta» at the bottom (not for a product not for sale, RF-LP-14). Choosing the % asks
// for «Cambiar productos»; adding to the sale, for «Vender».
export const PriceCard = (): JSX.Element => {
  const record = useProductRecord();
  const { product, status } = record.file.value;
  const help = (
    <>
      <StatusPill status={status} />
      <DoubtPill product={product} />
      <PriceHelp product={product} />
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
      foot={canDo("sell.charge") && <Sell id={product.id} isNotForSale={status === "notForSale"} />}
    >
      <CardBody isScroll>
        <PriceHero />
        <RecordMarkup />
        <SaleUnitField product={withMin(record.file.value)} onChoose={record.chooseUnit} />
        <ProductPricing
          product={product}
          markup={record.markup.value}
          lineDiscount={null}
          hasNotes={false}
          isGeneric
        />
        <SupplierRow product={product} onDoubt={record.markDoubt} />
        <PriceCompare />
      </CardBody>
    </Card>
  );
};
