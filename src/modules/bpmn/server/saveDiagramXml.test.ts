// The save of a diagram (RF-PN-07, RF-PN-08, RF-PN-13, RF-PN-19, ADR-0051 §5 and §6), on its own SQLite.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { goodFiles } from "../shared/fileFixtures";
import { longProcess } from "../shared/modelFixtures";
import { modelIds } from "../shared/modelIds";
import { addDiagram, bpmnTestDb, drawing, inWrite } from "./bpmnFixtures";
import { listVersions } from "./listVersions";
import { readDiagram } from "./readDiagram";
import { saveDiagramXml } from "./saveDiagramXml";
import type { BpmnTables } from "./tables";

// Saved by «user-<version>» at 12:0<version>, keeping 20 versions unless kept says otherwise.
const save = (
  db: Kysely<BpmnTables>,
  { version, source, kept = 20 }: { version: number; source: string; kept?: number },
) =>
  inWrite(db, (write) => saveDiagramXml(write, { id: "d1", version, source }), {
    limits: { versionsKept: kept },
    userId: `user-${version}`,
    now: `2026-12-23T12:0${version}:00.000Z`,
  });

const savedVersions = async (db: Kysely<BpmnTables>): Promise<number[]> =>
  (await listVersions(db, "d1")).map(({ version }) => version);

// The reads of a builder chain answer as if the diagram were still at the version asked: someone saved between the
// check and the conditioned update.
const seenAt = <T extends object>(target: T, version: number): T =>
  new Proxy(target, {
    get: (object, key, receiver) => {
      const value = Reflect.get(object, key, receiver) as unknown;
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        const result = (value as (...a: unknown[]) => unknown).apply(object, args);
        if (key === "executeTakeFirst")
          return (result as Promise<object | undefined>).then((row) => row && { ...row, version });
        return result && typeof result === "object" && key !== "updateTable"
          ? seenAt(result, version)
          : result;
      };
    },
  });

describe("saveDiagramXml", () => {
  it("RF-PN-08: saved by someone else between the check and the update, 409 diagram_changed still", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    await save(db, { version: 1, source: drawing(1) });
    const racing = inWrite(db, (write) =>
      saveDiagramXml({ ...write, db: seenAt(write.db, 1) }, { id: "d1", version: 1, source: drawing(3) }),
    );
    await expect(racing).rejects.toMatchObject({ status: 409, refusal: { code: "diagram_changed" } });
  });

  it("S6 SRV-7 RF-PN-07: the same drawing saved again makes no version: the earlier ones stay", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    await save(db, { version: 1, source: drawing(2) });
    expect(await save(db, { version: 2, source: drawing(2) })).toEqual({
      id: "d1",
      version: 2,
      notices: [],
      versionsRemoved: 0,
    });
    expect(await savedVersions(db)).toEqual([1]);
    expect((await readDiagram(db, "d1")).version).toBe(2);
  });

  it("S6 SRV-1 RF-PN-08: a save over another version is refused before the file is read", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    await expect(save(db, { version: 7, source: "not a diagram at all" })).rejects.toMatchObject({
      status: 409,
      refusal: { code: "diagram_changed" },
    });
    await expect(
      inWrite(db, (write) => saveDiagramXml(write, { id: "gone", version: 1, source: "nada" })),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("RF-PN-07: a save is a new version, and the one before moves to the versions with when and who saved it", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    const created = await readDiagram(db, "d1");
    expect(await save(db, { version: 1, source: drawing(3) })).toEqual({
      id: "d1",
      version: 2,
      notices: [],
      versionsRemoved: 0,
    });
    const saved = await readDiagram(db, "d1");
    expect(saved).toMatchObject({
      version: 2,
      elements: modelIds(longProcess(3)).length,
      updatedBy: "user-1",
      updatedAt: "2026-12-23T12:01:00.000Z",
    });
    expect(await listVersions(db, "d1")).toEqual([
      { version: 1, xmlBytes: created.xmlBytes, savedAt: created.updatedAt, savedBy: "user-ana" },
    ]);
  });

  it("RF-PN-07, RF-PN-13: the versions past the ones kept go in that save and are counted", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    for (const version of [1, 2, 3]) await save(db, { version, source: drawing(version) });
    expect(await save(db, { version: 4, source: drawing(4), kept: 2 })).toMatchObject({
      version: 5,
      versionsRemoved: 2,
    });
    expect(await savedVersions(db)).toEqual([4, 3]);
  });

  it("RF-PN-07, RF-PN-13: with 0 versions kept, none stays", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    expect(await save(db, { version: 1, source: drawing(1), kept: 0 })).toMatchObject({ versionsRemoved: 1 });
    expect(await savedVersions(db)).toEqual([]);
  });

  it("RF-PN-13: lowering the number removes nothing until the diagram's next save", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    await addDiagram(db, "d2");
    for (const version of [1, 2, 3]) await save(db, { version, source: drawing(version) });
    await inWrite(db, (write) => saveDiagramXml(write, { id: "d2", version: 1, source: drawing(1) }), {
      limits: { versionsKept: 1 },
    });
    expect(await savedVersions(db)).toEqual([3, 2, 1]);
  });

  it("RF-PN-19: what is stored is what writeBpmn writes, never the text received, with its size, print and notices", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    const source = goodFiles["camunda-export.bpmn"] as string;
    const saved = await save(db, { version: 1, source });
    expect(saved.notices.map(({ code }) => code)).toEqual(["tasks_converted", "foreign_data_removed"]);
    const stored = await db.selectFrom("bpmn_diagram").selectAll().executeTakeFirstOrThrow();
    expect(stored.xml).not.toBe(source);
    expect(stored.xml).toContain('exporter="Notas"');
    expect(stored.xml_bytes).toBe(new TextEncoder().encode(stored.xml).length);
    expect(stored.xml_sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
