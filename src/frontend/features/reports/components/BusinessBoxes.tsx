// CU-16 RF-RE-02
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { formatMoney } from "@lib/format/formatMoney";
import { grossMargin } from "@shared/reports/grossMargin";
import { useReports } from "../useReports";
import styles from "./BusinessPanel.module.css";

interface BoxProps {
  label: string;
  value: string;
  note: string;
  // The screen it opens.
  to?: string;
}

const Box = ({ label, value, note, to }: BoxProps): JSX.Element => {
  const navigate = useNavigate();
  const parts = (
    <>
      <span class={styles.quieter}>{label}</span>
      <b class={styles.boxValue}>{value}</b>
      <span class={styles.quieter}>{note}</span>
    </>
  );
  if (!to) return <div class={styles.box}>{parts}</div>;
  return (
    <button type="button" class={`${styles.box} ${styles.isAction}`} onClick={() => navigate(to)}>
      {parts}
    </button>
  );
};

const marginText = (margin: number | null): string =>
  margin === null ? "—" : `${margin.toFixed(1).replace(".", ",")} %`;

// Purchases, payments and collections of the period; the margin; today's debts and open anomalies.
export const BusinessBoxes = (): JSX.Element => {
  const { report, data } = useReports();
  const now = report.value;
  const today = data.today;
  return (
    <div class={styles.boxes}>
      <Box label="Compras" value={formatMoney(now.purchases)} note="Mercadería recibida" to="/receive" />
      <Box
        label="Pagado a proveedores"
        value={formatMoney(now.paidToSuppliers)}
        note="Facturas marcadas pagadas"
        to="/invoices"
      />
      <Box
        label="Cobrado a clientes"
        value={formatMoney(now.collectedFromCustomers)}
        note="De cuenta corriente"
        to="/customers"
      />
      <Box label="Margen bruto" value={marginText(grossMargin(now))} note="Ganancia sobre ventas" />
      <Box label="Deben los clientes" value={formatMoney(today.customersOwe)} note="Hoy" to="/customers" />
      <Box
        label="Se debe a proveedores"
        value={formatMoney(today.owedToSuppliers)}
        note="Hoy"
        to="/invoices"
      />
      <Box
        label="Anomalías abiertas"
        value={String(today.openAnomalies)}
        note="Para revisar"
        to="/anomalies"
      />
    </div>
  );
};
