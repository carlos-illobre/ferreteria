// The contract of Procesos (CU-22, ADR-0051 §4, RNF-30): what a screen sends, checked by the server. The name, the
// description and a diagram at the version it was opened are the module's own schemas; the save's file is the body
// and its address says which diagram and version, or the diagram whose copy it makes («Guardar el mío como copia»).
import * as v from "valibot";
import {
  diagramDescriptionMax,
  diagramDraftSchema,
  diagramNameMax,
  diagramRefSchema,
} from "@modules/bpmn/shared/diagramSchemas";

const { id, version } = diagramRefSchema.entries;
// A version in an address: digits only.
const versionText = v.pipe(v.string(), v.regex(/^\d{1,9}$/), v.transform(Number));

export const newDiagramSchema = diagramDraftSchema;

// S6 SRV-6: with the name and description as the screen read them (even one saved before SRV-8's checks).
const readSchema = v.object({
  name: v.pipe(v.string(), v.maxLength(diagramNameMax)),
  description: v.pipe(v.string(), v.maxLength(diagramDescriptionMax)),
});

export const renameDiagramSchema = v.object({ id, version, ...diagramDraftSchema.entries, read: readSchema });

export const restoreDiagramSchema = v.object({ id, version, from: version });

// S6 SRV-6: like a rename, with the name and description the screen read.
export const deleteDiagramSchema = v.object({ id, version, read: readSchema });

// POST /save?id=…&version=… saves over the diagram; POST /save?copyOf=…&name=…&description=… makes a new one named
// after that diagram, or, if it was deleted meanwhile, after the name and description the screen had (S6 SRV-10).
const { name, description } = diagramDraftSchema.entries;
export const saveQuerySchema = v.union([
  v.object({ id, version: versionText }),
  v.object({ copyOf: id, name: v.optional(name), description: v.optional(description, "") }),
]);

// GET /version/:id/:version.
export const versionPathSchema = v.object({ id, version: versionText });
