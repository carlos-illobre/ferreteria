// CU-02: a section of Parámetros as a row that opens: its icon, its name, what it is worth now and, folded too, whether something in it
// waits to be saved or is not valid.
import type { ComponentChildren, JSX } from "preact";
import { Disclosure, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { countText } from "@modules/es-ar/shared/countText";
import { sectionIcons } from "../paramLooks";
import type { SummaryPiece } from "../paramSummary";
import { SummaryPieces } from "./SummaryPieces";
import styles from "./ParamFold.module.css";

export interface ParamFoldProps {
  id: string;
  name: string;
  desc: ComponentChildren;
  pieces: SummaryPiece[];
  changed: number;
  invalid: number;
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
  children: ComponentChildren;
}

const Marks = ({ changed, invalid }: Pick<ParamFoldProps, "changed" | "invalid">): JSX.Element => (
  <>
    {changed > 0 && (
      <Pill tone="action" size="sm" icon="pencil">
        {countText(changed, "sin guardar", { many: "sin guardar" })}
      </Pill>
    )}
    {invalid > 0 && (
      <Pill tone="error" size="sm" icon="circle-alert">
        {countText(invalid, "para revisar", { many: "para revisar" })}
      </Pill>
    )}
  </>
);

const toneOf = ({ changed, invalid }: ParamFoldProps): "brand" | "action" | "danger" => {
  if (invalid) return "danger";
  return changed ? "action" : "brand";
};

export const ParamFold = (props: ParamFoldProps): JSX.Element => (
  <Disclosure
    class={styles.fold}
    data-row
    isOpen={props.isOpen}
    onToggle={props.onToggle}
    summary={
      <>
        <Tile icon={sectionIcons[props.id] ?? "sliders-horizontal"} tone={toneOf(props)} />
        <span class={styles.text}>
          <span class={styles.head}>
            <span class={styles.name}>{props.name}</span>
            <Marks {...props} />
          </span>
          {props.isOpen ? (
            <span class={styles.desc}>{props.desc}</span>
          ) : (
            <SummaryPieces pieces={props.pieces} />
          )}
        </span>
      </>
    }
  >
    <div class={styles.body}>{props.children}</div>
  </Disclosure>
);
