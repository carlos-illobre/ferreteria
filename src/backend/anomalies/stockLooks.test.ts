// How the anomalies of the stock show (CU-03, CU-08, CU-11, RF-IN-02, RF-IN-05, RF-CO-08).
import { describe, expect, it } from "vitest";
import { seededApp } from "@backend/app/seededApp";
import { addAnomaly, addProvisional, ids, lookOf, storedLookOf, type LookCase } from "./anomaliesFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";

const CABLE = "Cable unipolar 2,5 mm² celeste";
const counted = {
  kind: "count",
  title: "El conteo no coincide",
  fix: "Quedarse con lo contado",
  alt: "Volver a contar",
} as const;

const cases: LookCase[] = [
  {
    id: "RF-IN-02",
    type: "negativeStock",
    subject: CABLE,
    data: { productId: ids.cable, stockMilli: -2500 },
    look: {
      kind: "count",
      title: "Quedó stock en negativo",
      what: `${CABLE} · -2,5 m`,
      fix: "Marcar revisada",
      alt: "Ver el producto",
      origin: `/product/${ids.cable}`,
    },
  },
  {
    id: "RF-IN-02",
    type: "negativeStock",
    subject: "Producto borrado",
    data: { productId: "gone", stockMilli: -1000 },
    look: { what: "Producto borrado · -1 un.", origin: "/product/gone" },
  },
  {
    id: "RF-IN-05",
    type: "countDifference",
    subject: "Cemento",
    data: { productId: ids.contactCement, stockMilli: 9000, countedMilli: 7000 },
    look: {
      ...counted,
      origin: "/count",
      detail: {
        type: "compare",
        expected: ["Según el sistema", "9 un."],
        found: ["Contado", "7 un."],
        note: "Faltan 2. Puede ser una venta que no se cargó o una rotura.",
      },
    },
  },
  {
    id: "RF-IN-05",
    type: "countDifference",
    subject: "Cable",
    data: { productId: ids.cable, stockMilli: 80_000, countedMilli: 85_500 },
    look: {
      detail: {
        type: "compare",
        expected: ["Según el sistema", "80 m"],
        found: ["Contado", "85,5 m"],
        note: "Sobran 5,5 m. Puede ser una compra que no se cargó.",
      },
    },
  },
];

describe("the anomalies of the stock", () => {
  it("RF-VE-18: in the unit it was sold by then, whatever it is sold by now", async () => {
    const app = await seededApp();
    const then = { productId: ids.screw, stockMilli: -2500 };
    await addAnomaly(app, { type: "negativeStock", subject: "Kilos", data: { ...then, unit: "kg" } });
    await addAnomaly(app, { type: "negativeStock", subject: "Unidades", data: then });
    const now = { unit: "l" as const, unit_content_milli: 4000 };
    await app.db.updateTable("product").set(now).where("id", "=", ids.screw).execute();
    const shown = (await shownAnomalies(app)).map(({ what }) => what).sort();
    expect(shown).toEqual(["Kilos · -2,5 kg", "Unidades · -2,5 un."]);
  });

  it.each(cases)("$id: $type", async ({ type, subject, data, look }) => {
    expect(await lookOf(type, subject, data)).toMatchObject(look);
  });

  it.each(["negativeStock", "provisionalProduct"] as const)("RF-AN-01: %s with other data", async (type) => {
    expect(await storedLookOf(type, "Algo", null)).toMatchObject({
      what: "Algo",
      fix: "Marcar revisada",
      origin: "/catalog",
    });
  });

  it("RF-IN-05: a count difference with other data is still resolved by keeping what was counted", async () => {
    expect(await storedLookOf("countDifference", "Algo", null)).toMatchObject({ ...counted, detail: null });
  });

  it("RF-AN-02: a provisional product with a suggested one is linked in one tap, or another is chosen", async () => {
    const app = await seededApp();
    const productId = await addProvisional(app);
    const data = { productId, suggestedId: ids.screw, similarity: 92 };
    await addAnomaly(app, {
      type: "provisionalProduct",
      subject: "«Tarugo 8 mm con tope» · vendido 3 veces",
      data,
    });
    expect((await shownAnomalies(app))[0]).toMatchObject({
      kind: "provisional",
      title: "Producto provisorio para vincular",
      detail: {
        type: "match",
        name: 'Tornillo autoperforante 8 x 1/2" punta mecha',
        detail: "IXNOVA · 00TA812 · parecido al 92 %",
      },
      fix: "Vincular con el sugerido",
      alt: "Elegir otro",
      origin: "/catalog",
    });
  });

  it("RF-CO-08: without a suggested one, it is marked reviewed and opens the product", async () => {
    const app = await seededApp();
    const productId = await addProvisional(app);
    await addAnomaly(app, {
      type: "provisionalProduct",
      subject: "Tarugo",
      data: { productId, suggestedId: null, similarity: 0 },
    });
    expect((await shownAnomalies(app))[0]).toMatchObject({
      fix: "Marcar revisada",
      alt: "Ver el producto",
      origin: `/product/${productId}`,
    });
  });
});
