// CU-06 CU-07 RF-PR-01 RF-PR-02 RF-PR-04 RF-LP-15 RF-US-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/motion/useNavigate";
import { Amount, Button, Icon, Page, useFlash } from "@lib/ui/index";
import { formatThousands } from "@lib/format/formatThousands";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { addToOrder } from "@domain/OrderAdd/addToOrder";
import { ProductMore } from "@domain/ProductDetail/ProductMore";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { ProductHead } from "@domain/ProductHead/ProductHead";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { useMarkup } from "../useMarkup";
import text from "./catalogText.module.css";
import styles from "./ProductPage.module.css";

const PriceCard = ({ product }: { product: Product }): JSX.Element => {
  const catalog = useCatalog();
  const { markup, price, markups, pick } = useMarkup(product);
  const flash = useFlash<HTMLSpanElement>(price === null ? null : formatThousands(price));
  return (
    <div class={styles.card}>
      <ProductHead
        product={product}
        sub={`${product.brand} · ${product.presentation}`}
        onPhoto={(thumb) => photoMorph.open(thumb, () => (catalog.photoId.value = product.id))}
        onBarcode={() => (catalog.barcodeId.value = product.id)}
      />
      <div class={styles.hero}>
        <span ref={flash} class={styles.heroN} data-keep>
          {price === null ? <span class={text.quiet}>Elegí el %</span> : <Amount value={price} />}
        </span>
        <span class={text.quiet}>
          {"Stock: "}
          <StockLabel product={product} />
        </span>
      </div>
      <MarkupPicker markups={markups} value={markup} onChange={pick} />
    </div>
  );
};

// Leaving for another screen closes the page with the rest of Productos.
const Foot = ({ product }: { product: Product }): JSX.Element => (
  <div class={styles.foot}>
    <AddToSaleButton productId={product.id} hasIcon={false} />
    <Button variant="plain" isBlock onClick={() => addToOrder({ product, isNamed: true })}>
      {`Sumar al pedido de ${product.supplier}`}
    </Button>
  </div>
);

const Body = ({ product }: { product: Product }): JSX.Element => {
  const navigate = useNavigate();
  const { markup } = useMarkup(product);
  // The name flies to the title of the product's screen.
  const openFile = (): void =>
    navigate(`/product/${product.id}`, {
      from: () => document.querySelector("[data-product-name]"),
      to: () => document.querySelector("[data-screen-title]"),
    });
  return (
    <div class={styles.stack}>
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
      <Button variant="plain" onClick={openFile}>
        <Icon name="external-link" size="s" />
        Ver la ficha completa
      </Button>
    </div>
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
    <Page title={product.brand} back="Productos" foot={<Foot product={product} />} onClose={close}>
      <Body product={product} />
    </Page>
  );
};
