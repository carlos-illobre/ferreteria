import type { JSX, RefObject } from "preact";
import type { BoardColumn } from "./boardTypes";
import { useBump } from "./useBump";
import styles from "./BoardTabs.module.css";

export interface BoardTabsProps {
  columns: BoardColumn[];
  counts: number[];
  active: number;
  label: string;
  stripRef: RefObject<HTMLDivElement | null>;
  onPick: (index: number) => void;
}

const TabCount = ({ value }: { value: number }): JSX.Element => (
  <b ref={useBump<HTMLElement>(value)} class={styles.n} data-count>
    {value}
  </b>
);

// The phone's pill: one button per column with its count; the ink under the current one slides.
export const BoardTabs = (props: BoardTabsProps): JSX.Element => (
  <div class={styles.tabs}>
    <div ref={props.stripRef} class={styles.strip} role="tablist" aria-label={props.label}>
      <span class={styles.ink} data-ink />
      {props.columns.map((column, index) => (
        <button
          key={column.id}
          type="button"
          role="tab"
          data-tab={column.id}
          class={index === props.active ? styles.isSelected : ""}
          aria-selected={index === props.active}
          onClick={() => props.onPick(index)}
        >
          {column.shortTitle ?? column.title} <TabCount value={props.counts[index] ?? 0} />
        </button>
      ))}
    </div>
  </div>
);
