// CU-11 RF-IN-10
import type { JSX } from "preact";
import { CountUp, Help, Meter } from "@lib/ui/index";
import { useCount } from "../useCount";
import card from "./countCard.module.css";
import text from "./countText.module.css";
import styles from "./Side.module.css";

const ProgressHelp = ({ days }: { days: number }): JSX.Element => (
  <Help title="El avance" width={340}>
    <p>Cuánto de lo que más se vende ya tiene stock confiable.</p>
    <p>
      Se mide sobre lo vendido en los <b>{`últimos ${days} días`}</b>: contar primero lo que más se vende
      rinde más.
    </p>
  </Help>
);

// RF-IN-10: how much of what sold is counted, how many products and what their stock is worth; the
// numbers count up as they appear (fb.js data-count).
export const ProgressCard = (): JSX.Element => {
  const { days, percent, counted, value } = useCount().data.progress;
  return (
    <div class={`${card.card} ${styles.prog}`}>
      <div class={card.head}>
        <h2 class={text.section}>Avance del inventario</h2>
        <ProgressHelp days={days} />
      </div>
      <div class={`${card.body} ${styles.body}`}>
        <div class={styles.big}>
          <span class={`${styles.total} ${text.num}`} data-keep>
            <CountUp value={percent} isPlain suffix="%" />
          </span>
          <span class={text.quiet}>{`de lo vendido en ${days} días ya está contado`}</span>
        </div>
        <Meter value={percent} size="lg" label="Avance del inventario" />
        <div class={styles.mini}>
          <div class={card.box}>
            <span class={text.quieter}>Productos contados</span>
            <span class={`${styles.figure} ${text.num}`}>
              <CountUp value={counted} isPlain />
            </span>
          </div>
          <div class={card.box}>
            <span class={text.quieter}>Valor contado</span>
            <span class={`${styles.figure} ${text.num}`}>
              <CountUp value={value} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
