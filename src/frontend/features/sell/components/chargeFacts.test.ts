// RF-VE-15: what the window that asks before charging says of the sale.
import { expect, it, vi } from "vitest";
import { lineOf, loadedSell } from "../sellTestStore";
import { chargeFacts } from "./chargeFacts";

vi.mock("../mocks/api", { spy: true });

it("RF-VE-15: how many products and units it has, and the quantity of each product that has more than one", async () => {
  const store = await loadedSell();
  const { name } = store.productOf(lineOf(store, "p7"));
  // 1 + 2 + 3 units; the 12,5 m are no units.
  expect(chargeFacts(store).slice(3, 5)).toEqual([
    ["Lleva", "4 productos · 6 unidades"],
    [name, "12,5 m"],
  ]);
  expect(chargeFacts(store)).toHaveLength(7);
});

it("RF-VE-15: one of each: only how many products, and whose sale it is", async () => {
  const store = await loadedSell();
  store.lines.value = [{ ...lineOf(store, "p3"), quantity: 1 }];
  const customer = store.data.customers[0];
  if (customer) store.customer.value = customer;
  expect(chargeFacts(store).slice(2)).toEqual([
    ["Cliente", customer?.name],
    ["Lleva", "1 producto"],
  ]);
});
