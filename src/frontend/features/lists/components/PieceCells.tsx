// CU-04 RF-LP-21: on the phone, the row a question is about: its cells one under the other, each with its title.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { ForeignText } from "@modules/ui-kit/client/ui/index";
import { columnName } from "../sheetTexts";
import { usePath } from "../usePath";
import type { PathPieceProps } from "./PathPiece";
import styles from "./Path.module.css";

interface Line {
  title: string;
  cell: string;
  place: number;
}

// The empty ones say nothing.
const linesOf = ({ piece }: PathPieceProps): Line[] => {
  const cells = piece.rows.find(({ row }) => row === piece.onRow)?.cells ?? [];
  return piece.columns.flatMap((column, place) => {
    const cell = cells[place] ?? "";
    return cell ? [{ title: column.title || columnName(column), cell, place }] : [];
  });
};

export const PieceCells = (props: PathPieceProps): JSX.Element => {
  const { pointed } = usePath();
  const { piece, canPoint } = props;
  return (
    <ul class={styles.cells}>
      {linesOf(props).map(({ title, cell, place }) => {
        const looks = [
          piece.marked.includes(place) && styles.isMarked,
          pointed.value === place && styles.isPointed,
        ];
        const line = (
          <>
            <span class={text.quiet}>
              <ForeignText>{title}</ForeignText>
            </span>
            <span class={text.row}>
              <ForeignText>{cell}</ForeignText>
            </span>
          </>
        );
        return (
          <li key={place} class={looks.filter(Boolean).join(" ")}>
            {canPoint && piece.pointable.includes(place) ? (
              <button
                type="button"
                aria-pressed={pointed.value === place}
                onClick={() => (pointed.value = place)}
              >
                {line}
              </button>
            ) : (
              <span>{line}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
};
