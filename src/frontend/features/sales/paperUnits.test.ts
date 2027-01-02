// CU-10 RF-VE-18 RF-VE-05: each paper line in the unit it was shown with, whatever the product is sold by when it is saved; and a price that
// looks like the one of the whole bag.
import { afterEach, describe, expect, it } from "vitest";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import { unitPatch } from "@shared/sell/unitPatch";
import { createPaper, type Paper, readSale } from "./createPaper";
import { pickProduct, setLine, takeAsListed, typeProduct } from "./paperActions";
import { paperToSave } from "./paperToSave";
import { brush } from "./paperTestReading";
import { wholeOf } from "./wholeOf";

const kilos = { unit: "kg" as const, content: 25 };
const rows = deviceRows.value;
const bag = {
  ...(mockRows[0] as (typeof mockRows)[number]),
  ...{ id: "bag", name: "Cal", listPrice: 50_000, lastOrderDiscount: null, lastMarkup: 100 },
};
const inKilos = { ...bag, ...unitPatch(bag, kilos) };

afterEach(() => void (deviceRows.value = rows));

const withLine = (product: typeof bag, price: string): { paper: Paper; ids: [number, number] } => {
  const paper = createPaper("2026-12-10");
  const [sale] = paper.sales.value;
  const ids: [number, number] = [Number(sale?.id), Number(sale?.lines[0]?.id)];
  pickProduct(paper, ids, product);
  setLine(paper, ids, { quantity: "2", price });
  return { paper, ids };
};
const lineOf = (paper: Paper) => paper.sales.value[0]?.lines[0];
const saved = (paper: Paper) => paperToSave(paper).sales[0]?.lines[0];

describe("the unit of a paper line", () => {
  it("RF-VE-18: 2 bags written before it was sold by the kilo are saved as 2 bags", () => {
    const { paper } = withLine(bag, "121000");
    deviceRows.value = [inKilos];
    expect(saved(paper)).toMatchObject({ quantity: 2, unit: null });
  });

  it("RF-VE-18: and 2 kg written before it went back to units, as kilos; another product, in its own", () => {
    const { paper, ids } = withLine(inKilos, "4840");
    deviceRows.value = [bag];
    expect(saved(paper)).toMatchObject({ quantity: 2, unit: "kg" });
    typeProduct(paper, ids, "cal");
    expect(lineOf(paper)).toMatchObject({ unit: null, content: null });
  });

  it("RF-VE-16: one read from the page, in the unit the server linked it with", () => {
    const [line] = readSale({ ...brush, ...kilos }, "B").lines;
    expect(line).toMatchObject(kilos);
    expect(readSale(brush, "B").lines[0]).toMatchObject({ unit: null, content: null });
  });
});

describe("a price that looks like the one of the whole", () => {
  it.each([
    ["the price of the bag", "121000", 25],
    ["near it", "110.000", 25],
    ["the price of the kilo", "4840", null],
    ["far from both", "20000", null],
    ["none yet", "", null],
  ])("RF-VE-18: %s", (_what, price, whole) => {
    deviceRows.value = [inKilos];
    const { paper } = withLine(inKilos, price);
    expect(wholeOf(lineOf(paper) as NonNullable<ReturnType<typeof lineOf>>)?.content ?? null).toBe(whole);
  });

  it("taken as the 25 kg: 2 of them at their price, and back", () => {
    deviceRows.value = [inKilos];
    const { paper, ids } = withLine(inKilos, "121000");
    takeAsListed(paper, ids);
    expect(saved(paper)).toMatchObject({ quantity: 2, price: 121_000, unit: null });
    expect(wholeOf(lineOf(paper) as NonNullable<ReturnType<typeof lineOf>>)).toBeNull();
  });

  it("nothing of a product the device does not have, nor of one never converted", () => {
    deviceRows.value = [];
    const { paper } = withLine(inKilos, "121000");
    expect(wholeOf(lineOf(paper) as NonNullable<ReturnType<typeof lineOf>>)).toBeNull();
    deviceRows.value = [{ ...inKilos, lastMarkup: null }];
    expect(wholeOf(lineOf(paper) as NonNullable<ReturnType<typeof lineOf>>)?.content).toBe(25);
  });
});
