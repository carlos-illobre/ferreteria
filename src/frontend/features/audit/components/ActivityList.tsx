// P-21 RF-AU-19: what was done, the newest first, under the day it was done; «Ver más» brings older ones. On the
// computer an entry opens beside the list; on the phone, in its page.
import type { JSX } from "preact";
import { Button, Empty, GroupHead, List, useViewport } from "@modules/ui-kit/client/ui/index";
import type { ActivityItem } from "@shared/audit/types";
import { useActivity } from "../useActivity";
import { ActivityRow } from "./ActivityRow";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ActivityList.module.css";

// Nothing with these filters, or nothing yet at all.
const Nothing = (): JSX.Element => {
  const store = useActivity();
  const isFiltered = store.setCount.value > 0 || store.filters.value.outcome !== "all";
  if (!isFiltered)
    return (
      <Empty icon="scroll-text" title="Todavía no hay actividad">
        <div class={text.quiet}>Lo que haga cada persona en la aplicación va a aparecer acá.</div>
      </Empty>
    );
  return (
    <Empty icon="search-x" title="No hay actividad con esos filtros.">
      <Button variant="soft" size="sm" icon="x" onClick={() => void store.clearFilters()}>
        Quitar los filtros
      </Button>
    </Empty>
  );
};

const More = (): JSX.Element | null => {
  const store = useActivity();
  if (!store.hasMore.value) return null;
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

// The entries of each day, in order, under its head; each day holds its head, so the next one pushes it away.
const byDay = (items: readonly ActivityItem[]): ActivityItem[][] =>
  items.reduce<ActivityItem[][]>((days, item) => {
    const last = days.at(-1);
    if (last?.[0]?.day === item.day) last.push(item);
    else days.push([item]);
    return days;
  }, []);

const Rows = (): JSX.Element => {
  const store = useActivity();
  const isPhone = useViewport().isPhone.value;
  const openId = isPhone ? null : store.opened.value?.id;
  return (
    <>
      {byDay(store.items.value).map((day) => (
        <div key={day[0]?.id} class={styles.group}>
          <GroupHead as="div" isFlush class={styles.day}>
            {day[0]?.day}
          </GroupHead>
          {day.map((item) => (
            <ActivityRow
              key={item.id}
              item={item}
              isOpen={item.id === openId}
              onOpen={() => ((isPhone ? store.pageId : store.openId).value = item.id)}
            />
          ))}
        </div>
      ))}
      <More />
    </>
  );
};

// aria-busy while a page is on its way: the old one fades a little, without a jump.
export const ActivityList = (): JSX.Element => {
  const store = useActivity();
  const isLoading = store.isLoading.value;
  return (
    <div class={styles.holder} aria-busy={isLoading}>
      <List class={`${styles.list} ${isLoading ? styles.isLoading : ""}`}>
        {store.items.value.length ? <Rows /> : <Nothing />}
      </List>
    </div>
  );
};
