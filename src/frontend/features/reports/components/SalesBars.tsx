// CU-16 RF-RE-01 RF-US-22
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Bars, Button, Empty, showToast, type BarsItem } from "@modules/ui-kit/client/ui/index";
import type { PeriodReport } from "@shared/reports/types";
import { useReports } from "../useReports";
import styles from "./SalesBars.module.css";

const stateOf = (index: number, current: number): BarsItem["state"] =>
  index === current ? "today" : index > current ? "future" : undefined;

// Each bar against the tallest; a stretch without sales keeps a sliver, so the bar is still there.
const itemsOf = ({ stretches, current }: PeriodReport): BarsItem[] => {
  const max = Math.max(...stretches.map(({ amount }) => amount)) || 1;
  return stretches.map(({ label, amount }, index) => ({
    label,
    value: Math.max(2, Math.round((amount / max) * 100)),
    state: stateOf(index, current),
  }));
};

const NoSales = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <div class={styles.none}>
      <div class={styles.empty}>
        <Empty icon="chart-column" title="Todavía no hay ventas">
          {canDo("sell.charge") && (
            <Button variant="soft" size="sm" onClick={() => navigate("/sell")}>
              Hacer la primera
            </Button>
          )}
        </Empty>
      </div>
    </div>
  );
};

// RF-RE-01: what sold in each stretch of the period; the current one stands out, the ones to come are
// grey. A bar tapped says how much it sold.
export const SalesBars = ({ class: className = "" }: { class?: string }): JSX.Element => {
  const report = useReports().report.value;
  if (!report.salesCount) return <NoSales />;
  const pick = (index: number): void => {
    const stretch = report.stretches[index];
    if (stretch)
      showToast({ text: `${stretch.label}: ${formatMoney(stretch.amount)}`, icon: "chart-column" });
  };
  return (
    <Bars
      key={report.range}
      items={itemsOf(report)}
      stagger={45}
      class={`${styles.bars} ${className}`}
      onPick={pick}
    />
  );
};
