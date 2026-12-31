// CU-16 RF-RE-02 RF-RE-03 RF-RE-05 RF-US-22
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { CountUp, Stat, Stats, useViewport, type IconName } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { periodResult } from "@shared/reports/periodResult";
import type { StatDetail } from "../createReports";
import { useReports } from "../useReports";
import styles from "./ReportStats.module.css";

interface Card {
  id: StatDetail | "fixedCosts";
  icon: IconName;
  label: string;
  help: string;
}

const cards: Card[] = [
  {
    id: "sales",
    icon: "receipt",
    label: "Ventas",
    help: "Todo lo vendido en el período, también lo vendido a cuenta corriente, sin contar lo anulado ni lo devuelto.",
  },
  {
    id: "profit",
    icon: "trending-up",
    label: "Ganancia estimada",
    help: "Lo vendido menos lo que costó cada producto según la lista del proveedor (con el descuento del último pedido).",
  },
  {
    id: "fixedCosts",
    icon: "wallet",
    label: "Costos fijos",
    help: "Los costos fijos y los impuestos pagados en el período: alquiler, sueldos, servicios, impuestos y otros. El costo de la mercadería ya está descontado en la ganancia.",
  },
  {
    id: "result",
    icon: "piggy-bank",
    label: "Resultado",
    help: "La ganancia estimada menos los costos fijos. Es una estimación, no un balance contable.",
  },
];

const useValues = (): Record<Card["id"], number> => {
  const report = useReports().report.value;
  return {
    sales: report.sales,
    profit: report.profit,
    fixedCosts: report.fixedCosts,
    result: periodResult(report),
  };
};

// Sales, estimated profit, fixed costs and the result; each opens its detail (the fixed costs, their screen, for
// whoever may open it: RF-US-22).
export const ReportStats = (): JSX.Element => {
  const { report, detail } = useReports();
  const values = useValues();
  const navigate = useNavigate();
  const isPhone = useViewport().isPhone.value;
  const open = (id: Card["id"]): void =>
    id === "fixedCosts" ? navigate("/expenses") : void (detail.value = id);
  return (
    <Stats class={styles.stats}>
      {cards.map((card) => (
        <Stat
          key={card.id}
          {...(isPhone ? {} : { icon: card.icon, help: { title: card.label, body: card.help } })}
          class={`${styles.stat} ${card.id === "result" ? styles.result : ""}`}
          label={card.label}
          note={report.value.changes[card.id]}
          {...((card.id !== "fixedCosts" || canDo("expenses.manage")) && { onClick: () => open(card.id) })}
        >
          <CountUp value={values[card.id]} />
        </Stat>
      ))}
    </Stats>
  );
};
