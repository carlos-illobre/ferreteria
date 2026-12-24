// Saves a diagram's XML as its new version (RF-PN-07, RF-PN-08, RF-PN-13, RF-PN-19, ADR-0051 §5), in the host's
// transaction: the file is read, checked and written again (writtenXml); the current one moves to the versions; the
// diagram changes only if it is still at the version the screen opened (else 409 diagram_changed, and nothing
// changes); the versions past limits.versionsKept go now, counted in versionsRemoved (lowering the number removes
// nothing until a diagram is saved); and the total room counts what came and what went (409 diagrams_space_full).
// The same drawing as the current one is no new version (S6 SRV-7).
import type { DiagramRef } from "../shared/diagramSchemas";
import type { BpmnNotice } from "../shared/types";
import type { BpmnWrite } from "./bpmnWrite";
import { diagramRefusals } from "./diagramRefusals";
import { requireSpace } from "./requireSpace";
import { type WrittenXml, writtenXml } from "./writtenXml";

export interface SavedDiagram {
  id: string;
  version: number;
  notices: BpmnNotice[];
  versionsRemoved: number;
}

// Conditioned on the version read by the screen (ADR-0022 §5): 0 rows touched means someone saved it first.
const replaceXml = async (
  write: BpmnWrite,
  { id, version }: DiagramRef,
  written: WrittenXml,
): Promise<void> => {
  const { numUpdatedRows } = await write.db
    .updateTable("bpmn_diagram")
    .set((eb) => ({
      xml: written.xml,
      xml_bytes: written.xmlBytes,
      xml_sha256: written.xmlSha256,
      elements: written.elements,
      version: eb("version", "+", 1),
      updated_at: write.now,
      updated_by: write.userId,
    }))
    .where("id", "=", id)
    .where("version", "=", version)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) throw diagramRefusals.changed();
};

// Removes the versions past the ones kept, oldest first, and says how many went.
const trimVersions = async ({ db, limits }: BpmnWrite, id: string): Promise<number> => {
  const versions = await db
    .selectFrom("bpmn_diagram_version")
    .select("version")
    .where("diagram_id", "=", id)
    .orderBy("version", "desc")
    .execute();
  const removed = versions.slice(limits.versionsKept).map(({ version }) => version);
  if (removed.length === 0) return 0;
  await db
    .deleteFrom("bpmn_diagram_version")
    .where("diagram_id", "=", id)
    .where("version", "in", removed)
    .execute();
  return removed.length;
};

export const saveDiagramXml = async (
  write: BpmnWrite,
  { id, version, source }: DiagramRef & { source: string | Uint8Array },
): Promise<SavedDiagram> => {
  // Read before the conditioned update: it keeps this version's text only if the update finds it unchanged. S6
  // SRV-1: a diagram gone or saved by someone else meanwhile is refused before the file is read, written and measured.
  const current = await write.db
    .selectFrom("bpmn_diagram")
    .select(["xml", "xml_bytes", "xml_sha256", "updated_at", "updated_by", "version"])
    .where("id", "=", id)
    .executeTakeFirst();
  if (!current) throw diagramRefusals.notFound();
  if (current.version !== version) throw diagramRefusals.changed();
  const written = await writtenXml(write, source);
  // S6 SRV-7: the same drawing again (its SHA-256) is no new version, so pressing «Guardar» again never pushes the
  // earlier versions out.
  if (written.xmlSha256 === current.xml_sha256)
    return { id, version, notices: written.notices, versionsRemoved: 0 };
  await replaceXml(write, { id, version }, written);
  await write.db
    .insertInto("bpmn_diagram_version")
    .values({
      diagram_id: id,
      version,
      xml: current.xml,
      xml_bytes: current.xml_bytes,
      saved_at: current.updated_at,
      saved_by: current.updated_by,
    })
    .execute();
  const versionsRemoved = await trimVersions(write, id);
  await requireSpace(write);
  return { id, version: version + 1, notices: written.notices, versionsRemoved };
};
