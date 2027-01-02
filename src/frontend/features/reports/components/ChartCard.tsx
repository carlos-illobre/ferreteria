// CU-16 RF-RE-01 RF-RE-02
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, Help, Segmented } from "@modules/ui-kit/client/ui/index";
import { useReports } from "../useReports";
import { BusinessPanel } from "./BusinessPanel";
import { SalesBars } from "./SalesBars";
import styles from "./ChartCard.module.css";

const views = [
  { value: "chart" as const, label: "Ventas" },
  { value: "business" as const, label: "El negocio" },
];

const ChartHelp = (): JSX.Element => (
  <Help title="Ventas y el negocio" width={340}>
    <p>
      <b>Ventas</b>: el gráfico del período. <b>El negocio</b>: ventas por medio de pago, por factura y, si
      vendió más de una persona, por quién vendió; compras, pagos y cobros, deudas y anomalías abiertas, para
      ver si el negocio es rentable.
    </p>
    <p>Cada barra es lo que se vendió en ese tramo (un día, una semana o un mes, según el período).</p>
    <p>
      La barra de color fuerte es la del tramo <b>actual</b>, que todavía no terminó.
    </p>
    <p>Tocá una barra para ver las ventas de ese tramo.</p>
  </Help>
);

const Legend = (): JSX.Element => (
  <span class={styles.legend}>
    <span>
      <i class={styles.swatch} />
      Vendido
    </span>
    <span>
      <i class={`${styles.swatch} ${styles.today}`} />
      Actual
    </span>
  </span>
);

const Chart = (): JSX.Element => {
  const report = useReports().report.value;
  return (
    <CardBody class={styles.body}>
      <div class={text.quiet}>
        {report.salesCount ? `${report.stretchName} · ${report.salesCount} ventas` : report.stretchName}
      </div>
      <SalesBars />
    </CardBody>
  );
};

// The big card: the sales of the period as bars, or «El negocio», the numbers that say whether it pays.
export const ChartCard = (): JSX.Element => {
  const { view } = useReports();
  const isChart = view.value === "chart";
  const head = (
    <>
      <Segmented
        label="Qué mostrar"
        options={views}
        value={view.value}
        onChange={(value) => (view.value = value)}
      />
      <ChartHelp />
      {isChart && <Legend />}
    </>
  );
  return (
    <Card head={head} isPop class={styles.card}>
      {isChart ? (
        <Chart />
      ) : (
        <CardBody isScroll class={styles.body}>
          <BusinessPanel />
        </CardBody>
      )}
    </Card>
  );
};
