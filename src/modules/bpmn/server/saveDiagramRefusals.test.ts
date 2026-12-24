// What a save refuses (RF-PN-08, RF-PN-13, RF-PN-19, ADR-0051 §4 to §6), on its own SQLite: a refused save changes
// nothing.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { badFiles } from "../shared/fileFixtures";
import type { BpmnLimits } from "../shared/types";
import { addDiagram, bpmnTestDb, drawing, inWrite, refusal, storedRows } from "./bpmnFixtures";
import { saveDiagramXml } from "./saveDiagramXml";
import type { BpmnTables } from "./tables";

interface TestSave {
  id?: string;
  version?: number;
  source?: string;
  limits?: Partial<BpmnLimits>;
}

const save = (db: Kysely<BpmnTables>, change: TestSave = {}) => {
  const { limits, ...ref } = { id: "d1", version: 1, source: drawing(2), limits: {}, ...change };
  return inWrite(db, (write) => saveDiagramXml(write, ref), { limits });
};

const withDiagram = async (): Promise<Kysely<BpmnTables>> => {
  const db = await bpmnTestDb();
  await addDiagram(db, "d1");
  return db;
};

const unchangedBy = async (db: Kysely<BpmnTables>, saving: Promise<unknown>): Promise<unknown> => {
  const before = await storedRows(db);
  const refused = await refusal(saving);
  expect(await storedRows(db)).toEqual(before);
  return refused;
};

describe("saveDiagramXml refusals", () => {
  it("RF-PN-08: saved from an old version, 409 diagram_changed and nothing changes", async () => {
    const db = await withDiagram();
    await save(db);
    expect(await unchangedBy(db, save(db, { source: drawing(5) }))).toEqual({
      status: 409,
      code: "diagram_changed",
    });
  });

  it("RF-PN-08: two saves at once from the same version: one enters", async () => {
    const db = await withDiagram();
    const results = await Promise.allSettled([
      save(db, { source: drawing(1) }),
      save(db, { source: drawing(2) }),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    const stored = await db.selectFrom("bpmn_diagram").select("version").executeTakeFirstOrThrow();
    expect(stored.version).toBe(2);
  });

  it("RF-PN-09: a diagram that is not there, 404 diagram_not_found", async () => {
    const db = await withDiagram();
    expect(await unchangedBy(db, save(db, { id: "gone" }))).toEqual({
      status: 404,
      code: "diagram_not_found",
    });
  });

  it("RF-PN-13: the total room counts what comes: past it, 409 diagrams_space_full", async () => {
    const db = await withDiagram();
    const { xml_bytes: created } = await db
      .selectFrom("bpmn_diagram")
      .select("xml_bytes")
      .executeTakeFirstOrThrow();
    const limits = { maxTotalBytes: created + 1000 };
    expect(await unchangedBy(db, save(db, { source: drawing(1), limits }))).toEqual({
      status: 409,
      code: "diagrams_space_full",
    });
  });

  it("RF-PN-13: the total room counts what goes: a save that removes versions fits where it would not", async () => {
    const db = await withDiagram();
    await save(db, { source: drawing(1) });
    const used = async (): Promise<number> => {
      const rows = await storedRows(db);
      return (rows as { xml_bytes: number }[][]).flat().reduce((sum, row) => sum + row.xml_bytes, 0);
    };
    // Another drawing: the same one again would make no version (S6 SRV-7).
    const room = (await used()) + new TextEncoder().encode(drawing(2)).length - 1;
    const keeping = (versionsKept: number) =>
      save(db, { version: 2, source: drawing(2), limits: { maxTotalBytes: room, versionsKept } });
    expect(await refusal(keeping(20))).toEqual({ status: 409, code: "diagrams_space_full" });
    await expect(keeping(0)).resolves.toMatchObject({ version: 3, versionsRemoved: 2 });
  });

  it.each([
    ["other-xml.xml", 400, "not_bpmn"],
    ["doctype-external-entity.bpmn", 400, "doctype_not_allowed"],
    ["timer-and-subprocess.bpmn", 400, "unsupported_elements"],
    ["two-participants.bpmn", 400, "too_many_participants"],
    ["repeated-ids.bpmn", 400, "broken_diagram"],
  ])("RF-PN-19: %s is refused (%i %s) and nothing changes", async (file, status, code) => {
    const db = await withDiagram();
    expect(await unchangedBy(db, save(db, { source: badFiles[file] as string }))).toEqual({ status, code });
  });

  it("RF-PN-13: past the elements or the size of a diagram, 413", async () => {
    const db = await withDiagram();
    const big = (limits: object) => unchangedBy(db, save(db, { source: drawing(60), limits }));
    expect(await big({ maxElements: 100 })).toEqual({ status: 413, code: "too_many_elements" });
    expect(await big({ maxBytes: 20_000 })).toEqual({ status: 413, code: "diagram_too_large" });
  });

  it("RF-PN-13: a file within the size whose written text passes it is refused too (413)", async () => {
    const db = await withDiagram();
    const compact = drawing(10).replace(/>\s+</g, "><");
    const limits = { maxBytes: new TextEncoder().encode(compact).length };
    expect(await unchangedBy(db, save(db, { source: compact, limits }))).toEqual({
      status: 413,
      code: "diagram_too_large",
    });
  });
});
