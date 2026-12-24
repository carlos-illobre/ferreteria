// Renaming a diagram (RF-PN-08, RF-PN-13, ADR-0051 §4 «POST /rename»), on its own SQLite.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { addDiagram, bpmnTestDb, drawing, inWrite, refusal, storedRows } from "./bpmnFixtures";
import { readDiagram } from "./readDiagram";
import { renameDiagram } from "./renameDiagram";
import { saveDiagramXml } from "./saveDiagramXml";
import type { BpmnTables } from "./tables";

// As read on screen: «Recepción», no description; renamed by «user-bea» at 13:00.
interface Change {
  id?: string;
  name?: string;
  read?: { name: string; description: string };
}

const rename = (db: Kysely<BpmnTables>, change: Change = {}) => {
  const { id, name, read } = {
    id: "d1",
    name: "Ventas",
    read: { name: "Recepción", description: "" },
    ...change,
  };
  return inWrite(
    db,
    (write) => renameDiagram(write, { id, version: 1, draft: { name, description: "Mostrador" }, read }),
    { userId: "user-bea", now: "2026-12-23T13:00:00.000Z" },
  );
};

const twoDiagrams = async (): Promise<Kysely<BpmnTables>> => {
  const db = await bpmnTestDb();
  await addDiagram(db, "d1", "Recepción");
  await addDiagram(db, "d2", "Pedidos");
  return db;
};

describe("renameDiagram", () => {
  it("ADR-0051 §4 S6 SRV-6: changes the name and the description, and who changed it last; the drawing and its version stay", async () => {
    const db = await twoDiagrams();
    const before = await readDiagram(db, "d1");
    expect(await rename(db)).toEqual({ id: "d1", version: 1 });
    expect(await readDiagram(db, "d1")).toEqual({
      ...before,
      name: "Ventas",
      description: "Mostrador",
      updatedBy: "user-bea",
      updatedAt: "2026-12-23T13:00:00.000Z",
    });
  });

  it("S6 SRV-6 RF-PN-08: renamed by someone else since it was read: 409 diagram_changed, and nothing changes", async () => {
    const db = await twoDiagrams();
    await rename(db);
    const before = await storedRows(db);
    expect(await refusal(rename(db, { name: "Otra cosa" }))).toEqual({
      status: 409,
      code: "diagram_changed",
    });
    expect(await storedRows(db)).toEqual(before);
    const read = { name: "Ventas", description: "Mostrador" };
    await expect(rename(db, { name: "Otra cosa", read })).resolves.toEqual({
      id: "d1",
      version: 1,
    });
  });

  it("RF-PN-13: keeping its own name with another case is no repeat", async () => {
    const db = await twoDiagrams();
    await expect(rename(db, { name: "RECEPCION" })).resolves.toEqual({ id: "d1", version: 1 });
  });

  it("RF-PN-13: another diagram's name, whatever its case or accents: 409 diagram_name_taken", async () => {
    const db = await twoDiagrams();
    const before = await storedRows(db);
    expect(await refusal(rename(db, { name: "pedidos" }))).toEqual({
      status: 409,
      code: "diagram_name_taken",
    });
    expect(await storedRows(db)).toEqual(before);
  });

  it("RF-PN-08: someone saved it since it was opened: 409 diagram_changed", async () => {
    const db = await twoDiagrams();
    await inWrite(db, (write) => saveDiagramXml(write, { id: "d1", version: 1, source: drawing(1) }));
    expect(await refusal(rename(db))).toEqual({ status: 409, code: "diagram_changed" });
  });

  it("RF-PN-09: a diagram that is not there: 404 diagram_not_found", async () => {
    const db = await twoDiagrams();
    expect(await refusal(rename(db, { id: "gone" }))).toEqual({ status: 404, code: "diagram_not_found" });
  });
});
