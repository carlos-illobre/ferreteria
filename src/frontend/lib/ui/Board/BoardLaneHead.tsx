import type { JSX } from "preact";
import { Help } from "../Help/Help";
import { Icon } from "../Icon/Icon";
import type { BoardColumn } from "./boardTypes";
import { useBump } from "./useBump";
import styles from "./Board.module.css";

export interface BoardLaneHeadProps {
  column: BoardColumn;
  count: number;
  isFolded: boolean;
  onFold: () => void;
  foldTips?: [string, string] | undefined;
}

const Title = ({ column, count }: { column: BoardColumn; count: number }): JSX.Element => (
  <>
    <span class={styles.ic}>
      <Icon name={column.icon} size="s" />
    </span>
    <span class={styles.tt}>
      <span class={styles.name}>{column.title}</span>
      {column.subtitle !== undefined && column.subtitle !== "" && (
        <span class={styles.sum}>{column.subtitle}</span>
      )}
    </span>
    <span ref={useBump<HTMLSpanElement>(count)} class={styles.n} data-count>
      {count}
    </span>
  </>
);

// The head of a desktop column: icon, title, subtitle and count; a foldable one folds when clicked.
export const BoardLaneHead = (props: BoardLaneHeadProps): JSX.Element => {
  const { column, isFolded } = props;
  const [show, shrink] = props.foldTips ?? ["Mostrar", "Achicar"];
  const title = <Title column={column} count={props.count} />;
  return (
    <header class={styles.head}>
      {column.isFoldable ? (
        <button
          type="button"
          class={styles.fold}
          aria-expanded={!isFolded}
          data-tip={isFolded ? show : shrink}
          onClick={props.onFold}
        >
          {title}
        </button>
      ) : (
        <div class={styles.fold}>{title}</div>
      )}
      {column.help !== undefined && <Help title={column.title}>{column.help}</Help>}
    </header>
  );
};
