// The contract of Planillas (CU-04, RF-LP-06, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { withoutDirectionMarks } from "@modules/es-ar/shared/withoutDirectionMarks";
import { boundedText } from "../bounds/boundedText";
import { idSchema } from "../bounds/idSchema";

// A sheet uploaded first (POST /api/lists/sheet) is named by the server: the hash of its content and its kind.
// isWithVat: the answer to «¿Incluye IVA?», null until the user is asked (RF-LP-06). The name it had is kept without
// the marks that turn the direction of a text, so it can not disguise its real end anywhere it shows (S5 UI-3).
export const importSheetSchema = v.object({
  file: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}\.(xlsx|xls|csv)$/)),
  fileName: v.pipe(boundedText(255), v.transform(withoutDirectionMarks)),
  isWithVat: v.nullable(v.boolean()),
  // ADR-0067 §5: «Importar igual», over the doubts the waiting sheet shows.
  isSure: v.exactOptional(v.boolean()),
});

// «No importar» a sheet that waits for someone to be sure.
export const discardWaitingSchema = v.object({ sheetId: idSchema });

// ADR-0067 §7: what the screens of a sheet on its way send (sheetPathTypes.ts).

// «Contalo en pocas palabras»: one line, never a chat. Also the field's maxLength.
export const otherAnswerLetters = 200;

const sheetId = idSchema;
const round = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000));
const place = (most: number) => v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(most));

export const answerSheetSchema = v.object({
  sheetId,
  questionId: idSchema,
  answer: v.variant("kind", [
    v.object({ kind: v.literal("option"), id: idSchema }),
    v.object({ kind: v.literal("other"), text: boundedText(otherAnswerLetters) }),
    // «No sé»: the question stays for whoever may import lists.
    v.object({ kind: v.literal("unknown") }),
  ]),
});

// The wrong datum of a product of the sample, and the right cell, of any row; null: «No está en la planilla».
export const correctSheetSchema = v.object({
  sheetId,
  round,
  product: place(20),
  datum: v.picklist(["code", "name", "brand", "price", "vat", "offer"]),
  // row, from 1, and column, from 0, as sheetView gives them (n, at).
  cell: v.nullable(v.object({ tab: boundedText(255), row: place(1_048_576), column: place(16_384) })),
});

export const sampleRoundSchema = v.object({ sheetId, round });

// An older list, or one the old reader reads in another way: import it, leave what is in force, or make the recipe again.
export const decideSheetSchema = v.object({ sheetId, decision: v.picklist(["import", "leave", "redo"]) });

export const sheetToRedoSchema = v.object({ sheetId });
