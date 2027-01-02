// CU-10 RF-VE-12
import type { ComponentChildren, JSX } from "preact";
import { CountUp, Stat, Stats, type IconName } from "@modules/ui-kit/client/ui/index";
import { soldDigital, soldTotal, soldWith } from "@shared/sales/cashTotals";
import { soldLabel } from "../soldLabel";
import { useSales } from "../useSales";
import styles from "./SalesStats.module.css";

interface Card {
  label: ComponentChildren;
  icon: IconName;
  value: number;
}

// What was sold (that day, or by the person chosen), and how much of it in cash, digital and on account.
export const SalesStats = (): JSX.Element => {
  const store = useSales();
  const sales = store.sold.value;
  const cards: Card[] = [
    {
      label: store.seller.value ? <span class={styles.label}>{soldLabel(store)}</span> : soldLabel(store),
      icon: "wallet",
      value: soldTotal(sales),
    },
    { label: "Efectivo", icon: "banknote", value: soldWith(sales, "cash") },
    { label: "Digital", icon: "smartphone", value: soldDigital(sales) },
    { label: "A cuenta", icon: "notebook-pen", value: soldWith(sales, "account") },
  ];
  return (
    <Stats class={styles.stats}>
      {cards.map((card) => (
        <Stat key={card.icon} class={styles.stat} icon={card.icon} label={card.label}>
          <CountUp value={card.value} />
        </Stat>
      ))}
    </Stats>
  );
};
