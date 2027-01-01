// CU-17 RF-EM-03 RF-EM-05
import type { JSX } from "preact";
import { Card, CardBody, Icon, Page } from "@modules/ui-kit/client/ui/index";
import type { Report } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";
import { useFeedback } from "../useFeedback";
import { Comments } from "./Comments";
import { ReportHead } from "./ReportHead";
import { stateFoot } from "./stateFoot";
import styles from "./ReportPage.module.css";

const Body = ({ report }: { report: Report }): JSX.Element => (
  <>
    <Card>
      <CardBody>
        <ReportHead report={report} />
      </CardBody>
    </Card>
    <div class={styles.meta}>
      <Icon name="user" size="s" />
      {report.who}
    </div>
    <Card>
      <CardBody>
        <Comments report={report} />
      </CardBody>
    </Card>
  </>
);

// A report on the phone: the side card of the computer in a page pushed from the side; changing its
// state closes it.
export const ReportPage = (): JSX.Element | null => {
  const store = useFeedback();
  const report = store.items.value.find(({ id }) => id === store.pageId.value);
  if (!report) return null;
  const close = (): void => {
    store.pageId.value = null;
  };
  return (
    <Page
      title={reportLooks[report.kind].label}
      back="Sugerencias"
      foot={stateFoot(report, close)}
      isFootStacked
      isStaggered
      onClose={close}
    >
      <Body report={report} />
    </Page>
  );
};
