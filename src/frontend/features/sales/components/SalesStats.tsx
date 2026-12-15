// CU-10 RF-VE-12
import type { JSX } from "preact";
import { CountUp, Stat, Stats, type IconName } from "@lib/ui/index";
import { soldDigital, soldTotal, soldWith } from "@shared/sales/cashTotals";
import { useSales } from "../useSales";
import styles from "./SalesStats.module.css";

interface Card {
  label: string;
  icon: IconName;
  value: number;
}

// What was sold, and how much of it in cash, digital and on account (sales.html statsHtml).
export const SalesStats = (): JSX.Element => {
  const { sales, pastLabel } = useSales().day.value;
  const cards: Card[] = [
    { label: pastLabel ? "Vendido ese día" : "Vendido hoy", icon: "wallet", value: soldTotal(sales) },
    { label: "Efectivo", icon: "banknote", value: soldWith(sales, "cash") },
    { label: "Digital", icon: "smartphone", value: soldDigital(sales) },
    { label: "A cuenta", icon: "notebook-pen", value: soldWith(sales, "account") },
  ];
  return (
    <Stats class={styles.stats}>
      {cards.map((card) => (
        <Stat key={card.label} class={styles.stat} icon={card.icon} label={card.label}>
          <CountUp value={card.value} />
        </Stat>
      ))}
    </Stats>
  );
};
