// CU-06 CU-07 RF-VE-10 RF-IN-11 RF-LP-15 RF-US-07 RF-US-22
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, CardBody } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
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

// Adding to the sale asks for «Vender»; to the order, for «Pedidos».
export const SideFoot = ({ product }: SideProductProps): JSX.Element => (
  <>
    {canDo("sell.charge") && <AddToSaleButton productId={product.id} shortcut="catalog.sell" />}
    <div class={styles.links}>
      {canDo("orders.manage") && (
        <Button
          variant="plain"
          size="sm"
          icon="clipboard-plus"
          data-shortcut="catalog.order"
          onClick={() => addToOrder({ product, isNamed: true })}
        >
          {`Sumar al pedido de ${product.supplier}`}
        </Button>
      )}
      <Button variant="plain" size="sm" icon="external-link" onClick={useOpenFile(product)}>
        Ver la ficha completa
      </Button>
    </div>
  </>
);

// The product chosen: photo and barcode, sale price with its markup and formula, and its data
// (the same pieces as «Producto» in Vender).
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
          onRemoveBarcode={(code) => catalog.removeBarcode(product, code)}
        />
      </div>
      <ProductPrice product={product} />
    </CardBody>
  );
};
