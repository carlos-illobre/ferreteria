// ADR-0034 §9: the list of each kind of document that has one, which is what comes piece by piece: its key and the schema of
// one element, the same that checks the whole answer.
import type * as v from "valibot";
import type { DocumentKind } from "@shared/reading/types";
import { deliveryNoteReadingSchema } from "@shared/receive/deliveryNoteReadingSchema";
import { notebookReadingSchema } from "@shared/sales/notebookReadingSchema";
import type { DocumentOf } from "./documentSchemas";

interface DocumentList {
  key: string;
  element: v.GenericSchema;
}

export const documentLists: Record<DocumentKind, DocumentList | null> = {
  deliveryNote: { key: "lines", element: deliveryNoteReadingSchema.entries.lines.item },
  notebook: { key: "lines", element: notebookReadingSchema.entries.lines.item },
  invoice: null,
  receipt: null,
};

export type ElementOf<K extends DocumentKind> = DocumentOf<K> extends { lines: (infer E)[] } ? E : never;
