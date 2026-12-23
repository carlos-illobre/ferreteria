// Dev gallery: the layout pieces (side column, cards, columns) as the screens use them.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Button,
  Card,
  CardBody,
  Columns,
  Empty,
  GroupHead,
  Icon,
  MeterRows,
  MiniStat,
  Pill,
  Stack,
  Table,
  Toolbar,
} from "@modules/ui-kit/client/ui/index";
import styles from "./layoutSamples.module.css";

const owed = [
  ["ERPA", 2, 1640700],
  ["IXNOVA", 1, 642300],
  ["3GE", 1, 918750],
] as const;

// Invoices: the side column (features/invoices OwedSide + OwedList), 606 px tall.
export const SideCardSample = (): JSX.Element => (
  <div class={styles.fill} style={{ height: "606px" }}>
    <Card
      title="Se debe a cada proveedor"
      tag="aside"
      isFill
      isPop
      isFootStacked
      footHint="Se lee sola; si todavía no la pagaste, queda en «Para pagar»"
      foot={
        <Button variant="primary" size="lg" isBlock>
          <Icon name="camera" />
          <span>Fotografiar una factura</span>
        </Button>
      }
    >
      <CardBody isScroll>
        <MeterRows
          isBaseline
          rows={owed.map(([supplier, count, total]) => ({
            key: supplier,
            label: (
              <span>
                <Pill tone="outline">{supplier}</Pill>{" "}
                <span class={text.quieter}>{`${count} factura${count > 1 ? "s" : ""}`}</span>
              </span>
            ),
            amount: formatMoney(total),
            value: total,
            meterLabel: supplier,
          }))}
        />
      </CardBody>
    </Card>
  </div>
);

const debtors = [
  ["Constructora Los Álamos", 464779],
  ["Plomería Ruiz", 132500],
  ["Electricidad Don Tito", 98000],
  ["Club Social Villa Norte", 64000],
] as const;

// Customers: the top debtors (features/customers DebtSide TopDebtors).
export const MeterRowsSample = (): JSX.Element => (
  <MeterRows
    head={<GroupHead isFlush>Los que más deben</GroupHead>}
    rows={debtors.map(([name, debt]) => ({
      key: name,
      label: <span class={styles.name}>{name}</span>,
      amount: formatMoney(debt),
      value: debt,
      meterLabel: name,
    }))}
  />
);

// Count: the progress boxes (features/count ProgressCard).
export const MiniStatSample = (): JSX.Element => (
  <MiniStat label="Productos contados">
    <span class={`${styles.figure} ${text.num}`}>318</span>
  </MiniStat>
);

// Lists with no list yet (features/lists ListsDesktop NoLists).
export const TableEmptySample = (): JSX.Element => (
  <Table columns={[]} empty={<Empty icon="inbox" title="Ninguna lista vigente" />} />
);

// Anomalies (features/anomalies AnomaliesDesktop): the main column's tools row
// and list, the side card; 666 px tall.
export const LayoutSample = (): JSX.Element => (
  <div style={{ height: "666px" }}>
    <Columns
      side={<Card title="Al costado" tag="aside" isScroll isPop />}
      sideWidth="400px"
      mainRows="auto minmax(0, 1fr)"
    >
      <Toolbar isWrapping count="7 en la lista">
        <Pill tone="outline">Todas</Pill>
        <span style={{ height: "76px" }} />
      </Toolbar>
      <Stack isStaggered>
        <Card title="Uno" />
        <Card title="Dos" />
      </Stack>
    </Columns>
  </div>
);
