// CU-16 RF-RE-01 RF-RE-02
import type { ComponentChildren, JSX } from "preact";
import { useReports } from "../useReports";
import { BusinessPanel } from "./BusinessPanel";
import { InventoryCard } from "./InventoryCard";
import { PeriodPicker } from "./PeriodPicker";
import { ReportStats } from "./ReportStats";
import { SalesBars } from "./SalesBars";
import { TopSold } from "./TopSold";
import text from "./reportsText.module.css";
import styles from "./ReportsPhone.module.css";

const PhoneCard = ({ title, children }: { title?: string; children: ComponentChildren }): JSX.Element => (
  <div class={styles.card}>
    <div class={styles.body}>
      {title && <div class={styles.title}>{title}</div>}
      {children}
    </div>
  </div>
);

// The phone: the same in one column; the chart and «El negocio» one under the other
// (docs/ux/maqueta/phone/reports).
export const ReportsPhone = (): JSX.Element => (
  <div class={styles.stack}>
    <PeriodPicker isBlock />
    <ReportStats />
    <PhoneCard>
      <div class={styles.stackBody}>
        <div class={styles.row}>
          <span class={styles.section}>Ventas</span>
          <span class={text.quiet}>{useReports().report.value.range}</span>
        </div>
        <SalesBars />
      </div>
    </PhoneCard>
    <PhoneCard>
      <InventoryCard />
    </PhoneCard>
    <PhoneCard title="El negocio">
      <BusinessPanel />
    </PhoneCard>
    <PhoneCard title="Lo más vendido">
      <TopSold />
    </PhoneCard>
  </div>
);
