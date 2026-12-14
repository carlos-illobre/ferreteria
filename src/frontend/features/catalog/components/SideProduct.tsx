// CU-06 CU-07 RF-VE-10 RF-IN-11 RF-LP-15 RF-US-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/motion/useNavigate";
import { Button, Icon } from "@lib/ui/index";
import { addToOrder } from "@domain/OrderAdd/addToOrder";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { ProductHead } from "@domain/ProductHead/ProductHead";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { ProductPrice } from "./ProductPrice";
import styles from "./CatalogSide.module.css";

export interface SideProductProps {
  product: Product;
}

// «Ver la ficha completa»: the name flies to the title of the product's screen.
const useOpenFile = (product: Product): (() => void) => {
  const navigate = useNavigate();
  return () =>
    navigate(`/product/${product.id}`, {
      from: () => document.querySelector("[data-product-name]"),
      to: () => document.querySelector("[data-screen-title]"),
    });
};

const SideFoot = ({ product }: SideProductProps): JSX.Element => (
  <div class={styles.foot}>
    <AddToSaleButton productId={product.id} />
    <div class={styles.links}>
      <Button variant="plain" size="sm" onClick={() => addToOrder({ product, isNamed: true })}>
        <Icon name="clipboard-plus" size="s" />
        {`Sumar al pedido de ${product.supplier}`}
      </Button>
      <Button variant="plain" size="sm" onClick={useOpenFile(product)}>
        <Icon name="external-link" size="s" />
        Ver la ficha completa
      </Button>
    </div>
  </div>
);

// The product chosen: photo and barcode, sale price with its markup and formula, and its data
// (docs/ux/maqueta catalog.html sideHtml; the same pieces as «Producto» in Vender).
export const SideProduct = ({ product }: SideProductProps): JSX.Element => {
  const catalog = useCatalog();
  return (
    <>
      <div class={styles.body}>
        <div class={styles.head}>
          <ProductHead
            product={product}
            sub={`${product.brand} · ${product.presentation}`}
            onPhoto={(thumb) => photoMorph.open(thumb, () => (catalog.photoId.value = product.id))}
            onBarcode={() => (catalog.barcodeId.value = product.id)}
          />
        </div>
        <ProductPrice product={product} />
      </div>
      <SideFoot product={product} />
    </>
  );
};
