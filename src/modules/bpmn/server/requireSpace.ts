// The total room of RF-PN-13: every diagram and every earlier version, in bytes. Checked after a write, inside its
// transaction, so it counts what the write added and what it removed; past the limit, the refusal undoes the write
// (409 diagrams_space_full).
import { BpmnError } from "./bpmnError";
import type { BpmnWrite } from "./bpmnWrite";

const bytesOf = async (
  { db }: BpmnWrite,
  table: "bpmn_diagram" | "bpmn_diagram_version",
): Promise<number> => {
  const { bytes } = await db
    .selectFrom(table)
    .select((eb) => eb.fn.coalesce(eb.fn.sum<number>("xml_bytes"), eb.lit(0)).as("bytes"))
    .executeTakeFirstOrThrow();
  return Number(bytes);
};

export const requireSpace = async (write: BpmnWrite): Promise<void> => {
  const used = (await bytesOf(write, "bpmn_diagram")) + (await bytesOf(write, "bpmn_diagram_version"));
  if (used > write.limits.maxTotalBytes) {
    throw new BpmnError(409, {
      code: "diagrams_space_full",
      message: "The diagrams have used all their room.",
      limit: write.limits.maxTotalBytes,
    });
  }
};
