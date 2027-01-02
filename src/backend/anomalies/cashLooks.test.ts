// How the anomalies of a cash register that moved by itself show (CU-03, RF-AN-03, RF-VE-09, RF-VE-13); with a sale that did it:
// sell/cashAlone.test.ts.
import { describe, expect, it } from "vitest";
import { lookOf, storedLookOf } from "./anomaliesFixtures";

describe("the anomalies of a cash register that moved by itself", () => {
  it("RF-VE-09: closed on a day without sales, it says so", async () => {
    const shown = await lookOf("cashAutoClosed", "Caja del 14/12", {
      ...{ day: "2026-12-14", sale: { id: "s1", at: "2026-12-15T12:12:00.000Z", total: 2000 } },
      ...{ closedAt: "2026-12-14T11:30:00.000Z", hasSale: false, expected: [] },
    });
    expect(shown?.detail).toMatchObject({
      facts: [
        ["Se cerró", "Sin ventas · lun\u00a014/12\u00a008:30"],
        ["Tendría que haber", "$ 0"],
        ["La cerró la venta", "mar\u00a015/12\u00a009:12 · $ 2.000"],
      ],
    });
  });

  it.each([
    ["cashAutoOpened", "La caja se abrió sola"],
    ["cashAutoClosed", "La caja se cerró sola, sin contar"],
  ] as const)("RF-AN-01: %s with other data shows its title", async (type, title) => {
    expect(await storedLookOf(type, "Algo", null)).toMatchObject({
      ...{ title, what: "Algo", detail: null, fix: "Marcar revisada", origin: "/sales" },
    });
  });
});
