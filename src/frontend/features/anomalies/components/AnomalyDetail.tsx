// CU-03 RF-AN-02 RF-AN-03 RF-LP-02 RF-LP-04 RF-US-22 RF-GE-10
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Facts, GoRow, Money } from "@lib/ui/index";
import { canDo } from "@domain/Access/canDo";
import type { AnomalyDetail as Detail } from "@shared/anomalies/types";
import { Examples } from "./Examples";
import { ParserRequestNotice } from "./ParserRequestNotice";
import text from "@lib/theme/text.module.css";
import styles from "./AnomalyDetail.module.css";

type Of<T extends Detail["type"]> = Extract<Detail, { type: T }>;

// The two values side by side: what was expected and what came (the second one, highlighted). An amount is drawn
// like every amount of the app: below zero, with the minus sign and in red (CU-16).
const Compare = ({ detail }: { detail: Of<"compare"> }): JSX.Element => (
  <>
    <div class={styles.cmp}>
      {[detail.expected, detail.found].map(([label, value]) => (
        <div key={label}>
          <span class={text.quiet}>{label}</span>
          <b class={text.num}>{typeof value === "number" ? <Money value={value} /> : value}</b>
        </div>
      ))}
    </div>
    {detail.note && <p class={`${text.quiet} ${styles.note}`}>{detail.note}</p>}
  </>
);

// A file no parser reads: what it has and how the new parser goes (RF-LP-02, RF-LP-04).
const Parser = ({ detail }: { detail: Of<"parser"> }): JSX.Element => (
  <>
    <ParserRequestNotice note={detail.note} {...(detail.request ? { request: detail.request } : {})} />
    <Facts rows={detail.facts} />
  </>
);

// The product the provisional one looks like; choosing another goes to Productos («Ver productos»).
const Match = ({ detail }: { detail: Of<"match"> }): JSX.Element => {
  const navigate = useNavigate();
  return (
    <>
      <p class={`${text.quiet} ${styles.note}`}>{detail.note}</p>
      {canDo("products.view") ? (
        <GoRow icon="package" detail={detail.detail} onClick={() => navigate("/catalog")}>
          <span class={text.row}>{detail.name}</span>
        </GoRow>
      ) : (
        <span class={text.row}>{detail.name}</span>
      )}
    </>
  );
};

const views = { compare: Compare, parser: Parser, match: Match, examples: Examples } as const;

// What the anomaly shows to decide, by its kind of detail.
export const AnomalyDetail = ({ detail }: { detail: Detail | null }): JSX.Element | null => {
  if (!detail) return null;
  const View = views[detail.type] as (props: { detail: Detail }) => JSX.Element;
  return <View detail={detail} />;
};
