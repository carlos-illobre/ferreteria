// RF-RS-21: the form of a pay scale with the one there is: the basic pays as rows of a sheet.
import { categories } from "@modules/payslip/shared/commerceScale";
import type { ScaleContent } from "@modules/payslip/shared/scaleContent";
import { amountsText } from "./amountsText";
import { monthText } from "./monthText";

export type ScaleDraft = Record<keyof ScaleContent, string>;

export const scaleDraftOf = (scale: ScaleContent): ScaleDraft => ({
  ...{ name: scale.name, source: scale.source, from: monthText(scale.from) },
  basics: categories
    .map(({ id, name }) => [name, amountsText(Object(scale.basics)[id])].join("\t"))
    .join("\n"),
  ...{ raise: amountsText(scale.raise), recovery: amountsText(scale.recovery) },
  windows: amountsText(scale.windows),
});
