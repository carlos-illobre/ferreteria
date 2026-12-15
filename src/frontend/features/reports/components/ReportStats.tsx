// CU-16 RF-RE-02 RF-RE-03 RF-RE-05
import type { ComponentChildren, JSX } from "preact";
import { useNavigate } from "@lib/motion/useNavigate";
import { CountUp, Help, Stat, Stats, useViewport, type IconName } from "@lib/ui/index";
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

// lib/ui/Icon has no «piggy-bank» (the mockup's for the result) yet: «hand-coins» stands in.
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
    icon: "hand-coins",
    label: "Resultado",
    help: "La ganancia estimada menos los costos fijos. Es una estimación, no un balance contable.",
  },
];

// The «?» inside a card that opens its detail: its tap does not open the detail.
const InnerHelp = ({ title, children }: { title: string; children: ComponentChildren }): JSX.Element => (
  <span class={styles.help} onClick={(event) => event.stopPropagation()}>
    <Help title={title}>{children}</Help>
  </span>
);

// The card works as a button around the Stat, as the mockup's (a <button> can not hold the «?» button).
const Opens = ({ onOpen, children }: { onOpen: () => void; children: ComponentChildren }): JSX.Element => (
  <div
    role="button"
    tabIndex={0}
    class={styles.opens}
    onClick={onOpen}
    onKeyDown={(event) => {
      if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      onOpen();
    }}
  >
    {children}
  </div>
);

const useValues = (): Record<Card["id"], number> => {
  const report = useReports().report.value;
  return {
    sales: report.sales,
    profit: report.profit,
    fixedCosts: report.fixedCosts,
    result: periodResult(report),
  };
};

// Sales, estimated profit, fixed costs and the result; each opens its detail (the fixed costs, their screen).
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
        <Opens key={card.id} onOpen={() => open(card.id)}>
          <Stat
            {...(isPhone ? {} : { icon: card.icon })}
            class={styles.stat}
            label={
              <>
                {card.label}
                {!isPhone && " "}
                {!isPhone && <InnerHelp title={card.label}>{card.help}</InnerHelp>}
              </>
            }
            note={report.value.changes[card.id]}
          >
            <span class={styles.value}>
              <CountUp value={values[card.id]} />
            </span>
          </Stat>
        </Opens>
      ))}
    </Stats>
  );
};
