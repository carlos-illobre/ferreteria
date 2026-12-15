// CU-03 RF-AN-01 RF-AN-02
import type { JSX } from "preact";
import { Button, Icon } from "@lib/ui/index";
import { useAnomalies } from "../useAnomalies";
import { AnomalyList } from "./AnomalyList";
import { AnomalyPage } from "./AnomalyPage";
import { KindChips } from "./KindChips";
import { SinceSelect } from "./SinceSelect";
import styles from "./AnomaliesPhone.module.css";

// The phone: the same filters in one column; the reviewed ones are asked for; an anomaly opens in its page.
export const AnomaliesPhone = (): JSX.Element => {
  const store = useAnomalies();
  const isDoneShown = store.isDoneShown.value;
  return (
    <div class={styles.stack}>
      <KindChips />
      <div class={styles.row}>
        <SinceSelect />
        <Button variant="soft" size="sm" onClick={store.toggleDone}>
          <Icon name="history" size="s" />
          {isDoneShown ? "Ocultar revisadas" : "Ver revisadas"}
        </Button>
      </div>
      <AnomalyList />
      <AnomalyPage />
    </div>
  );
};
