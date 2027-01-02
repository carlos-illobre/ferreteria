// CU-17 RF-EM-03 RF-EM-08
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Icon, ListItem, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import type { Report } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";
import { StatePill } from "./StatePill";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./FeedbackList.module.css";

export interface ReportItemProps {
  report: Report;
  isOpen: boolean;
  onOpen: () => void;
}

// What the message says up to its first pause.
const headline = (message: string): string => message.split(/[.:,]/)[0] ?? message;

const detailOf = ({ from, who, shots }: Report): string =>
  [from, who, shots.length && countText(shots.length, "captura")].filter(Boolean).join(" · ");

// RF-EM-08: how many comments it has, and whether somebody else wrote or edited since the person last opened it.
const Talk = ({ report }: { report: Report }): JSX.Element | null => {
  const { length } = report.comments;
  if (!length) return null;
  return (
    <span class={styles.talk} role="img" aria-label={countText(length, "comentario")}>
      <Icon name="message-square-text" size="s" />
      {length}
    </span>
  );
};

// One report: its kind, the start of its message, where from and who, and its state.
export const ReportItem = ({ report, isOpen, onOpen }: ReportItemProps): JSX.Element => {
  const look = reportLooks[report.kind];
  return (
    <ListItem
      lead={<Tile icon={look.icon} tone={look.tile} />}
      end={
        <>
          <span class={styles.ends}>
            {report.hasNews && <Pill tone="brand">Nuevo</Pill>}
            <StatePill report={report} />
          </span>
          <span class={`${text.quieter} ${styles.ends}`}>
            <Talk report={report} />
            {report.when}
          </span>
        </>
      }
      isOpen={isOpen}
      class={report.state === "open" ? undefined : styles.isClosed}
      onClick={onOpen}
    >
      <span class={`${text.row} ${styles.title}`}>{headline(report.message)}</span>
      <span class={`${text.quiet} ${styles.detail}`}>{detailOf(report)}</span>
    </ListItem>
  );
};
