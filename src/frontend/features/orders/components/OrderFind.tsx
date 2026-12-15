// CU-06 CU-12 RF-LP-16 RF-US-06
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Help, Pill, useViewport } from "@lib/ui/index";
import { ScanButton } from "@domain/BarcodeScanner/ScanButton";
import { ProductFinder } from "@domain/ProductFinder/ProductFinder";
import type { Product } from "@shared/sell/types";
import { getOffer } from "../api";
import { useOrder } from "../useOrder";
import styles from "./OrderFind.module.css";

// RF-LP-16: on offer, the offer's price and until when; else the list's.
const PriceOf = ({ product }: { product: Product }): JSX.Element => {
  const offer = getOffer(product.id);
  return (
    <span class={styles.price}>
      {offer ? (
        <Pill tone="action">{`Oferta ${formatMoney(offer.price)} · vence ${offer.until}`}</Pill>
      ) : (
        formatMoney(product.listPrice)
      )}
    </span>
  );
};

// Scan or search only in the supplier's list; the ones on offer first (docs/ux/maqueta order.html #q).
export const OrderFind = (): JSX.Element => {
  const order = useOrder();
  const { supplier } = order.order.value;
  const isPhone = useViewport().isPhone.value;
  return (
    <div class={styles.row}>
      <ScanButton onScan={() => (order.isScanning.value = true)} />
      <div class={styles.grow}>
        <ProductFinder
          products={order.products.value}
          placeholder={`Sumá un producto de ${supplier}`}
          isLarge={!isPhone}
          meta={(product) => <PriceOf product={product} />}
          onPick={order.add}
        />
      </div>
      {!isPhone && (
        <Help title="Sumar productos">
          Buscás solo en la lista de {supplier}, por nombre o escaneando el código. Los que están{" "}
          <b>en oferta</b> aparecen primero, con el precio de la oferta y hasta cuándo vale; en el pedido se
          usa ese precio.
        </Help>
      )}
    </div>
  );
};
