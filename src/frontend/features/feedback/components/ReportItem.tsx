// CU-17 RF-EM-03
import type { JSX } from "preact";
import { ListItem, Tile } from "@lib/ui/index";
import type { Report } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";
import { StatePill } from "./StatePill";
import text from "./feedbackText.module.css";
import styles from "./FeedbackList.module.css";

export interface ReportItemProps {
  report: Report;
  isOpen: boolean;
  onOpen: () => void;
}

// What the message says up to its first pause (feedback.html itemHtml).
const headline = (message: string): string => message.split(/[.:,]/)[0] ?? message;

const detailOf = ({ from, who, shots }: Report): string =>
  [from, who, shots.length && `${shots.length} ${shots.length > 1 ? "capturas" : "captura"}`]
    .filter(Boolean)
    .join(" · ");

// One report: its kind, the start of its message, where from and who, and its state.
export const ReportItem = ({ report, isOpen, onOpen }: ReportItemProps): JSX.Element => {
  const look = reportLooks[report.kind];
  return (
    <ListItem
      lead={<Tile icon={look.icon} tone={look.tile} />}
      end={
        <>
          <StatePill report={report} />
          <span class={text.quieter}>{report.when}</span>
        </>
      }
      isOpen={isOpen}
      class={`${styles.item} ${report.state === "open" ? "" : styles.isClosed}`}
      onClick={onOpen}
    >
      <span class={`${text.row} ${styles.title}`}>{headline(report.message)}</span>
      <span class={`${text.quiet} ${styles.detail}`}>{detailOf(report)}</span>
    </ListItem>
  );
};
