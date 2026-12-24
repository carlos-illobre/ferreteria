// POST /api/processes/save when someone else saved first (CU-22 RF-PN-08, ADR-0051 §4): 409 and «Guardar el mío como
// copia»; the same Idempotency-Key; and bpmn.checkMs (RNF-20).
import { describe, expect, it, vi } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import { createDiagramNamed, drawing, saveXml } from "./processesFixtures";

const storedXml = async (app: Awaited<ReturnType<typeof testApp>>, id: string): Promise<string> =>
  (await app.db.selectFrom("bpmn_diagram").select("xml").where("id", "=", id).executeTakeFirstOrThrow()).xml;

describe("saving over someone else's save", () => {
  it("RF-PN-08: over a version someone else saved meanwhile, 409 diagram_changed and nothing changes", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    const response = await saveXml(app, { id, version: 1 }, { body: drawing(3) });
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
      409,
      "diagram_changed",
    ]);
    expect(await storedXml(app, id)).toBe(drawing(1));
  });

  it("RF-PN-08: «Guardar el mío como copia» makes «<nombre> (copia)» at version 1 with the drawing, then «(copia 2)»", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const first = await (await saveXml(app, { copyOf: id }, { body: drawing(3) })).json();
    expect(first).toEqual({ id: expect.any(String), version: 1, name: "Venta (copia)", notices: [] });
    const { id: copy } = first as { id: string };
    expect(await storedXml(app, copy)).toBe(drawing(3));
    expect(await app.db.selectFrom("bpmn_diagram_version").selectAll().execute()).toEqual([]);
    const second = await (await saveXml(app, { copyOf: id }, { body: drawing(1) })).json();
    expect(second).toMatchObject({ version: 1, name: "Venta (copia 2)" });
  });

  it("RF-PN-08: a copy of a diagram that is not there, without the name on screen, 404 diagram_not_found", async () => {
    const app = await testApp();
    expect((await saveXml(app, { copyOf: "nope" }, { body: drawing(1) })).status).toBe(404);
  });

  it("S6 SRV-10 RF-PN-08: deleted meanwhile, «Guardar el mío como copia» still saves it, with the name and description on screen", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await app.request(
      "/api/processes/delete",
      postJson({ id, version: 1, read: { name: "Venta", description: "" } }),
    );
    const asked = { copyOf: id, name: "Venta", description: "Del mostrador" };
    const saved = await saveXml(app, asked, { body: drawing(2) });
    expect(await saved.json()).toMatchObject({ version: 1, name: "Venta (copia)" });
    const { description } = await app.db
      .selectFrom("bpmn_diagram")
      .select("description")
      .executeTakeFirstOrThrow();
    expect(description).toBe("Del mostrador");
    const tooLong = await saveXml(app, { ...asked, name: "x".repeat(81) }, { body: drawing(2) });
    expect(tooLong.status).toBe(400);
  });

  it("ADR-0028 §6: the same Idempotency-Key answers the first save again and saves once", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const headers = { "Idempotency-Key": crypto.randomUUID() };
    const first = await (await saveXml(app, { id, version: 1 }, { body: drawing(1), headers })).json();
    const again = await (await saveXml(app, { id, version: 1 }, { body: drawing(1), headers })).json();
    expect(again).toEqual(first);
    const { version } = await app.db.selectFrom("bpmn_diagram").select("version").executeTakeFirstOrThrow();
    expect(version).toBe(2);
  });

  it("RNF-20: bpmn.checkMs records what each save's read, check and write took", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(5) });
    await saveXml(app, { copyOf: id }, { body: drawing(5) });
    app.setNow("2026-12-16T16:00:00.000Z");
    await app.request("/api/processes/list");
    await vi.waitFor(async () =>
      expect(
        await app.db.selectFrom("metric_hour").select("count").where("name", "=", "bpmn.checkMs").execute(),
      ).toEqual([{ count: 2 }]),
    );
  });

  it("S6 SRV-3 RNF-20: a file refused counts in bpmn.checkMs too", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const refused = await saveXml(app, { id, version: 1 }, { body: '<?xml version="1.0"?><a/>' });
    expect(refused.status).toBe(400);
    app.setNow("2026-12-16T16:00:00.000Z");
    await app.request("/api/processes/list");
    await vi.waitFor(async () =>
      expect(
        await app.db.selectFrom("metric_hour").select("count").where("name", "=", "bpmn.checkMs").execute(),
      ).toEqual([{ count: 1 }]),
    );
  });
});
