// CU-11
import type { JSX } from "preact";
import { Count } from "@lib/ui/index";
import { useCount } from "../useCount";
import { TodayList } from "./TodayList";
import card from "./countCard.module.css";
import text from "./countText.module.css";
import styles from "./Side.module.css";

// «Contados hoy», with how many.
export const TodayCard = (): JSX.Element => (
  <div class={`${card.card} ${styles.recent}`}>
    <div class={card.head}>
      <h2 class={text.section}>Contados hoy</h2>
      <Count value={useCount().today.value.length} />
    </div>
    <div class={`${card.body} ${styles.bare}`}>
      <TodayList />
    </div>
  </div>
);
