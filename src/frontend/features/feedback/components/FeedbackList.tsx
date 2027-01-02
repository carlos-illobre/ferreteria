// CU-17 RF-EM-03
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { Empty, List, useViewport } from "@modules/ui-kit/client/ui/index";
import { useFeedback } from "../useFeedback";
import { ReportItem } from "./ReportItem";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./FeedbackList.module.css";

// RF-EM-07: for who reviews them, and for who sees only their own.
const noneText = (): string =>
  canDo("feedback.manage")
    ? "Cuando alguien avise un error o pida una mejora, aparece acá."
    : "Cuando avises un error o pidas una mejora, aparece acá.";

const Nothing = ({ hasAny }: { hasAny: boolean }): JSX.Element => (
  <Empty icon="inbox" title={hasAny ? "Nada por acá" : "Todavía no hay reportes"}>
    <div class={text.quiet}>{hasAny ? "Probá con otro filtro." : noneText()}</div>
  </Empty>
);

// The reports of the chosen state and kind; on the computer one opens beside, on the phone in its page.
export const FeedbackList = (): JSX.Element => {
  const store = useFeedback();
  const isPhone = useViewport().isPhone.value;
  const shown = store.shown.value;
  const openId = isPhone ? null : store.opened.value?.id;
  return (
    <List class={styles.list}>
      {shown.length ? (
        shown.map((report) => (
          <ReportItem
            key={report.id}
            report={report}
            isOpen={report.id === openId}
            onOpen={() => ((isPhone ? store.pageId : store.openId).value = report.id)}
          />
        ))
      ) : (
        <Nothing hasAny={store.items.value.length > 0} />
      )}
    </List>
  );
};
