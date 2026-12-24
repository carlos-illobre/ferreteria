// CU-16 RF-RE-01 RF-RE-02
import type { ComponentChildren, JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, Stack } from "@modules/ui-kit/client/ui/index";
import { useReports } from "../useReports";
import { BusinessPanel } from "./BusinessPanel";
import { InventoryCard } from "./InventoryCard";
import { PeriodPicker } from "./PeriodPicker";
import { ReportStats } from "./ReportStats";
import { SalesBars } from "./SalesBars";
import { TopSold } from "./TopSold";
import styles from "./ReportsPhone.module.css";

const PhoneCard = ({ title, children }: { title?: string; children: ComponentChildren }): JSX.Element => (
  <Card isPop>
    <CardBody gap="none">
      {title && <div class={styles.title}>{title}</div>}
      {children}
    </CardBody>
  </Card>
);

// The phone: the same in one column; the chart and «El negocio» one under the other.
export const ReportsPhone = (): JSX.Element => (
  <Stack isOneColumn>
    <PeriodPicker isBlock />
    <ReportStats />
    <PhoneCard>
      <Stack>
        <div class={styles.row}>
          <span class={styles.section}>Ventas</span>
          <span class={text.quiet}>{useReports().report.value.range}</span>
        </div>
        <SalesBars />
      </Stack>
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
  </Stack>
);
