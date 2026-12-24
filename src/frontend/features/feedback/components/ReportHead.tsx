// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Tile } from "@modules/ui-kit/client/ui/index";
import type { Report } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";
import { ShotGrid } from "./ShotGrid";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ReportHead.module.css";

// The kind, when and from where; then the whole message and the captures.
export const ReportHead = ({ report }: { report: Report }): JSX.Element => {
  const look = reportLooks[report.kind];
  return (
    <>
      <div class={styles.head}>
        <Tile icon={look.icon} tone={look.tile} size="lg" iconSize="l" />
        <div>
          <h2 class={`${text.section} ${styles.title}`}>{look.title}</h2>
          <div class={text.quiet}>{`${report.when} · ${report.from}`}</div>
        </div>
      </div>
      <p class={styles.message}>{report.message}</p>
      <ShotGrid report={report} />
    </>
  );
};
