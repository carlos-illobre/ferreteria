// CU-04 RF-LP-21: the piece of the sheet a question is about, as the supplier sent it: its header, the row, and the ones around it. Where the right
// cell can be pointed at, touching one of that row chooses it, and a button confirms. On the phone, that row's cells one under the other.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Card, ForeignText, useViewport } from "@modules/ui-kit/client/ui/index";
import type { SheetPiece } from "@shared/lists/sheetPathTypes";
import { columnName } from "../sheetTexts";
import { usePath } from "../usePath";
import { PieceCells } from "./PieceCells";
import { PieceTable } from "./PieceTable";
import styles from "./Path.module.css";

export interface PathPieceProps {
  piece: SheetPiece;
  canPoint: boolean;
}

// What was touched, to confirm it: a finger that slips must not change a price.
const Chosen = ({ piece, place }: { piece: SheetPiece; place: number }): JSX.Element => {
  const path = usePath();
  const cells = piece.rows.find(({ row }) => row === piece.onRow)?.cells ?? [];
  const column = piece.columns[place];
  return (
    <div class={styles.chosen} role="status">
      <span class={text.row}>
        {"Elegiste "}
        <ForeignText>{`«${cells[place] ?? ""}», de ${columnName(column)}`}</ForeignText>
      </span>
      <Button variant="plain" size="sm" onClick={() => (path.pointed.value = null)}>
        Cancelar
      </Button>
      <Button variant="primary" size="sm" isBusy={path.sending.value === "cell"} onClick={path.usePointed}>
        Usar esta celda
      </Button>
    </div>
  );
};

const Pointing = ({ piece }: { piece: SheetPiece }): JSX.Element => {
  const place = usePath().pointed.value;
  if (place !== null) return <Chosen piece={piece} place={place} />;
  return (
    <span class={`${text.quiet} ${styles.pointHint}`}>¿Está en otra celda? Tocala en la fila marcada.</span>
  );
};

const titleOf = ({ onRow }: SheetPiece): string =>
  `En la planilla${onRow === null ? "" : ` · fila ${onRow}`}`;

export const PathPiece = ({ piece, canPoint }: PathPieceProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  // A letterhead has no titles to put beside its cells.
  const Cells = isPhone && piece.head !== null ? PieceCells : PieceTable;
  return (
    <Card title={titleOf(piece)} class={styles.piece}>
      <div class={styles.pieceBody}>
        {canPoint && <Pointing piece={piece} />}
        <Cells piece={piece} canPoint={canPoint} />
      </div>
    </Card>
  );
};
