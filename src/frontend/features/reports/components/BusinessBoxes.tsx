// CU-16 RF-RE-02 RF-US-22 RF-AN-04
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { useNavigate } from "@lib/router/useNavigate";
import { MiniStat } from "@modules/ui-kit/client/ui/index";
import type { PermissionId } from "@modules/access/shared/types";
import { anomalySeers } from "@shared/anomalies/anomalyCatalog";
import { grossMargin } from "@shared/reports/grossMargin";
import { useReports } from "../useReports";
import styles from "./BusinessPanel.module.css";

interface BoxProps {
  label: string;
  value: string;
  note: string;
  // The screen it opens, for whoever may open it (RF-US-22).
  to?: { path: string; permissions: readonly PermissionId[] };
}

const Box = ({ label, value, note, to }: BoxProps): JSX.Element => {
  const navigate = useNavigate();
  const path = to && canDo(...to.permissions) ? to.path : null;
  return (
    <MiniStat
      label={label}
      note={note}
      isRound
      class={styles.box}
      onClick={path ? () => navigate(path) : undefined}
    >
      <b class={styles.boxValue}>{value}</b>
    </MiniStat>
  );
};

// The screens a box opens, each with what opens it.
const opens = {
  receive: { path: "/receive", permissions: ["receive.save"] },
  invoices: { path: "/invoices", permissions: ["invoices.manage"] },
  customers: { path: "/customers", permissions: ["customers.view"] },
  anomalies: { path: "/anomalies", permissions: anomalySeers },
} satisfies Record<string, BoxProps["to"]>;

const marginText = (margin: number | null): string =>
  margin === null ? "—" : formatPercent(margin, { decimals: 1 });

// Today's debts and open anomalies: only the kinds the person sees; none when the server leaves the number out,
// for whoever sees no kind (RF-AN-04).
const TodayBoxes = (): JSX.Element => {
  const today = useReports().data.today;
  return (
    <>
      <Box
        label="Deben los clientes"
        value={formatMoney(today.customersOwe)}
        note="Hoy"
        to={opens.customers}
      />
      <Box
        label="Se debe a proveedores"
        value={formatMoney(today.owedToSuppliers)}
        note="Hoy"
        to={opens.invoices}
      />
      {today.openAnomalies !== undefined && (
        <Box
          label="Anomalías abiertas"
          value={String(today.openAnomalies)}
          note="Para revisar"
          to={opens.anomalies}
        />
      )}
    </>
  );
};

export const BusinessBoxes = (): JSX.Element => {
  const now = useReports().report.value;
  return (
    <div class={styles.boxes}>
      <Box label="Compras" value={formatMoney(now.purchases)} note="Mercadería recibida" to={opens.receive} />
      <Box
        label="Pagado a proveedores"
        value={formatMoney(now.paidToSuppliers)}
        note="Facturas marcadas pagadas"
        to={opens.invoices}
      />
      <Box
        label="Cobrado a clientes"
        value={formatMoney(now.collectedFromCustomers)}
        note="De cuenta corriente"
        to={opens.customers}
      />
      <Box label="Margen bruto" value={marginText(grossMargin(now))} note="Ganancia sobre ventas" />
      <TodayBoxes />
    </div>
  );
};
