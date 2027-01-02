// CU-27 RF-VP-29: a sheet to be seen, or why there is none: it is not kept any more (another one replaced it, or its file
// is missing) or it cannot be read. Any other failure is the frame's («No se pudo cargar», with «Reintentar»).
import { HttpError } from "@lib/http/HttpError";
import { getSheetView } from "./api";
import type { SheetPlace } from "./sheetAddress";
import { createSheet, type Sheet } from "./createSheet";

export type MissingSheet = "sheet_not_found" | "sheet_unreadable";

const reasons: readonly (string | null)[] = ["sheet_not_found", "sheet_unreadable"];

export const loadSheet = async (
  id: string,
  place: SheetPlace | null = null,
): Promise<Sheet | MissingSheet> => {
  try {
    return createSheet(await getSheetView(id), place);
  } catch (error) {
    if (error instanceof HttpError && reasons.includes(error.code)) return error.code as MissingSheet;
    throw error;
  }
};
