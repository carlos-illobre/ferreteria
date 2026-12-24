// CU-03 RF-AN-01 RF-AN-02
import type { JSX } from "preact";
import { Button, Stack } from "@modules/ui-kit/client/ui/index";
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
    <Stack>
      <KindChips />
      <div class={styles.row}>
        <SinceSelect />
        <Button variant="soft" size="sm" icon="history" onClick={() => void store.toggleDone()}>
          {isDoneShown ? "Ocultar revisadas" : "Ver revisadas"}
        </Button>
      </div>
      <AnomalyList />
      <AnomalyPage />
    </Stack>
  );
};
