// CU-16 RF-RE-01 RF-RE-02
import type { JSX } from "preact";
import { Help } from "@lib/ui/index";
import { useReports } from "../useReports";
import { ChartCard } from "./ChartCard";
import { InventoryCard } from "./InventoryCard";
import { PeriodPicker } from "./PeriodPicker";
import { ReportStats } from "./ReportStats";
import { TopSold } from "./TopSold";
import text from "./reportsText.module.css";
import styles from "./ReportsDesktop.module.css";

const TopCard = (): JSX.Element => (
  <div class={`${styles.card} ${styles.top}`}>
    <div class={styles.head}>
      <h2 class={styles.title}>Lo más vendido</h2>
      <Help title="Lo más vendido">
        Los productos que más plata dejaron en el período, sumando todas sus ventas.
      </Help>
    </div>
    <div class={`${styles.body} ${styles.scroll}`}>
      <TopSold />
    </div>
  </div>
);

// The period on top, its four numbers, the chart (or «El negocio») and, at the side, what sold most
// and the count's progress (docs/ux/maqueta/desktop/reports).
export const ReportsDesktop = (): JSX.Element => (
  <div class={styles.rep}>
    <div class={styles.bar}>
      <PeriodPicker />
      <Help title="El período">
        Elegí el período que querés mirar. Todos los números y el gráfico cambian juntos.
      </Help>
      <span class={`${text.quiet} ${styles.range}`}>{useReports().report.value.range}</span>
    </div>
    <ReportStats />
    <div class={styles.main}>
      <ChartCard />
      <div class={styles.side}>
        <TopCard />
        <div class={styles.card}>
          <div class={styles.body}>
            <InventoryCard />
          </div>
        </div>
      </div>
    </div>
  </div>
);
