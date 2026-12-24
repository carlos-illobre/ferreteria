// Creating a diagram (RF-PN-01, RF-PN-13, ADR-0051 §4 «POST /create»), on its own SQLite.
import { describe, expect, it } from "vitest";
import { emptyModel } from "../shared/emptyModel";
import { readBpmn } from "../shared/readBpmn";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { addDiagram, bpmnTestDb, inWrite, refusal, storedRows } from "./bpmnFixtures";
import { createDiagram } from "./createDiagram";
import { readDiagram } from "./readDiagram";

describe("createDiagram", () => {
  it("RF-PN-01: a new diagram holds emptyModel, at version 1, with who made it and when", async () => {
    const db = await bpmnTestDb();
    const draft = { name: "Recepción", description: "Lo que llega del proveedor" };
    expect(await inWrite(db, (write) => createDiagram(write, { id: "d1", draft }))).toEqual({
      id: "d1",
      version: 1,
    });
    const stored = await readDiagram(db, "d1");
    expect(stored).toMatchObject({
      ...draft,
      version: 1,
      elements: 1,
      createdAt: "2026-12-23T12:00:00.000Z",
      updatedAt: "2026-12-23T12:00:00.000Z",
      updatedBy: "user-ana",
    });
    expect(readBpmn(stored.xml, defaultBpmnLimits)).toEqual({ model: emptyModel(), notices: [] });
  });

  it.each(["recepcion", "RECEPCIÓN"])(
    "RF-PN-13: «%s» repeats «Recepción» whatever its case or accents: 409 diagram_name_taken",
    async (name) => {
      const db = await bpmnTestDb();
      await addDiagram(db, "d1", "Recepción");
      const before = await storedRows(db);
      expect(await refusal(addDiagram(db, "d2", name))).toEqual({ status: 409, code: "diagram_name_taken" });
      expect(await storedRows(db)).toEqual(before);
    },
  );

  it("RF-PN-13: a new diagram counts in the total room: past it, 409 diagrams_space_full", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    const { xml_bytes: one } = await db
      .selectFrom("bpmn_diagram")
      .select("xml_bytes")
      .executeTakeFirstOrThrow();
    const creating = inWrite(
      db,
      (write) => createDiagram(write, { id: "d2", draft: { name: "d2", description: "" } }),
      {
        limits: { maxTotalBytes: 2 * one - 1 },
      },
    );
    expect(await refusal(creating)).toEqual({ status: 409, code: "diagrams_space_full" });
    expect(await db.selectFrom("bpmn_diagram").select("id").execute()).toEqual([{ id: "d1" }]);
  });

  it("S6 SRV-2 RF-PN-13: up to the diagrams allowed; one more, 409 too_many_diagrams, and the list stays bounded", async () => {
    const db = await bpmnTestDb();
    const create = (id: string) =>
      inWrite(db, (write) => createDiagram(write, { id, draft: { name: id, description: "" } }), {
        limits: { maxDiagrams: 2 },
      });
    await create("d1");
    await create("d2");
    expect(await refusal(create("d3"))).toEqual({ status: 409, code: "too_many_diagrams" });
    expect(await db.selectFrom("bpmn_diagram").select("id").execute()).toHaveLength(2);
  });
});
