// CU-06 CU-07 RF-VE-10 RF-IN-11 RF-LP-15 RF-US-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, CardBody } from "@lib/ui/index";
import { addToOrder } from "@domain/OrderAdd/addToOrder";
import { ProductHead } from "@domain/ProductHead/ProductHead";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { ProductPrice } from "./ProductPrice";
import styles from "./CatalogSide.module.css";

export interface SideProductProps {
  product: Product;
}

// «Ver la ficha completa»: the product's screen.
const useOpenFile = (product: Product): (() => void) => {
  const navigate = useNavigate();
  return () => navigate(`/product/${product.id}`);
};

export const SideFoot = ({ product }: SideProductProps): JSX.Element => (
  <>
    <AddToSaleButton productId={product.id} />
    <div class={styles.links}>
      <Button
        variant="plain"
        size="sm"
        icon="clipboard-plus"
        onClick={() => addToOrder({ product, isNamed: true })}
      >
        {`Sumar al pedido de ${product.supplier}`}
      </Button>
      <Button variant="plain" size="sm" icon="external-link" onClick={useOpenFile(product)}>
        Ver la ficha completa
      </Button>
    </div>
  </>
);

// The product chosen: photo and barcode, sale price with its markup and formula, and its data
// (docs/ux/maqueta catalog.html sideHtml; the same pieces as «Producto» in Vender).
export const SideProduct = ({ product }: SideProductProps): JSX.Element => {
  const catalog = useCatalog();
  return (
    <CardBody gap="s4">
      <div class={styles.head}>
        <ProductHead
          product={product}
          sub={`${product.brand} · ${product.presentation}`}
          onPhoto={() => (catalog.photoId.value = product.id)}
          onBarcode={() => (catalog.barcodeId.value = product.id)}
        />
      </div>
      <ProductPrice product={product} />
    </CardBody>
  );
};
