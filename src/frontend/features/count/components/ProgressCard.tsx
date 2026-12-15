// CU-11 RF-IN-10
import type { JSX } from "preact";
import { Card, CardBody, CountUp, Help, Meter, MiniStat } from "@lib/ui/index";
import text from "@lib/theme/text.module.css";
import { useCount } from "../useCount";
import card from "./countCard.module.css";
import look from "./countLook.module.css";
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
  const head = (
    <>
      <h2 class={look.section}>Avance del inventario</h2>
      <ProgressHelp days={days} />
    </>
  );
  return (
    <Card head={head} isHeadTight isFill isPop delay={160}>
      <CardBody gap="s4" isScroll class={card.body}>
        <div class={styles.big}>
          <span class={`${styles.total} ${text.num}`} data-keep>
            <CountUp value={percent} isPlain suffix="%" />
          </span>
          <span class={text.quiet}>{`de lo vendido en ${days} días ya está contado`}</span>
        </div>
        <Meter value={percent} size="lg" label="Avance del inventario" />
        <div class={styles.mini}>
          <MiniStat label="Productos contados" class={styles.box}>
            <span class={`${styles.figure} ${text.num}`}>
              <CountUp value={counted} isPlain />
            </span>
          </MiniStat>
          <MiniStat label="Valor contado" class={styles.box}>
            <span class={`${styles.figure} ${text.num}`}>
              <CountUp value={value} />
            </span>
          </MiniStat>
        </div>
      </CardBody>
    </Card>
  );
};
