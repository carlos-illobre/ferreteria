// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Button, GroupHead, Help, Icon, Tile, useViewport } from "@lib/ui/index";
import type { RecurringRow } from "../api";
import { useExpenses } from "../useExpenses";
import text from "./expensesText.module.css";
import styles from "./ToConfirm.module.css";

const Line = ({ line }: { line: RecurringRow }): JSX.Element => {
  const { confirm } = useExpenses();
  return (
    <div class={styles.line}>
      <Tile icon={line.icon} tone="muted" />
      <span class={styles.grow}>
        <span class={styles.name}>{line.name}</span>
        <span
          class={`${text.quieter} ${text.num}`}
        >{`${formatMoney(line.amount)} · como el mes pasado`}</span>
      </span>
      <Button variant="soft" size="sm" class={styles.ok} onClick={() => confirm(line.id)}>
        <Icon name="check" size="s" />
        Confirmar
      </Button>
    </div>
  );
};

const Head = (): JSX.Element => (
  <div class={styles.head}>
    <GroupHead class={styles.flush}>Para confirmar este mes</GroupHead>
    {!useViewport().isPhone.value && (
      <Help title="Los que se repiten">
        <p>
          Los costos que se repiten todos los meses (como el alquiler) <b>se crean solos</b>.
        </p>
        <p>Vos solo confirmás el monto con un toque.</p>
      </Help>
    )}
  </div>
);

// RF-RE-03: the recurring costs are created on their own each month and confirmed with one tap.
export const ToConfirm = (): JSX.Element => {
  const recurring = useExpenses().recurring.value;
  if (!recurring.length)
    return (
      <div class={`${styles.done} ${text.quiet}`}>
        <Icon name="circle-check" size="s" />
        Los que se repiten ya están confirmados
      </div>
    );
  return (
    <div class={styles.stack}>
      <Head />
      <div class={styles.lines}>
        {recurring.map((line) => (
          <Line key={line.id} line={line} />
        ))}
      </div>
    </div>
  );
};
