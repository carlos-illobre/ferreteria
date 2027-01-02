// CU-07 RF-LP-07
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, Help, Segmented } from "@modules/ui-kit/client/ui/index";
import { priceRise } from "@shared/catalog/priceRise";
import type { MonthPrice } from "@shared/catalog/types";
import { useProductRecord } from "../useProductRecord";
import type { HistorySpan } from "../createProductRecord";
import { HistoryBars } from "./HistoryBars";
import { listPriceName } from "./vatFacts";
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
    percent: formatPercent(Math.abs(rise)),
    span: span === 6 ? "6 meses" : "1 año",
  };
};

// RF-LP-07: how the supplier's list price changed, month by month; the last bar is today's list.
// On the phone the switch takes the whole width, like the phone's other switches.
export const HistorySpanSwitch = ({ isBlock = false }: { isBlock?: boolean }): JSX.Element => {
  const record = useProductRecord();
  return (
    <Segmented
      label="Meses"
      options={spans}
      isBlock={isBlock}
      value={`${record.span.value}`}
      onChange={(value) => (record.span.value = Number(value) as HistorySpan)}
    />
  );
};

export const HistoryCard = (): JSX.Element => {
  const record = useProductRecord();
  const span = record.span.value;
  const months = record.file.value.priceHistory.slice(-span);
  const rise = riseOf(months, span);
  const help = (
    <>
      <HistorySpanSwitch />
      <Help title="Historial">
        {`Cómo fue cambiando el precio de lista de ${record.file.value.product.supplier}, mes a mes. La barra turquesa es la lista actual.`}
      </Help>
    </>
  );
  return (
    <Card title="Historial" help={help} isHeadTight isFill isPop delay={120}>
      <div class={styles.hist}>
        <HistoryBars months={months} />
        <span class={text.quieter}>
          {`${listPriceName(record.file.value.product)} · ${rise.verb} `}
          <b>{rise.percent}</b>
          {` en ${rise.span}`}
        </span>
      </div>
    </Card>
  );
};
