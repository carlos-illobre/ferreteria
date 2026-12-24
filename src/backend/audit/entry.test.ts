// One entry opened in Actividad (CU-21, RF-AU-19, RF-AU-05 to RF-AU-08, ADR-0050 §8 and §9): Quién, Qué, A quién o a
// qué, Cuándo, Dónde and Por qué in words; a personal field only that it changed, its value never sent.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { activityApp, entryOf, pageOf } from "./activityFixtures";

const fields = {
  name: "Vidriería Norte",
  description: "",
  logo: null,
  invoiceType: "B",
  cuit: null,
  canUseAccount: true,
};

describe("an entry (GET /api/audit/entry/:id)", () => {
  it("RF-AU-19: what changed, field by field in words: before → after, added, taken away", async () => {
    const app = await activityApp([
      {
        id: "a1",
        type: "product.markupSaved",
        group: "Productos",
        targets: [{ kind: "product", id: "p1", name: "Tornillo 6 mm" }],
        changes: [
          {
            table: "product",
            key: { id: "p1" },
            kind: "update",
            fields: {
              last_markup_e2: [5000, 10000],
              location: [null, "Pasillo 3"],
              stock_milli: [14000, null],
              search_text: ["a", "b"],
            },
            targets: [],
          },
        ],
      },
    ]);
    expect((await entryOf(app, "a1")).changes).toEqual([
      {
        record: "Producto Tornillo 6 mm",
        fields: [
          { name: "% de ganancia", before: "50 %", after: "100 %" },
          { name: "Ubicación", after: "Pasillo 3" },
          { name: "Stock", before: "14" },
        ],
      },
    ]);
  });

  it("RF-AU-14: a customer's name and CUIT say only that they changed, never what they were; the record is named by today's name", async () => {
    const app = await seededApp();
    const added = await app.request("/api/customers/add", postJson(fields));
    const { id } = (await added.json()) as { id: string };
    const changed = {
      ...fields,
      customerId: id,
      name: "Vidriería del Norte",
      invoiceType: "A",
      cuit: "20-11111111-2",
    };
    await app.request("/api/customers/save", postJson(changed));
    const [newest] = (await pageOf(app)).items;
    const response = await app.request(`/api/audit/entry/${newest?.id}`);
    const text = await response.text();
    expect(text).not.toContain(fields.name);
    expect(text).not.toContain("20-11111111-2");
    expect(JSON.parse(text)).toMatchObject({
      type: "customers.changed",
      changes: [
        {
          record: "Cliente Vidriería del Norte",
          fields: [
            { name: "Nombre", isHidden: true },
            { name: "Tipo de factura", before: "Factura B", after: "Factura A" },
            { name: "CUIT", isHidden: true },
          ],
        },
      ],
    });
  });

  it("RF-AU-05, RF-AU-06 to RF-AU-08: the summary, the device's time, where and why, with who confirmed", async () => {
    const app = await activityApp([
      {
        id: "b1",
        type: "lists.imported",
        group: "Planillas",
        counts: { prices: 3000, newProducts: 12, odd: 2 },
        deviceAt: "2026-12-16T12:44:00.000Z",
        reasons: [
          {
            permission: "lists.import",
            name: "Listas de precios",
            grantedBy: [{ roleId: "r1", roleName: "Encargado" }],
            confirmation: { method: "fingerprint", at: "2026-12-16T11:51:00.000Z" },
          },
          {
            permission: "x",
            name: "Otro",
            grantedBy: [],
            confirmation: { method: "other", at: "2026-12-16T11:52:00.000Z" },
          },
        ],
      },
    ]);
    expect(await entryOf(app, "b1")).toMatchObject({
      summary: ["3.000 precios cambiados", "12 productos nuevos", "2 odd"],
      serverAt: "Miércoles 16/12/2026, 09:58:00",
      deviceAt: "Miércoles 16/12/2026, 09:44:00",
      where: { device: "Celular", screen: "Planillas", session: "7F3A21C9", ip: "192.0.2.41" },
      reasons: [
        { permission: "Listas de precios", roles: ["Encargado"], confirmation: "Con la huella, a las 08:51" },
        { permission: "Otro", roles: [], confirmation: "Confirmó, a las 08:52" },
      ],
    });
  });

  it("RF-AU-19: what was not done says why, in words when the screen has them", async () => {
    const app = await activityApp([
      { id: "c1", outcome: "rejected", code: "sale_changed" },
      { id: "c2", outcome: "rejected", code: "made_up" },
    ]);
    expect((await entryOf(app, "c1")).refusal).toBe("Otra persona cambió la venta mientras tanto.");
    expect(await entryOf(app, "c2")).not.toHaveProperty("refusal");
  });

  it("RF-AU-19: a change without detail, of a table or a kind it does not know, by someone no longer there", async () => {
    const app = await activityApp([
      {
        id: "d1",
        user: "gone",
        targets: [{ kind: "thing", id: "t1", name: "Algo" }],
        changes: [
          { table: "made_up", key: null, kind: "unknown", fields: {}, targets: [] },
          { table: "made_up", key: { id: "t1" }, kind: "update", fields: { note: ["a", "b"] }, targets: [] },
        ],
      },
    ]);
    await app.db
      .updateTable("audit_entry")
      .set({ device: null, ip: null, session_ref: null })
      .where("id", "=", "d1")
      .execute();
    expect(await entryOf(app, "d1")).toMatchObject({
      who: { name: "Alguien", email: "" },
      shown: [{ kind: "thing", kindName: "thing", nameThen: "Algo", nameNow: "Algo" }],
      changes: [
        { record: "made_up", fields: [] },
        { record: "made_up Algo", fields: [{ name: "note", before: "a", after: "b" }] },
      ],
      where: { device: "Sin dispositivo", session: "", ip: "—" },
    });
  });
});
