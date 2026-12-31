// CU-02 RF-CF-02: what a folded section of Parámetros is worth now, each value with its words.
import type { JSX } from "preact";
import type { PieceState, SummaryPiece } from "../paramSummary";
import styles from "./ParamFold.module.css";

const looks: Record<PieceState, string | undefined> = {
  same: undefined,
  changed: styles.isChanged,
  invalid: styles.isInvalid,
};

export interface SummaryPiecesProps {
  pieces: SummaryPiece[];
}

export const SummaryPieces = ({ pieces }: SummaryPiecesProps): JSX.Element => (
  <span class={styles.pieces}>
    {pieces.map(({ id, label, value, state, isAmount }) => (
      <span key={id} class={`${styles.piece} ${looks[state] ?? ""}`}>
        {label && `${label} `}
        <b data-amount={isAmount}>{value}</b>
      </span>
    ))}
  </span>
);
