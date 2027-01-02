// RF-LP-22 ADR-0067 §5: a sheet only one program could open, or that the two read in another way, waits and says why; nothing of it is imported, and
// once the second program is there it goes on.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as others from "../otherReader/otherReading";
import type { OtherReading } from "../otherReader/otherReading";
import { started } from "../onStartFixtures";
import type { ShippedRecipe } from "../shippedRecipes";
import { listsApp, postJson, sheetOf, testRecipe, type ListsApp, type TestRow } from "../testLists";
import { pathNow, pathOf } from "./pathFixtures";
import { uncheckedStep } from "./uncheckedSteps";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => void shippedRecipes.push(testRecipe("erpa", "ERPA")));
afterEach(() => {
  shippedRecipes.splice(0);
  vi.restoreAllMocks();
});

const rows: TestRow[] = [
  ["L1", "Llave", 100],
  ["L2", "Pinza", 200],
];
const prices = ({ db }: ListsApp) =>
  db.selectFrom("product").select(["code", "list_price_e4"]).orderBy("code").execute();
const real = others.otherReading;
const saying = (change: (reading: OtherReading) => OtherReading) =>
  vi.spyOn(others, "otherReading").mockImplementation(async (bytes, kind) => change(await real(bytes, kind)));

describe("without the two programs (RF-LP-22)", { timeout: 60_000 }, () => {
  it("RF-LP-22: a server without Python imports nothing and asks nothing; the next start, with it, goes on by itself", async () => {
    const spy = saying(() => ({ kind: "failed", why: "noPython" }));
    const app = await listsApp();
    const { sheetId, step } = pathOf(await app.importSheet(sheetOf("erpa", rows)));
    expect(step).toMatchObject({ kind: "failed", why: expect.stringContaining("falta el segundo programa") });
    expect(await prices(app)).toEqual([]);
    spy.mockRestore();
    await started(app);
    expect((await pathNow(app, sheetId)).step.kind).toBe("question");
  });

  it("RF-LP-22: two that read another price: it says where, and what each one read; «Probar otra vez» reads it again", async () => {
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", rows));
    const before = await prices(app);
    app.setNow("2026-12-17T15:00:00.000Z");
    const spy = saying((reading) =>
      reading.kind === "read" ? { kind: "read", text: reading.text.replace('"211"', '"2110"') } : reading,
    );
    const next: TestRow[] = [
      ["L1", "Llave", 105],
      ["L2", "Pinza", 211],
    ];
    const { sheetId, step } = pathOf(await app.importSheet(sheetOf("erpa", next)));
    expect(step).toMatchObject({
      why: expect.stringMatching(
        /en un lugar\. El primero: hoja «Sheet1», fila 3, columna C: uno lee «211» y el otro «2110»/,
      ),
      advice: expect.stringContaining("No se cambió ningún precio"),
    });
    expect(await prices(app)).toEqual(before);
    spy.mockRestore();
    const redo = await app.request("/api/lists/decide", postJson({ sheetId, decision: "redo" }));
    expect(redo.status).toBe(200);
  });
});

it("RF-LP-22: each reason in plain words; a trial is no reading", () => {
  const whyOf = (check: Parameters<typeof uncheckedStep>[0]): string => JSON.stringify(uncheckedStep(check));
  expect(whyOf({ kind: "failed", why: "protected" })).toContain("tiene contraseña");
  expect(whyOf({ kind: "failed", why: "tooMuch" })).toContain("demasiado grande");
  expect(whyOf({ kind: "failed", why: "unsupported" })).toContain("no pudo abrir esta");
  const first = { tab: "Lista", row: null, column: 27, one: null, other: "escondida" };
  expect(whyOf({ kind: "differ", count: 3, first })).toContain(
    "3 lugares. El primero: hoja «Lista», columna AB: uno lee nada",
  );
  expect(whyOf({ kind: "differ", count: 1, first: { ...first, column: null } })).toContain(
    "hoja «Lista»: uno",
  );
  expect(uncheckedStep({ kind: "same" })).toBeNull();
  expect(() => uncheckedStep({ kind: "trial" })).toThrow();
});
