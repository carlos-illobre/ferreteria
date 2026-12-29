// RF-RS-20 RF-RS-21: what is typed of a pay scale as it is stored; null while something is missing or wrong (scaleProblems.ts says what).
import * as v from "valibot";
import { type ScaleContent, scaleSchema } from "@modules/payslip/shared/scaleContent";
import { fieldKinds } from "./fieldKinds";
import { readAmounts } from "./readAmounts";
import { readBasics } from "./readBasics";
import type { ScaleDraft } from "./scaleDraftOf";

const read = ({ basics, raise, recovery, windows, from, ...head }: ScaleDraft): unknown => ({
  ...{ ...head, from: fieldKinds.month.read(from.trim()), basics: readBasics(basics) },
  ...{ raise: readAmounts(raise), recovery: readAmounts(recovery), windows: readAmounts(windows) },
});

export const scaleOf = (draft: ScaleDraft): ScaleContent | null => {
  try {
    return v.parse(scaleSchema, read(draft));
  } catch {
    return null;
  }
};
