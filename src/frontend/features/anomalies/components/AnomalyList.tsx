// CU-03 RF-AN-01
import type { JSX } from "preact";
import { Empty, List, useViewport } from "@modules/ui-kit/client/ui/index";
import { useAnomalies } from "../useAnomalies";
import { AnomalyItem } from "./AnomalyItem";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AnomalyList.module.css";

// The list, newest first; on the computer a row opens in the side card, on the phone in its page.
export const AnomalyList = (): JSX.Element => {
  const store = useAnomalies();
  const isPhone = useViewport().isPhone.value;
  const shown = store.shown.value;
  const openId = isPhone ? null : store.opened.value?.id;
  return (
    <List class={styles.list}>
      {shown.length ? (
        shown.map((anomaly) => (
          <AnomalyItem
            key={anomaly.id}
            anomaly={anomaly}
            isOpen={anomaly.id === openId}
            onOpen={() => ((isPhone ? store.pageId : store.openId).value = anomaly.id)}
          />
        ))
      ) : (
        <Empty icon="badge-check" title="Todo en orden">
          <div class={text.quiet}>No hay nada para revisar.</div>
        </Empty>
      )}
    </List>
  );
};
