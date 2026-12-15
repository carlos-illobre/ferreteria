// CU-11 RF-IN-04 RF-IN-10
import type { JSX } from "preact";
import { FoundCard } from "./FoundCard";
import { PadCard } from "./PadCard";
import { ProgressCard } from "./ProgressCard";
import { SearchRow } from "./SearchRow";
import { TodayCard } from "./TodayCard";
import styles from "./CountDesktop.module.css";

// The product found on the left, the keypad in the middle, and how the inventory goes on the right
// (docs/ux/maqueta/desktop/count).
export const CountDesktop = (): JSX.Element => (
  <div class={styles.ct}>
    <div class={styles.left}>
      <SearchRow />
      <FoundCard />
    </div>
    <PadCard />
    <div class={styles.right}>
      <ProgressCard />
      <TodayCard />
    </div>
  </div>
);
