// RF-AU-19 (S4 UI-18): an entry opened says each thing once and in words: the screen without «Pantalla» twice, a
// record without its kind twice («Venta 0187», not «Venta venta 0187»), no id where a person is meant (who opened the
// cash is who acted: «Quién»), and no record with nothing under it (giving a role: the phrase says it).
import { describe, expect, it } from "vitest";
import { activityApp, entryOf } from "./activityFixtures";

describe("the words of an entry", () => {
  it("S4 UI-18: the screen once; a record named once; no ids of people; no empty record", async () => {
    const app = await activityApp([
      {
        id: "w1",
        type: "sales.cashOpened",
        group: "Ventas del día y caja",
        targets: [{ kind: "cashRegister", id: "2026-12-16", name: "caja del 16/12" }],
        changes: [
          {
            table: "cash_register",
            key: { day: "2026-12-16" },
            kind: "insert",
            fields: {
              opened_by: [null, "00000000-0000-7000-8000-000000000001"],
              change_cents: [null, 500000],
            },
            targets: [],
          },
          {
            table: "user_role",
            key: { user_id: "u2", role_id: "r1" },
            kind: "insert",
            fields: { user_id: [null, "u2"], role_id: [null, "r1"] },
            targets: [],
          },
        ],
      },
    ]);
    const entry = await entryOf(app, "w1");
    expect(entry.where.screen).toBe("Ventas del día y caja");
    expect(entry.changes).toEqual([
      { record: "Caja del 16/12", fields: [{ name: "Cambio", after: "$ 5.000" }] },
    ]);
  });
});
