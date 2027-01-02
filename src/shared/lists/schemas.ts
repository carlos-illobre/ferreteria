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
