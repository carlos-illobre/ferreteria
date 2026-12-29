// How the anomalies of what was sold without internet show (CU-03, CU-25, RF-AN-03, RF-SC-15, RF-SC-16, RF-SC-18).
import { describe, expect, it } from "vitest";
import { lookOf, storedLookOf } from "./anomaliesFixtures";

const sales = { kind: "cash", alt: "Ver las ventas", origin: "/sales", fix: "Marcar revisada", what: "Algo" };

describe("the anomalies of what was sold without internet", () => {
  it.each([
    ["offlineForReview", { reviewId: "r", reasons: [] }, /^No se registró/],
    ["offlineLate", { day: "2026-12-16", isCashClosed: true }, /caja de ese día ya estaba cerrada/],
    ["offlineLate", { day: "2026-12-16", isCashClosed: false }, /en el día en que se hicieron/],
    ["offlineTime", { day: "2026-12-16" }, /puede no ser exacta/],
    ["offlineMissing", { missing: 2 }, /pero no llegaron/],
  ] as const)("RF-AN-03: %s %j", async (type, data, note) => {
    const look = { ...sales, detail: { type: "facts", note: expect.stringMatching(note), facts: [] } };
    expect(await storedLookOf(type, "Algo", data)).toMatchObject(look);
  });

  it("RF-SC-15: another total, side by side; with other data, only its title", async () => {
    const title = "Venta sin internet con otro total";
    expect(await lookOf("offlineTotal", "Algo", { charged: 900, expected: 1000 })).toMatchObject({
      ...{ ...sales, title },
      detail: { type: "compare", expected: ["Hoy sería", 1000], found: ["Se cobró", 900] },
    });
    expect(await storedLookOf("offlineTotal", "Algo", null)).toMatchObject({ ...sales, title, detail: null });
  });
});
