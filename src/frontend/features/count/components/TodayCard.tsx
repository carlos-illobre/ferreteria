// CU-11
import type { JSX } from "preact";
import { Card, CardBody, Count } from "@modules/ui-kit/client/ui/index";
import { useCount } from "../useCount";
import { TodayList } from "./TodayList";
import card from "./countCard.module.css";
import look from "./countLook.module.css";
import styles from "./Side.module.css";

// «Contados hoy», with how many.
export const TodayCard = (): JSX.Element => {
  const head = (
    <>
      <h2 class={look.section}>Contados hoy</h2>
      <Count value={useCount().today.value.length} />
    </>
  );
  return (
    <Card head={head} isHeadTight isFill isPop delay={220} class={styles.recent}>
      <CardBody isScroll class={`${card.body} ${styles.bare}`}>
        <TodayList />
      </CardBody>
    </Card>
  );
};
