// CU-06 CU-12 RF-LP-16 RF-LP-19 RF-US-06
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Help, Pill, useViewport } from "@modules/ui-kit/client/ui/index";
import { catalogPrep } from "@domain/DeviceCatalog/deviceCatalog";
import { FindRow } from "@domain/ProductFinder/FindRow";
import { ProductFinder } from "@domain/ProductFinder/ProductFinder";
import { listedPriceOf } from "@shared/sell/listedPriceOf";
import type { Product } from "@shared/sell/types";
import { useOrder } from "../useOrder";
import styles from "./OrderFind.module.css";

// RF-LP-16: on offer, the offer's price and until when; else the list's.
const PriceOf = ({ product }: { product: Product }): JSX.Element => {
  const offer = useOrder().offers[product.id];
  return (
    <span class={styles.price}>
      {offer ? (
        <Pill tone="action">{`Oferta ${formatMoney(offer.price)} · vence ${offer.until}`}</Pill>
      ) : (
        formatMoney(listedPriceOf(product))
      )}
    </span>
  );
};

// Scan or search only in the supplier's list; the ones on offer first. RF-LP-19: while the device's catalog
// arrives for the first time, it says so.
export const OrderFind = (): JSX.Element => {
  const order = useOrder();
  const { supplier } = order.order.value;
  const isPhone = useViewport().isPhone.value;
  const help = (
    <Help title="Sumar productos">
      Buscás solo en la lista de {supplier}, por nombre o escaneando el código. Los que están <b>en oferta</b>{" "}
      aparecen primero, con el precio de la oferta y hasta cuándo vale; en el pedido se usa ese precio.
    </Help>
  );
  return (
    <FindRow help={help} scanShortcut="order.scan" onScan={() => (order.isScanning.value = true)}>
      <ProductFinder
        products={order.supplierProducts.value}
        prep={catalogPrep.value}
        placeholder={`Sumá un producto de ${supplier}`}
        isLarge={!isPhone}
        meta={(product) => <PriceOf product={product} />}
        shortcut="order.find"
        isMain
        isBuying
        onPick={order.add}
      />
    </FindRow>
  );
};
