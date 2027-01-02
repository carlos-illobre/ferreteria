// CU-04 RF-LP-21: the piece as a sheet: its box goes sideways when the columns do not fit (lineamientos «Scroll»).
import type { JSX } from "preact";
import { ForeignText } from "@modules/ui-kit/client/ui/index";
import type { SheetPiece } from "@shared/lists/sheetPathTypes";
import { columnName } from "../sheetTexts";
import { usePath } from "../usePath";
import type { PathPieceProps } from "./PathPiece";
import styles from "./Path.module.css";

const classOf = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(" ");

const looksOf = ({ columns, marked }: SheetPiece, place: number): (string | false | undefined)[] => [
  columns[place]?.isNumber && styles.isRight,
  marked.includes(place) && styles.isMarked,
];

const Head = ({ piece }: { piece: SheetPiece }): JSX.Element => (
  <thead>
    <tr>
      <th class={styles.n}>{piece.head}</th>
      {piece.columns.map((column, place) => (
        <th key={column.at} class={classOf(...looksOf(piece, place))}>
          <ForeignText>{column.title}</ForeignText>
        </th>
      ))}
    </tr>
  </thead>
);

interface CellProps {
  piece: SheetPiece;
  place: number;
  cell: string;
  canTouch: boolean;
}

const Touch = ({ piece, place, cell }: CellProps): JSX.Element => {
  const { pointed } = usePath();
  return (
    <button
      type="button"
      class={styles.touch}
      aria-pressed={pointed.value === place}
      aria-label={`${cell}, ${columnName(piece.columns[place])}`}
      onClick={() => (pointed.value = place)}
    >
      <ForeignText>{cell}</ForeignText>
    </button>
  );
};

const Cell = (props: CellProps): JSX.Element => {
  const { piece, place, cell } = props;
  // An empty cell is no answer.
  const canTouch = props.canTouch && cell !== "";
  const isPointed = canTouch && usePath().pointed.value === place;
  return (
    <td class={classOf(...looksOf(piece, place), isPointed && styles.isPointed)}>
      {canTouch ? <Touch {...props} /> : <ForeignText>{cell}</ForeignText>}
    </td>
  );
};

export const PieceTable = ({ piece, canPoint }: PathPieceProps): JSX.Element => (
  <div class={styles.sheet} tabIndex={0} role="region" aria-label="La planilla">
    <table>
      {piece.head !== null && <Head piece={piece} />}
      <tbody>
        {piece.rows.map(({ row, cells }) => (
          <tr key={row} class={row === piece.onRow ? styles.isOn : undefined}>
            <th class={styles.n} scope="row">
              {row}
            </th>
            {piece.columns.map((column, place) => (
              <Cell
                key={column.at}
                {...{ piece, place, cell: cells[place] ?? "" }}
                canTouch={canPoint && row === piece.onRow && piece.pointable.includes(place)}
              />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
