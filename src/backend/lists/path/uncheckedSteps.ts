// RF-LP-22 ADR-0067 §5: a sheet the two programs that open it do not agree on, or only one could open: it waits, and says why in plain words.
import type { ReadersCheck } from "../otherReader/checkReaders";
import type { ReaderDifference } from "../otherReader/compareReaders";
import type { OtherFailure } from "../otherReader/otherReading";
import type { ShownStep } from "./pathTypes";

type FailedStep = Extract<ShownStep, { kind: "failed" }>;
const failed = (why: string, advice: string): FailedStep => ({
  ...{ kind: "failed", why },
  advice: `No se cambió ningún precio. ${advice}`,
});

const keeper = "Avisale a quien mantiene Ferrebress; cuando esté, tocá «Probar otra vez».";
const again = "Abrila en la computadora, guardala de nuevo como Excel (.xlsx) y volvé a subirla.";
const noProgram = failed(
  "A este servidor le falta el segundo programa, el que comprueba las planillas.",
  keeper,
);

const failures: Record<OtherFailure, FailedStep> = {
  ...{ noPython: noProgram, noLibraries: noProgram },
  unsupported: failed(
    "Uno de los dos programas que leen las planillas no pudo abrir esta: puede no ser un Excel de verdad.",
    again,
  ),
  protected: failed("La planilla tiene contraseña.", "Guardala sin contraseña y volvé a subirla."),
  tooMuch: failed(
    "La planilla es demasiado grande para comprobarla.",
    "Pedile al proveedor la lista sola, sin fotos ni otras hojas.",
  ),
};

// 9 → «J», as the spreadsheet names them.
const letterOf = (column: number): string =>
  (column >= 26 ? letterOf(Math.floor(column / 26) - 1) : "") + String.fromCharCode(65 + (column % 26));

const placeOf = ({ tab, row, column }: ReaderDifference): string =>
  [`hoja «${tab}»`, row && `fila ${row}`, column === null ? null : `columna ${letterOf(column)}`]
    .filter(Boolean)
    .join(", ");
const said = (text: string | null): string => (text === null ? "nada" : `«${text}»`);

const differ = (count: number, first: ReaderDifference): FailedStep =>
  failed(
    `Los dos programas que leen las planillas no leyeron lo mismo en ${count === 1 ? "un lugar" : `${count} lugares`}. El primero: ${placeOf(first)}: uno lee ${said(first.one)} y el otro ${said(first.other)}.`,
    again,
  );

// null: the two say the same. Whoever calls it with a trial would import what nobody checked.
export const uncheckedStep = (check: ReadersCheck): ShownStep | null => {
  if (check.kind === "same") return null;
  if (check.kind === "failed") return failures[check.why];
  if (check.kind === "trial") throw new Error("A trial of a recipe is no reading of a list.");
  return differ(check.count, check.first);
};
