// CU-15 RF-RE-03
import type { JSX } from "preact";
import { CountUp, Stat, Stats } from "@modules/ui-kit/client/ui/index";
import { isTax } from "@shared/expenses/isTax";
import { sumAmounts } from "@shared/expenses/sumAmounts";
import { useExpenses } from "../useExpenses";
import styles from "./CostStats.module.css";

// The month so far, the taxes paid and what the recurring ones to confirm add up to.
export const CostStats = (): JSX.Element => {
  const { costs, recurring } = useExpenses();
  return (
    <Stats class={styles.three}>
      <Stat icon="wallet" label="Este mes">
        <CountUp value={sumAmounts(costs.value)} />
      </Stat>
      <Stat icon="landmark" label="Impuestos pagados">
        <CountUp value={sumAmounts(costs.value.filter(isTax))} />
      </Stat>
      <Stat icon="calendar-clock" label="Para confirmar">
        <CountUp value={sumAmounts(recurring.value)} />
      </Stat>
    </Stats>
  );
};
