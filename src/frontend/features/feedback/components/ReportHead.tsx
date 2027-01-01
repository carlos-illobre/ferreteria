// CU-17 RF-EM-03 RF-EM-06
import type { JSX } from "preact";
import { Button, Tile } from "@modules/ui-kit/client/ui/index";
import type { Report } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";
import { useFeedback } from "../useFeedback";
import { EditedLine } from "./EditedLine";
import { ShotGrid } from "./ShotGrid";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ReportHead.module.css";

// The kind, when and from where; then the whole message, its edit if it has one, and the captures.
export const ReportHead = ({ report }: { report: Report }): JSX.Element => {
  const look = reportLooks[report.kind];
  const store = useFeedback();
  return (
    <>
      <div class={styles.head}>
        <Tile icon={look.icon} tone={look.tile} size="lg" iconSize="l" />
        <div class={text.grow}>
          <h2 class={`${text.section} ${styles.title}`}>{look.title}</h2>
          <div class={text.quiet}>{`${report.when} · ${report.from}`}</div>
        </div>
        <Button variant="plain" size="sm" icon="pencil" onClick={() => (store.editing.value = report.id)}>
          Editar
        </Button>
      </div>
      <div>
        <p class={styles.message}>{report.message}</p>
        {report.edit && <EditedLine key={report.id} edit={report.edit} />}
      </div>
      <ShotGrid report={report} />
    </>
  );
};
