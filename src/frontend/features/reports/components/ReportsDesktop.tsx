// CU-16 RF-RE-01 RF-RE-02
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, Columns, Help } from "@modules/ui-kit/client/ui/index";
import { useReports } from "../useReports";
import { ChartCard } from "./ChartCard";
import { InventoryCard } from "./InventoryCard";
import { PeriodPicker } from "./PeriodPicker";
import { ReportStats } from "./ReportStats";
import { TopSold } from "./TopSold";
import styles from "./ReportsDesktop.module.css";

const TopCard = (): JSX.Element => (
  <Card
    title="Lo más vendido"
    help={
      <Help title="Lo más vendido">
        Los productos que más plata dejaron en el período, sumando todas sus ventas.
      </Help>
    }
    isFill
    isPop
  >
    <CardBody gap="none" isScrollFit>
      <TopSold />
    </CardBody>
  </Card>
);

const Side = (): JSX.Element => (
  <div class={styles.side}>
    <TopCard />
    <Card isPop>
      <CardBody gap="none">
        <InventoryCard />
      </CardBody>
    </Card>
  </div>
);

// The period on top, its four numbers, the chart (or «El negocio») and, at the side, what sold most
// and the count's progress.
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
    <Columns side={<Side />} gap="s4" canStack>
      <ChartCard />
    </Columns>
  </div>
);
