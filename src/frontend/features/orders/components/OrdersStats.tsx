// CU-12 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { CountUp, Stat, Stats } from "@lib/ui/index";
import { useOrders } from "../useOrders";
import styles from "./OrdersDesktop.module.css";

// What needs attention, at a glance; the numbers count up (docs/ux/maqueta orders.html data-count).
export const OrdersStats = (): JSX.Element => {
  const { late, onTheWay, drafts, toReceive } = useOrders().summary.value;
  return (
    <Stats class={styles.stats}>
      <Stat class={styles.stat} label="Atrasados" icon="clock-alert" tone="error">
        <CountUp value={late} isPlain />
      </Stat>
      <Stat class={styles.stat} label="En camino" icon="truck">
        <CountUp value={onTheWay} isPlain />
      </Stat>
      <Stat class={styles.stat} label="Borradores" icon="pen-line">
        <CountUp value={drafts} isPlain />
      </Stat>
      <Stat class={styles.stat} label="Por recibir" icon="wallet">
        <CountUp value={toReceive} />
      </Stat>
    </Stats>
  );
};
