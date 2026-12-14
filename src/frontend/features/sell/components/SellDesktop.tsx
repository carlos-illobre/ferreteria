import type { JSX } from "preact";
import { useSell } from "../useSell";
import { DoneCard } from "./DoneCard";
import { EmptySale } from "./EmptySale";
import { FinderRow } from "./FinderRow";
import { LinesTable } from "./LinesTable";
import { LinesTools } from "./LinesTools";
import { PayCard } from "./PayCard";
import styles from "./SellDesktop.module.css";

// Lines on the left; on the right, the total and how it is charged, always in sight.
export const SellDesktop = (): JSX.Element => {
  const sell = useSell();
  return (
    <div class={styles.sell}>
      <div class={styles.left}>
        <FinderRow />
        <LinesTools />
        {sell.lines.value.length ? <LinesTable /> : <EmptySale />}
      </div>
      {sell.isCharged.value ? <DoneCard /> : <PayCard />}
    </div>
  );
};
