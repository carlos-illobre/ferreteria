// POST /api/processes/save (CU-22 RF-PN-07, RF-PN-08, RF-PN-13, RF-PN-19, ADR-0051 §4 to §6): the body is the file,
// up to the size of the security file (413 past it), text that starts like XML (415 otherwise). Saved over the
// diagram at the version the screen opened (409 diagram_changed), or, with copyOf, as a new diagram named after
// that one (or after the name on screen, if it was deleted meanwhile) («Guardar el mío como copia»: created at version 1 with this drawing, audited as processes.created). What
// is stored is what writeBpmn writes. bpmn.checkMs records what the module's read, check and write took (RNF-20).
import type { Context } from "hono";
import * as v from "valibot";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { fileKinds } from "@backend/app/fileKinds";
import { newId } from "@backend/app/newId";
import type { BpmnWrite } from "@modules/bpmn/server/bpmnWrite";
import { createDiagramFromXml } from "@modules/bpmn/server/createDiagramFromXml";
import { BpmnError } from "@modules/bpmn/server/bpmnError";
import { readDiagram } from "@modules/bpmn/server/readDiagram";
import { saveDiagramXml } from "@modules/bpmn/server/saveDiagramXml";
import { ApiError } from "@modules/request-guard/server/apiError";
import { raiseBodyLimit } from "@modules/request-guard/server/bodyLimit";
import { saveQuerySchema } from "@shared/processes/schemas";
import type { SavedAnswer } from "@shared/processes/types";
import { copyName } from "./copyName";
import { processWrite } from "./processWrite";
import { savedAnswer } from "./savedAnswer";

type SaveQuery = v.InferOutput<typeof saveQuerySchema>;

// S6 SRV-3: a file refused counts too, or a slow broken one would never show in the metric.
const timed = async <T>(c: Context<AppEnv>, check: () => Promise<T>): Promise<T> => {
  const started = performance.now();
  try {
    return await check();
  } finally {
    c.var.recordMetric("bpmn.checkMs", performance.now() - started);
  }
};

type CopyQuery = Extract<SaveQuery, { copyOf: string }>;

// The diagram the copy is named after: the stored one, or, deleted meanwhile, what the screen had (S6 SRV-10).
const originalOf = async (
  write: BpmnWrite,
  asked: CopyQuery,
): Promise<{ name: string; description: string }> => {
  try {
    return await readDiagram(write.db, asked.copyOf);
  } catch (error) {
    if (asked.name === undefined || !(error instanceof BpmnError) || error.status !== 404) throw error;
    return { name: asked.name, description: asked.description };
  }
};

const saveCopy = async (
  c: Context<AppEnv>,
  write: BpmnWrite,
  { asked, source }: { asked: CopyQuery; source: Uint8Array },
): Promise<SavedAnswer> => {
  auditSummary({ type: "processes.created" });
  const original = await originalOf(write, asked);
  const name = await copyName(write.db, original.name);
  const draft = { name, description: original.description };
  const id = newId(c.var.clock());
  const created = await timed(c, () => createDiagramFromXml(write, { id, draft, source }));
  return { ...created, name };
};

const saveOver = async (
  c: Context<AppEnv>,
  write: BpmnWrite,
  { query, source }: { query: Exclude<SaveQuery, CopyQuery>; source: Uint8Array },
): Promise<SavedAnswer> => {
  const saved = await timed(c, () => saveDiagramXml(write, { ...query, source }));
  auditSummary({ counts: { versionsRemoved: saved.versionsRemoved } });
  return savedAnswer(write, saved);
};

export const saveDiagram = async (c: Context<AppEnv>): Promise<SavedAnswer> => {
  raiseBodyLimit(c, fileKinds.bpmn.maxBytes);
  const query = v.safeParse(saveQuerySchema, c.req.query());
  if (!query.success)
    throw new ApiError(400, "invalid_query", "Name the diagram and its version, or the diagram to copy.");
  const source = new Uint8Array(await c.req.arrayBuffer());
  if (!fileKinds.bpmn.matches(source))
    throw new ApiError(415, "file_type_not_accepted", "This kind of file is not accepted here.");
  const asked = query.output;
  return processWrite(c, (write) =>
    "copyOf" in asked ? saveCopy(c, write, { asked, source }) : saveOver(c, write, { query: asked, source }),
  );
};
