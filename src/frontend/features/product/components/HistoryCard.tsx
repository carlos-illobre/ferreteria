// CU-07 RF-LP-07
import type { JSX } from "preact";
import { Help, Segmented } from "@lib/ui/index";
import { priceRise } from "@shared/catalog/priceRise";
import type { MonthPrice } from "@shared/catalog/types";
import { useProduct } from "../useProduct";
import type { HistorySpan } from "../createProduct";
import { HistoryBars } from "./HistoryBars";
import { ProductCard } from "./ProductCard";
import styles from "./HistoryCard.module.css";

const spans: { value: `${HistorySpan}`; label: string }[] = [
  { value: "6", label: "6 meses" },
  { value: "12", label: "1 año" },
];

export interface Rise {
  verb: string;
  percent: string;
  span: string;
}

// «subió 38 % en 6 meses», or «bajó» when it went down.
export const riseOf = (months: MonthPrice[], span: HistorySpan): Rise => {
  const rise = priceRise(months);
  return {
    verb: rise < 0 ? "bajó" : "subió",
    percent: `${Math.abs(rise)} %`,
    span: span === 6 ? "6 meses" : "1 año",
  };
};

// RF-LP-07: how the supplier's list price changed, month by month; the last bar is today's list.
export const HistorySpanSwitch = (): JSX.Element => {
  const state = useProduct();
  return (
    <Segmented
      label="Meses"
      options={spans}
      value={`${state.span.value}`}
      onChange={(value) => (state.span.value = Number(value) as HistorySpan)}
    />
  );
};

export const HistoryCard = (): JSX.Element => {
  const state = useProduct();
  const span = state.span.value;
  const months = state.file.value.priceHistory.slice(-span);
  const rise = riseOf(months, span);
  const head = (
    <>
      <HistorySpanSwitch />
      <Help title="Historial">
        {`Cómo fue cambiando el precio de lista de ${state.file.value.product.supplier}, mes a mes. La barra turquesa es la lista actual.`}
      </Help>
    </>
  );
  return (
    <ProductCard title="Historial" head={head} delay={120}>
      <div class={styles.hist}>
        <HistoryBars months={months} />
        <span class={styles.quieter}>
          {`Precio de lista sin IVA · ${rise.verb} `}
          <b>{rise.percent}</b>
          {` en ${rise.span}`}
        </span>
      </div>
    </ProductCard>
  );
};
