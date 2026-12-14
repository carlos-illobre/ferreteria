import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Help, Icon, useViewport } from "@lib/ui/index";
import { ProductFinder } from "@domain/ProductFinder/ProductFinder";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { Product } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./FinderRow.module.css";

// Each suggestion shows the price at its last markup; one never sold says so (RF-PR-03).
const priceOf = (product: Product): JSX.Element => {
  const price = priceFromCost(product, product.lastMarkup, null).unitPrice;
  return (
    <span class={styles.price} data-keep>
      {price === null ? "Sin vender" : formatMoney(price)}
    </span>
  );
};

// A discontinued product is still sold while there is stock (RF-VE-02).
const isSellable = (product: Product): boolean => !product.isDiscontinued || (product.stock ?? 0) > 0;

// Scan or search to add a product to the sale (CU-09 step 2).
export const FinderRow = (): JSX.Element => {
  const sell = useSell();
  const isPhone = useViewport().isPhone.value;
  return (
    <div class={styles.row}>
      {/* The scanner opens in T3 (docs/plan/construccion-frontend.md). */}
      <button
        type="button"
        class={styles.scan}
        aria-label="Escanear"
        data-tip={isPhone ? undefined : "Escanear"}
      >
        <Icon name="scan-barcode" class={styles.scanIcon} />
      </button>
      <ProductFinder
        products={sell.data.products.filter(isSellable)}
        placeholder={isPhone ? "Buscá un producto" : "Buscá un producto para sumarlo"}
        isLarge={!isPhone}
        meta={priceOf}
        onPick={sell.addProduct}
      />
      {!isPhone && (
        <Help title="Sumar productos" width={340}>
          <p>
            Escribí parte del nombre, la marca o el código y elegilo de la lista: se suma a la venta. Si ya
            estaba, suma uno más.
          </p>
          <p>
            Con el botón de escanear, a la izquierda, se abre la cámara de la computadora (o, si lo elegís
            ahí, el celular): lo que leas se suma a esta venta.
          </p>
        </Help>
      )}
    </div>
  );
};
