// CU-06 CU-07 RF-PR-01 RF-PR-02 RF-PR-04 RF-LP-15 RF-US-07 RF-US-22
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Amount, Button, Card, CardBody, Hero, Page, useFlash } from "@modules/ui-kit/client/ui/index";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { addToOrder } from "@domain/OrderAdd/addToOrder";
import { ProductMore } from "@domain/ProductDetail/ProductMore";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { ProductHead } from "@domain/ProductHead/ProductHead";
import { SupplierRow } from "@domain/ProductRow/SupplierRow";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { useMarkup } from "../useMarkup";

const PriceCard = ({ product }: { product: Product }): JSX.Element => {
  const catalog = useCatalog();
  const { markup, price, markups, pick } = useMarkup(product);
  const flash = useFlash<HTMLSpanElement>(price === null ? null : formatThousands(price));
  return (
    <Card>
      <CardBody>
        <ProductHead
          product={product}
          sub={`${product.brand} · ${product.presentation}`}
          onPhoto={() => (catalog.photoId.value = product.id)}
          onBarcode={() => (catalog.barcodeId.value = product.id)}
        />
        <Hero
          size="xl"
          numberRef={flash}
          isKept
          note={
            <>
              {"Stock: "}
              <StockLabel product={product} />
            </>
          }
        >
          {price === null ? <span class={text.quiet}>Elegí el %</span> : <Amount value={price} />}
        </Hero>
        {canDo("products.edit") && <MarkupPicker markups={markups} value={markup} onChange={pick} />}
      </CardBody>
    </Card>
  );
};

// Leaving for another screen closes the page with the rest of Productos. Adding to the sale asks for «Vender»;
// to the order, for «Pedidos»; without either, no foot.
const footOf = (product: Product): JSX.Element | null => {
  const [canSell, canOrder] = [canDo("sell.charge"), canDo("orders.manage")];
  if (!canSell && !canOrder) return null;
  return (
    <>
      {canSell && <AddToSaleButton productId={product.id} hasIcon={false} />}
      {canOrder && (
        <Button variant="plain" isBlock onClick={() => addToOrder({ product, isNamed: true })}>
          {`Sumar al pedido de ${product.supplier}`}
        </Button>
      )}
    </>
  );
};

const Body = ({ product }: { product: Product }): JSX.Element => {
  const navigate = useNavigate();
  const { markup } = useMarkup(product);
  const openFile = (): void => navigate(`/product/${product.id}`);
  return (
    <>
      <PriceCard product={product} />
      <ProductPricing
        product={product}
        markup={markup}
        lineDiscount={null}
        isInCard={false}
        label="Cómo sale"
        isGeneric
      />
      <SupplierRow product={product} isInCard={false} />
      <ProductMore product={product} isInCard={false} />
      <Button variant="plain" icon="external-link" onClick={openFile}>
        Ver la ficha completa
      </Button>
    </>
  );
};

// A product on the phone: the side card of the computer, in a page pushed from the side.
export const ProductPage = (): JSX.Element | null => {
  const catalog = useCatalog();
  const product = catalog.products.value.find(({ id }) => id === catalog.pageId.value);
  if (!product) return null;
  const close = (): void => {
    catalog.pageId.value = null;
  };
  return (
    <Page
      title={product.brand}
      back="Productos"
      foot={footOf(product)}
      isFootStacked
      isStaggered
      onClose={close}
    >
      <Body product={product} />
    </Page>
  );
};
