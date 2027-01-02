// RNF-22 ADR-0067 §9: all that is told to the AI that writes the recipes, put together here and nowhere else: the rows of the sample, what people answered,
// the recipe before and what failed of it. Everything passes through the same cleaning (aiCells, tabNames).
import { sampleInventor, type SampleInventor } from "@backend/app/sampleInventor";
import { sampleText } from "@backend/app/sampleText";
import type { ReadSheet } from "../apart/jobTypes";
import type { Recipe } from "../recipe/recipeTypes";
import type { Telling } from "../recipeStore";
import { withoutNames } from "./aiColumns";
import { cleanReason, cleanRow } from "./aiCells";
import { tabNames } from "./tabNames";
import type { WriterSample } from "./writerSample";

// What failed of a recipe: a text of ours, or what it left of the whole sheet.
export type Fault = string | Pick<ReadSheet, "unread" | "left" | "products">;

export interface WriterTells {
  sample: WriterSample;
  told: Telling[];
  before: Recipe | null;
  fault: Fault | null;
}

const mostExamples = 12;
const mostRowLetters = 200;

const faultText = (fault: Fault, { tabs }: WriterSample, inventor: SampleInventor): string => {
  const { aliasOf, withAliases } = tabNames(tabs);
  if (typeof fault === "string") return cleanReason(withAliases(fault), inventor);
  const { unread, left, products } = fault;
  const rowOf = ({ sheet, row }: { sheet: string; row: number }): string =>
    `- Fila ${row} de «${aliasOf(sheet)}»`;
  return [
    `Leyó ${products.length} productos; ${unread.length} filas no se pudieron leer y ${left.length} quedaron afuera.`,
    "Las que no son productos, o no tienen precio de verdad, están bien así:",
    ...unread.slice(0, mostExamples).map((row) => `${rowOf(row)}: ${cleanReason(row.reason, inventor)}`),
    ...left.slice(0, mostExamples).map((row) => {
      const cells = cleanRow(row.cells, { place: "loose", uses: [] }, inventor);
      return `${rowOf(row)}, que nadie leyó: ${cells.join(" · ").slice(0, mostRowLetters)}`;
    }),
  ].join("\n");
};

const toldText = ({ told, sample }: WriterTells, inventor: SampleInventor): string[] =>
  told.length
    ? [
        "# Lo que ya contestó la gente de la ferretería (vale más que lo que parezca en la planilla)",
        ...told.map(({ asked, answered }) => {
          const { withAliases } = tabNames(sample.tabs);
          const said = withoutNames(withAliases(answered), sample.titles);
          return `- ${sampleText.kept(`${withAliases(asked)} → ${said}`, inventor)}`;
        }),
      ]
    : [];

export const writerAsk = (tells: WriterTells): string => {
  const { sample, before, fault } = tells;
  const inventor = sampleInventor(Math.random);
  return [
    "# La planilla (algunas de sus filas, con su número; los datos de contacto están cambiados)",
    sample.text,
    ...toldText(tells, inventor),
    ...(before
      ? ["# La receta que escribiste antes", tabNames(sample.tabs).withAliases(JSON.stringify(before))]
      : []),
    ...(fault
      ? ["# Lo que falló al usarla con la planilla entera: corregilo", faultText(fault, sample, inventor)]
      : []),
  ].join("\n\n");
};
