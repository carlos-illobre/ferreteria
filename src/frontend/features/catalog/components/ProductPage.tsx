// CU-06 CU-07 RF-PR-01 RF-PR-02 RF-PR-04 RF-LP-15 RF-US-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { formatThousands } from "@lib/format/formatThousands";
import text from "@lib/theme/text.module.css";
import { Amount, Button, Card, CardBody, Hero, Page, useFlash } from "@lib/ui/index";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { addToOrder } from "@domain/OrderAdd/addToOrder";
import { ProductMore } from "@domain/ProductDetail/ProductMore";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { ProductHead } from "@domain/ProductHead/ProductHead";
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
        <MarkupPicker markups={markups} value={markup} onChange={pick} />
      </CardBody>
    </Card>
  );
};

// Leaving for another screen closes the page with the rest of Productos.
const Foot = ({ product }: { product: Product }): JSX.Element => (
  <>
    <AddToSaleButton productId={product.id} hasIcon={false} />
    <Button variant="plain" isBlock onClick={() => addToOrder({ product, isNamed: true })}>
      {`Sumar al pedido de ${product.supplier}`}
    </Button>
  </>
);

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
      <ProductMore product={product} isInCard={false} />
      <Button variant="plain" icon="external-link" onClick={openFile}>
        Ver la ficha completa
      </Button>
    </>
  );
};

// A product on the phone: the side card of the computer, in a page pushed from the side
// (docs/ux/maqueta catalog.html openPhone).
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
      foot={<Foot product={product} />}
      isFootStacked
      isStaggered
      onClose={close}
    >
      <Body product={product} />
    </Page>
  );
};
