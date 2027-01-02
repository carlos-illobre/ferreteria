// The list of Actividad against the real server (CU-21, RF-AU-19, RF-AU-04; ADR-0050 §1.2, §8 and §9): newest first,
// 50 at a time, each filter, who acted and whom or what in words, and what the filters offer.
import { describe, expect, it } from "vitest";
import { commonIds } from "@backend/db/seed/commonIds";
import { activityApp, idsOf, pageOf } from "./activityFixtures";

const sale = (id: string, extra = {}) => ({
  id,
  targets: [{ kind: "sale", id: `s-${id}`, name: `venta ${id}` }],
  ...extra,
});

describe("the list (GET /api/audit/entries)", () => {
  it("RF-AU-19: newest first, with who acted (name and email of today), its time and its day", async () => {
    const app = await activityApp([
      sale("a1", { at: "2026-12-15T21:02:00.000Z" }),
      sale("a2", { at: "2026-12-16T12:58:00.000Z" }),
    ]);
    await app.db
      .updateTable("authorized_user")
      .set({ name: "Usuario de prueba" })
      .where("id", "=", app.userId)
      .execute();
    const page = await pageOf(app);
    expect(page).toMatchObject({
      hasMore: false,
      items: [
        {
          id: "a2",
          when: "09:58",
          day: "Hoy",
          who: { name: "Usuario de prueba", email: "user@example.com" },
        },
        { id: "a1", when: "18:02", day: "Ayer", type: "sell.charged" },
      ],
    });
    expect([page.choices, page.notices]).toEqual([undefined, undefined]);
  });

  it("RF-AU-19: with no activity yet, an empty page", async () => {
    expect(await pageOf(await activityApp())).toEqual({ items: [], hasMore: false });
  });

  it("RF-AU-19: 50 at a time; the next page starts before the last seq", async () => {
    const app = await activityApp(
      Array.from({ length: 52 }, (_, n) => sale(`e${String(n).padStart(2, "0")}`)),
    );
    const first = await pageOf(app);
    expect([first.items.length, first.hasMore]).toEqual([50, true]);
    const next = await pageOf(app, `?before=${first.items.at(-1)?.seq}`);
    expect([idsOf(next), next.hasMore]).toEqual([["e01", "e00"], false]);
  });

  it.each([
    ["doneBy=other", ["b1"]],
    ["doneToKind=role&doneToId=r9", ["b2"]],
    ["type=roles.saved", ["b2"]],
    ["group=Roles", ["b2"]],
    ["outcome=rejected", ["b3"]],
    ["from=2026-12-16T03:00:00.000Z&to=2026-12-17T03:00:00.000Z", ["b3", "b2"]],
  ])("RF-AU-19: filtered by %s", async (query, ids) => {
    const app = await activityApp([
      { id: "b1", user: "other", at: "2026-12-15T12:00:00.000Z" },
      {
        id: "b2",
        type: "roles.saved",
        group: "Roles",
        targets: [{ kind: "role", id: "r9", name: "Cajero" }],
        at: "2026-12-16T12:00:00.000Z",
      },
      { id: "b3", outcome: "rejected", code: "sale_changed", at: "2026-12-16T13:00:00.000Z" },
    ]);
    expect(idsOf(await pageOf(app, `?${query}`))).toEqual(ids);
  });

  it("RF-AU-19: a filter that is not one answers 400", async () => {
    const app = await activityApp();
    expect((await app.request("/api/audit/entries?outcome=maybe")).status).toBe(400);
    expect((await app.request(`/api/audit/entries?type=${"x".repeat(101)}`)).status).toBe(400);
  });

  it("RF-AU-19: «(hoy: …)» for a renamed role; a customer only by today's name, «borrado» when it is gone", async () => {
    const app = await activityApp([
      {
        id: "c1",
        targets: [
          { kind: "role", id: "r1", name: "Cajero" },
          { kind: "customer", id: "k1", name: null },
          { kind: "customer", id: "k9", name: null },
          { kind: "sale", id: "s1", name: "venta 0187" },
        ],
      },
    ]);
    const at = "2026-12-16T15:00:00.000Z";
    await app.db
      .insertInto("role")
      .values({
        id: "r1",
        name: "Mostrador",
        name_key: "mostrador x",
        description: "",
        version: 1,
        created_at: at,
      })
      .execute();
    await app.db
      .insertInto("customer")
      .values({
        id: "k1",
        name: "Plomería Ruiz",
        description: "",
        logo_hash: null,
        invoice_type: "B",
        cuit: null,
        can_use_account: 1,
        blocked_at: null,
        created_at: at,
      })
      .execute();
    const [item] = (await pageOf(app)).items;
    expect(item?.shown).toEqual([
      { kind: "customer", id: "k1", kindName: "Cliente", nameThen: null, nameNow: "Plomería Ruiz" },
      { kind: "customer", id: "k9", kindName: "Cliente", nameThen: null, nameNow: null },
      { kind: "role", id: "r1", kindName: "Rol", nameThen: "Cajero", nameNow: "Mostrador" },
      { kind: "sale", id: "s1", kindName: "Venta", nameThen: "venta 0187", nameNow: "venta 0187" },
    ]);
  });

  it("RF-AU-19: the screen's first page also brings today, who acted and what was touched", async () => {
    const other = commonIds.users[1] as string;
    const app = await activityApp([
      { ...sale("d1"), id: "d0" },
      sale("d1"),
      sale("d2"),
      { id: "d3", user: other },
    ]);
    await app.db.updateTable("authorized_user").set({ name: "Ana" }).where("id", "=", other).execute();
    const { choices } = await pageOf(app, "?choices=1");
    expect(choices).toMatchObject({
      today: "2026-12-16",
      people: [
        { id: other, name: "Ana", email: "usuario2@ejemplo.com" },
        { id: app.userId, email: "user@example.com" },
      ],
      targets: [
        { kind: "sale", id: "s-d2", kindName: "Venta" },
        { kind: "sale", id: "s-d1" },
      ],
    });
  });
});
