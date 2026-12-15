// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Icon, Page } from "@lib/ui/index";
import { reportLooks } from "../reportLooks";
import { useFeedback } from "../useFeedback";
import { ReportHead } from "./ReportHead";
import { StateButtons } from "./StateButtons";
import styles from "./ReportPage.module.css";

// A report on the phone: the side card of the computer in a page pushed from the side
// (feedback.html Mock.page); changing its state closes it.
export const ReportPage = (): JSX.Element | null => {
  const store = useFeedback();
  const report = store.items.value.find(({ id }) => id === store.pageId.value);
  if (!report) return null;
  const close = (): void => {
    store.pageId.value = null;
  };
  const foot = (
    <div class={styles.foot}>
      <StateButtons report={report} onDone={close} />
    </div>
  );
  return (
    <Page title={reportLooks[report.kind].label} back="Sugerencias" foot={foot} onClose={close}>
      <div class={`${styles.stack} ${styles.enter}`}>
        <div class={styles.card}>
          <ReportHead report={report} />
        </div>
        <div class={styles.meta}>
          <Icon name="user" size="s" />
          {report.who}
        </div>
      </div>
    </Page>
  );
};
