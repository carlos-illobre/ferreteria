// S5 UI-1: the place of what the person does is the screen of the address, or the list it was opened from.
import { describe, expect, it, vi } from "vitest";
import { screenPlace } from "./screenPlace";

// The screens' table loads every screen (a page is needed): two of its rows are enough here.
vi.mock("./findScreen", () => ({
  findScreen: (path: string) =>
    ({ "/expenses": { id: "expenses" }, "/order/P-0045": { id: "order", parent: "orders" } })[path],
}));

describe("screenPlace", () => {
  it("S5 UI-1: a screen of the menu is itself; one opened from a list is that list; an unknown address, nowhere", () => {
    expect(screenPlace("/expenses")).toBe("expenses");
    expect(screenPlace("/order/P-0045")).toBe("orders");
    expect(screenPlace("/no-such-screen")).toBe("");
  });
});
