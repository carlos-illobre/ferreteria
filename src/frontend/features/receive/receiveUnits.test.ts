// RF-VE-18, RF-IN-09, CU-13: what each line adds to the stock of a product sold by the kilo, in words, and the unit a line gets from its product.
import { expect, it } from "vitest";
import type { ReceivedLine } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import { lineNote } from "./lineTexts";
import { addedText, totalText } from "./receiveTexts";
import { addManualLine } from "./manualReceive";
import type { Receive } from "./createReceive";
import { signal } from "@preact/signals";

const line = (change: Partial<ReceivedLine>): ReceivedLine => ({
  ...{ productId: "p", shortName: "cal", isFeminine: true, unitsPerPack: 1, orderedQuantity: null },
  ...{ orderPrice: null, readText: "Cal", provisionalName: null, quantity: 2, price: 50_000 },
  ...{ match: null, options: [] },
  ...change,
});
const bags = line({ unit: "kg", content: 25 });

it("RF-VE-18: «2 × 25 kg = 50 kg al stock»; in boxes of 4 bags, all of them", () => {
  expect(lineNote(bags, null)).toBe("2 × 25 kg = 50 kg al stock");
  expect(lineNote({ ...bags, unitsPerPack: 4 }, null)).toBe("2 × 4 × 25 kg = 200 kg al stock");
});

it("RF-VE-18: the units and the kilos apart", () => {
  expect(addedText([bags])).toBe("50 kg");
  expect(addedText([bags, line({ quantity: 3 })], "unidades")).toBe("3 unidades y 50 kg");
  expect(addedText([line({ quantity: 0 })])).toBe("0 un.");
  expect(totalText([bags])).toBe("1 renglón · 50 kg · $ 100.000");
});

it("RF-VE-18 RF-GE-09: by hand, the price is of the bag and the stock, of its kilos", () => {
  const receive = { lines: signal([]) } as unknown as Receive;
  const product = { id: "p", name: "Cal", listPrice: 2000, listedPrice: 50_000, unit: "kg", content: 25 };
  addManualLine(receive, product as Product);
  expect(receive.lines.value).toMatchObject([{ price: 50_000, unit: "kg", content: 25, quantity: 1 }]);
});
