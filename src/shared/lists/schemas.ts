// The contract of Planillas (CU-04, RF-LP-06, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { withoutDirectionMarks } from "@modules/es-ar/shared/withoutDirectionMarks";
import { boundedText } from "../bounds/boundedText";
import { idSchema } from "../bounds/idSchema";

// A sheet uploaded first (POST /api/lists/sheet) is named by the server: the hash of its content and its kind.
// The name it had is kept without
// the marks that turn the direction of a text, so it can not disguise its real end anywhere it shows (S5 UI-3).
export const importSheetSchema = v.object({
  file: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}\.(xlsx|xls|csv)$/)),
  fileName: v.pipe(boundedText(255), v.transform(withoutDirectionMarks)),
});

// «Sacar de la lista» a sheet that is not imported yet.
export const discardWaitingSchema = v.object({ sheetId: idSchema });

// ADR-0067 §7: what the screens of a sheet on its way send (sheetPathTypes.ts).

// «Contalo en pocas palabras»: one line, never a chat. Also the field's maxLength.
export const otherAnswerLetters = 200;

const sheetId = idSchema;
const place = (most: number) => v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(most));

export const answerSheetSchema = v.object({
  sheetId,
  questionId: idSchema,
  // The product it was seen with («Ver otro producto»), from 0.
  product: v.exactOptional(place(20)),
  answer: v.variant("kind", [
    v.object({ kind: v.literal("option"), id: idSchema }),
    v.object({ kind: v.literal("other"), text: boundedText(otherAnswerLetters) }),
    // The right cell of the product's row, pointed at in the sheet: row, from 1, and column, from 0, as sheetView gives them.
    v.object({
      ...{ kind: v.literal("cell"), tab: boundedText(255) },
      ...{ row: place(1_048_576), column: place(16_384) },
    }),
    // «No sé»: the question stays for whoever may import lists.
    v.object({ kind: v.literal("unknown") }),
  ]),
});

// import: an older list, all the same; redo: «Probar otra vez», the recipe is written again; reader: without the AI's key, with the old
// reader that knows the format. To leave what is in force, the sheet is discarded.
export const decideSheetSchema = v.object({
  sheetId,
  decision: v.picklist(["import", "redo", "reader"]),
});

// «Deshacer»: answerId, the one of the path (undo.id).
export const undoAnswerSchema = v.object({ sheetId, answerId: idSchema });

export const sheetToRedoSchema = v.object({ sheetId });

// RF-LP-06: «¿Incluye IVA?» of the list in force was answered wrong.
export const changeListVatSchema = v.object({ sheetId, isWithVat: v.boolean() });

// RF-LP-24: «Está mal», with a short line if they want.
export const reportPriceSchema = v.object({
  productId: idSchema,
  note: v.exactOptional(boundedText(otherAnswerLetters)),
});

// right: «Está bien»; corrected: it was wrong, and is not any more.
export const settlePriceSchema = v.object({
  productId: idSchema,
  result: v.picklist(["right", "corrected"]),
});
