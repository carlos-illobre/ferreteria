// The lines of a delivery note without the supplier's code, against the real server (CU-13 step 2, RF-CO-10, RF-CO-07; ADR-0034 §4).
import { afterEach, expect, it, vi } from "vitest";
import { reader } from "@backend/reading/reader";
import { inventedDocuments } from "@backend/reading/mocks/inventedDocuments";
import type { DeliveryNoteReading } from "@shared/receive/deliveryNoteReadingSchema";
import { receiveApp, receiveIds } from "./receiveFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

const readWith = (change: Partial<DeliveryNoteReading>): void => {
  vi.spyOn(reader, "read").mockResolvedValueOnce({
    output: { ...inventedDocuments.deliveryNote, ...change },
    costUsdE6: 1000,
  });
};

it("RF-CO-10 RF-CO-07: with no code, the one like it comes to be checked, with what its order awaits", async () => {
  readWith({
    lines: [
      { code: null, text: "TORN. AUTOPERF 8X1", quantity: 2, price: 4500 },
      { code: null, text: "CINTA AISL. 20 M", quantity: 1, price: 1 },
    ],
  });
  const app = await receiveApp();
  await app.db
    .updateTable("product")
    .set({ brand: "Fixnova", code: null })
    .where("id", "=", receiveIds.screws)
    .execute();
  const [line, tape] = (await app.readNote()).document.lines;
  expect(line).toMatchObject({ productId: receiveIds.screws, match: "likely", orderedQuantity: 3 });
  expect(tape?.options).toMatchObject([{ productId: receiveIds.tape, brand: "", code: "1002" }]);
  expect(line?.options).toEqual([
    {
      ...{
        productId: receiveIds.screws,
        name: "Tornillo autoperforante 8x1 (x100)",
        brand: "Fixnova",
        code: "",
      },
      ...{ shortName: "tornillo", isFeminine: false, unitsPerPack: 1, isDiscontinued: false },
      ...{ orderedQuantity: 3, orderPrice: 4500, orderPriceBefore: 5000 },
    },
  ]);
});
