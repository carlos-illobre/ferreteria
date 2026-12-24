// The name of «Guardar el mío como copia» (RF-PN-08, RF-PN-13).
import { describe, expect, it } from "vitest";
import { addDiagram, bpmnTestDb } from "@modules/bpmn/server/bpmnFixtures";
import { copyName } from "./copyName";

describe("copyName", () => {
  it("RF-PN-08: «<nombre> (copia)» while it is free", async () => {
    expect(await copyName(await bpmnTestDb(), "Recepción")).toBe("Recepción (copia)");
  });

  it("RF-PN-08, RF-PN-13: the next number when a copy is taken, whatever its case or accents", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1", "RECEPCION (COPIA)");
    await addDiagram(db, "d2", "Recepción (copia 2)");
    expect(await copyName(db, "Recepción")).toBe("Recepción (copia 3)");
  });

  it("RF-PN-13: a long name is cut so the copy fits its 80 letters", async () => {
    const name = `${"a".repeat(70)} b c d e f`;
    const copy = await copyName(await bpmnTestDb(), name);
    expect(copy).toBe(`${"a".repeat(70)} b (copia)`);
    expect(copy.length).toBeLessThanOrEqual(80);
  });

  it("S6 SRV-8 RF-PN-08: a name cut where an emoji is never keeps half of it, and the next copies are still free", async () => {
    const db = await bpmnTestDb();
    const name = `${"a".repeat(71)}🧾${"b".repeat(7)}`;
    const copy = await copyName(db, name);
    expect(copy).toBe(`${"a".repeat(71)} (copia)`);
    await addDiagram(db, "d1", copy);
    expect(await copyName(db, name)).toBe(`${"a".repeat(70)} (copia 2)`);
  });
});
