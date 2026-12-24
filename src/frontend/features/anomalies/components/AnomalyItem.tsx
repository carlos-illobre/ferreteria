// CU-03 RF-AN-01 RF-AN-06 RF-LP-02 S5 UI-3 UI-4
import type { JSX } from "preact";
import { ForeignText, ListItem, Pill, Tile, type IconName } from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import type { ParserRequest } from "@shared/lists/types";
import { anomalyKinds } from "../anomalyKinds";
import { repeatsText } from "../repeatsText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AnomalyItem.module.css";

export interface AnomalyItemProps {
  anomaly: Anomaly;
  isOpen: boolean;
  onOpen: () => void;
}

type PillLook = [tone: "urgent" | "error" | "outline", icon: IconName | undefined, label: string];

const requestLooks: Partial<Record<ParserRequest["state"] | "none", PillLook>> = {
  waiting: ["urgent", "hourglass", "Lector pedido"],
  notRecognized: ["error", "circle-x", "No la reconoce"],
};

const requestOf = ({ detail }: Anomaly): ParserRequest["state"] | "none" =>
  detail?.type === "parser" ? (detail.request?.state ?? "none") : "none";

// A file whose parser was asked for says how it goes instead of its kind (RF-LP-02, RF-LP-04).
const pillLookOf = (anomaly: Anomaly): PillLook => {
  const look = anomalyKinds[anomaly.kind];
  return requestLooks[requestOf(anomaly)] ?? [look.pill, undefined, look.label];
};

const KindPill = ({ anomaly }: { anomaly: Anomaly }): JSX.Element => {
  const [tone, icon, label] = pillLookOf(anomaly);
  return (
    <Pill tone={tone} {...(icon ? { icon } : {})}>
      {label}
    </Pill>
  );
};

// One anomaly: its kind, what happened and when (one that repeats, how many times and the last one, RF-AN-06); a
// reviewed one is struck through. What it says comes from elsewhere (a file name, a product): ForeignText, at most
// two lines (the card shows it whole).
export const AnomalyItem = ({ anomaly, isOpen, onOpen }: AnomalyItemProps): JSX.Element => {
  const look = anomalyKinds[anomaly.kind];
  const end = (
    <>
      {anomaly.review ? (
        <Pill tone="success" icon="circle-check">
          Revisada
        </Pill>
      ) : (
        <KindPill anomaly={anomaly} />
      )}
      <span class={text.quieter}>{anomaly.repeats ? repeatsText(anomaly.repeats, true) : anomaly.when}</span>
    </>
  );
  return (
    <ListItem lead={<Tile icon={look.icon} tone={look.tile} />} end={end} isOpen={isOpen} onClick={onOpen}>
      <ForeignText class={`${text.row} ${anomaly.review ? text.strike : ""}`}>{anomaly.title}</ForeignText>
      <ForeignText class={`${text.quiet} ${styles.what}`}>{anomaly.what}</ForeignText>
    </ListItem>
  );
};
