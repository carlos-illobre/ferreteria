// CU-03 RF-AN-01 S5 SRV-10
import type { JSX } from "preact";
import { Button, Empty, List, useViewport } from "@modules/ui-kit/client/ui/index";
import { useAnomalies } from "../useAnomalies";
import { AnomalyItem } from "./AnomalyItem";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AnomalyList.module.css";

// S5 SRV-10: the server brings the list a page at a time; «Ver más antiguas» brings the next.
const More = (): JSX.Element | null => {
  const store = useAnomalies();
  if (!store.next.value) return null;
  return (
    <div class={styles.more}>
      <Button
        variant="soft"
        icon="history"
        data-more-rows
        isBusy={store.isLoading.value}
        onClick={() => void store.loadMore()}
      >
        Ver más antiguas
      </Button>
    </div>
  );
};

const Rows = (): JSX.Element => {
  const store = useAnomalies();
  const isPhone = useViewport().isPhone.value;
  const openId = isPhone ? null : store.opened.value?.id;
  return (
    <>
      {store.shown.value.map((anomaly) => (
        <AnomalyItem
          key={anomaly.id}
          anomaly={anomaly}
          isOpen={anomaly.id === openId}
          onOpen={() => ((isPhone ? store.pageId : store.openId).value = anomaly.id)}
        />
      ))}
      <More />
    </>
  );
};

// The list, open ones first and newest first; on the computer a row opens in the side card, on the phone in its page.
// aria-busy while a page or a filter is on its way: the old one fades a little, without a jump.
export const AnomalyList = (): JSX.Element => {
  const store = useAnomalies();
  const isLoading = store.isLoading.value;
  return (
    <div class={styles.holder} aria-busy={isLoading}>
      <List class={`${styles.list} ${isLoading ? styles.isLoading : ""}`}>
        {store.shown.value.length ? (
          <Rows />
        ) : (
          <Empty icon="badge-check" title="Todo en orden">
            <div class={text.quiet}>No hay nada para revisar.</div>
          </Empty>
        )}
      </List>
    </div>
  );
};
