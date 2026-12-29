// RF-RS-20 RF-RS-21: what is typed of a pay scale as it is stored, or what is wrong with it.
import * as v from "valibot";
import { type ScaleContent, scaleSchema } from "@modules/payslip/shared/scaleContent";
import { fieldKinds } from "./fieldKinds";
import { readAmounts } from "./readAmounts";
import { readBasics } from "./readBasics";
import type { ScaleDraft } from "./scaleDraftOf";

const read = ({ basics, raise, recovery, windows, from, ...head }: ScaleDraft): ScaleContent => {
  const rows = { raise: readAmounts(raise), recovery: readAmounts(recovery), windows: readAmounts(windows) };
  const scale = { ...head, from: fieldKinds.month.read(from.trim()), basics: readBasics(basics), ...rows };
  const { length } = Object.values(scale.basics).flat();
  const months = length / Object.keys(scale.basics).length;
  const isEven = [...Object.values(scale.basics), ...Object.values(rows)].every(
    (row) => row.length === months,
  );
  if (!isEven) throw new Error(`Cada fila tiene que traer los mismos meses.`);
  const { success, output } = v.safeParse(scaleSchema, scale);
  if (!success) throw new Error("Falta el nombre del acuerdo, su enlace o el primer mes.");
  return output;
};

export const scaleOf = (
  draft: ScaleDraft,
): { scale: ScaleContent; problem: null } | { scale: null; problem: string } => {
  try {
    return { scale: read(draft), problem: null };
  } catch (error) {
    return { scale: null, problem: (error as Error).message };
  }
};
