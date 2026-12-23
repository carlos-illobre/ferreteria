// What Procesos reads (CU-22 RF-PN-01, RF-PN-07, ADR-0051 §4): the list, a diagram, its versions and one of them,
// with who changed each and when.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { createDiagramNamed, drawing, saveXml } from "./processesFixtures";

const named = async (app: TestApp, name: string | null): Promise<void> => {
  await app.db.updateTable("authorized_user").set({ name }).where("id", "=", app.userId).execute();
};

const json = async (app: TestApp, path: string): Promise<unknown> => (await app.request(path)).json();

describe("Procesos' reads", () => {
  it("RF-PN-01: with no diagram the list is empty", async () => {
    expect(await json(await testApp(), "/api/processes/list")).toEqual({ diagrams: [] });
  });

  it("RF-PN-01: the list by name, without XML, with who changed each diagram and when", async () => {
    const app = await testApp();
    await named(app, "Ana Pérez");
    await createDiagramNamed(app, "Venta");
    app.setNow("2026-12-17T15:30:00.000Z");
    await createDiagramNamed(app, "Recepción");
    expect(await json(app, "/api/processes/list")).toEqual({
      diagrams: [
        expect.objectContaining({
          name: "Recepción",
          version: 1,
          updatedBy: "Ana Pérez",
          updatedWhen: "Hoy, 12:30",
        }),
        {
          id: expect.any(String),
          name: "Venta",
          description: "",
          version: 1,
          xmlBytes: expect.any(Number),
          elements: 1,
          updatedBy: "Ana Pérez",
          updatedWhen: "Ayer, 12:00",
        },
      ],
    });
  });

  it("RF-PN-01: someone without a name (or only an email) is «Alguien», never the email", async () => {
    const app = await testApp();
    await named(app, "usuario1@ejemplo.com");
    const { id } = await createDiagramNamed(app, "Venta");
    expect(await json(app, `/api/processes/diagram/${id}`)).toMatchObject({
      diagram: { updatedBy: "Alguien" },
    });
    await app.db.updateTable("bpmn_diagram").set({ updated_by: "nobody" }).where("id", "=", id).execute();
    expect(await json(app, "/api/processes/list")).toMatchObject({ diagrams: [{ updatedBy: "Alguien" }] });
  });

  it("RF-PN-01, ADR-0023 §6: an account no longer authorized still says who changed it", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await app.db
      .insertInto("authorized_user")
      .values({
        id: "gone",
        email: "usuario2@ejemplo.com",
        name: "Ana Pérez",
        created_at: "2026-12-01T15:00:00.000Z",
        removed_at: "2026-12-16T15:00:00.000Z",
      })
      .execute();
    await app.db.updateTable("bpmn_diagram").set({ updated_by: "gone" }).where("id", "=", id).execute();
    const { diagrams } = (await (await app.request("/api/processes/list")).json()) as { diagrams: unknown[] };
    expect(diagrams).toEqual([expect.objectContaining({ updatedBy: "Ana Pérez" })]);
  });

  it("RF-PN-01: a diagram with its XML; one that is not there, 404 diagram_not_found", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const { diagram } = (await json(app, `/api/processes/diagram/${id}`)) as { diagram: { xml: string } };
    expect(diagram.xml).toMatch(/^<\?xml/);
    const missing = await app.request("/api/processes/diagram/nope");
    expect([missing.status, await missing.json()]).toEqual([
      404,
      { code: "diagram_not_found", message: "The diagram is not there." },
    ]);
  });

  it("RF-PN-07: the earlier versions, newest first, with who saved each and when, and one with its XML", async () => {
    const app = await testApp();
    await named(app, "Ana Pérez");
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    app.setNow("2026-12-16T16:00:00.000Z");
    await saveXml(app, { id, version: 2 }, { body: drawing(2) });
    expect(await json(app, `/api/processes/versions/${id}`)).toEqual({
      versions: [
        { version: 2, xmlBytes: expect.any(Number), savedBy: "Ana Pérez", savedWhen: "Hoy, 12:00" },
        { version: 1, xmlBytes: expect.any(Number), savedBy: "Ana Pérez", savedWhen: "Hoy, 12:00" },
      ],
    });
    expect(await json(app, `/api/processes/version/${id}/2`)).toEqual({
      version: {
        version: 2,
        xmlBytes: expect.any(Number),
        savedBy: "Ana Pérez",
        savedWhen: "Hoy, 12:00",
        xml: drawing(1),
      },
    });
  });

  it("RF-PN-07: a version that is not a number is refused; one not kept, 404", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    expect((await app.request(`/api/processes/version/${id}/uno`)).status).toBe(400);
    expect((await app.request(`/api/processes/version/${id}/9`)).status).toBe(404);
    expect((await app.request("/api/processes/versions/nope")).status).toBe(404);
  });

  it("RF-PN-01: a name too long or empty is refused (400 invalid_body)", async () => {
    const app = await testApp();
    for (const name of ["", "x".repeat(81)]) {
      const response = await app.request("/api/processes/create", postJson({ name, description: "" }));
      expect(response.status).toBe(400);
    }
  });
});
