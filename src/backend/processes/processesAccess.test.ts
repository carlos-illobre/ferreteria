// Who may do what in Procesos (CU-22 RF-PN-12, RF-PN-08, ADR-0047 §3 and §4, ADR-0051 §4 and §7): the three
// permissions as permisos.md says, none in the Administrador role; whoever only sees does not change, whoever changes
// does not delete; and «otra persona cambió un diagrama» reaches only whoever may see Procesos.
import { afterEach, describe, expect, it, vi } from "vitest";
import { accessSetup } from "@backend/app/access";
import { events } from "@backend/app/events";
import { addSession, eventText, openChannel } from "@backend/app/eventsFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { createDiagramNamed, drawing, saveXml } from "./processesFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

const presence = eventText("presence", { isPhoneConnected: false, isComputerConnected: true });

describe("Procesos and its permissions", () => {
  it("RF-PN-12: three permissions, none exclusive nor asking to confirm, none in the Administrador role", () => {
    const ids = ["processes.view", "processes.edit", "processes.delete"];
    expect(
      permissionCatalog.permissions.filter(({ group }) => group === "Procesos").map(({ id }) => id),
    ).toEqual(ids);
    for (const id of ids) {
      expect(permissionCatalog.exclusive.has(id)).toBe(false);
      expect(permissionCatalog.confirm.has(id)).toBe(false);
    }
    expect(accessSetup.fixedRoles.flatMap(({ initialPermissions }) => initialPermissions)).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^processes\./)]),
    );
  });

  it("RF-PN-12: whoever only sees reads but does not change (403)", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await holdOnly(app, ["processes.view"]);
    expect((await app.request("/api/processes/list")).status).toBe(200);
    expect((await app.request(`/api/processes/diagram/${id}`)).status).toBe(200);
    const saved = await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    expect([saved.status, await saved.json()]).toEqual([
      403,
      {
        code: "no_permission",
        message: "This needs a permission you do not have.",
        permission: "processes.edit",
      },
    ]);
  });

  it("RF-PN-12: whoever changes does not delete (403)", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await holdOnly(app, ["processes.view", "processes.edit"]);
    expect((await saveXml(app, { id, version: 1 }, { body: drawing(1) })).status).toBe(200);
    const deleted = await app.request(
      "/api/processes/delete",
      postJson({ id, version: 2, read: { name: "Venta", description: "" } }),
    );
    expect([deleted.status, ((await deleted.json()) as { permission: string }).permission]).toEqual([
      403,
      "processes.delete",
    ]);
  });

  it("RF-PN-08, ADR-0047 §4: each write tells processesChanged to whoever may see Procesos, after it commits, with who", async () => {
    const app = await testApp();
    await app.db.updateTable("authorized_user").set({ name: "Usuario de prueba" }).execute();
    await app.db
      .insertInto("authorized_user")
      .values({ id: "other", email: "usuario2@ejemplo.com", created_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    await holdOnly(app, ["sell.charge"], "other");
    const mine = await openChannel(app);
    const theirs = await openChannel(app, await addSession(app, "computer", "other"));
    expect([await mine.next(), await theirs.next()]).toEqual([presence, presence]);
    const sent = vi.spyOn(events, "sendAll");
    const { id } = await createDiagramNamed(app, "Venta");
    const by = "Usuario de prueba";
    expect(await mine.next()).toBe(eventText("processesChanged", { id, by }));
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    expect(await mine.next()).toBe(eventText("processesChanged", { id, by }));
    await events.send("other", "presence", { isPhoneConnected: false, isComputerConnected: true });
    expect(await theirs.next()).toBe(presence);
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    expect(sent.mock.calls).toEqual([
      ["processesChanged", { id, by }],
      ["processesChanged", { id, by }],
    ]);
    await Promise.all([mine.close(), theirs.close()]);
  });
});
