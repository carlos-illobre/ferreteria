// What «Cobrar» says while lines have no price (RF-PR-03).
import { describe, expect, it } from "vitest";
import { pendingText, shortPendingText } from "./pendingText";

describe("pendingText", () => {
  it.each([
    [1, "Falta el precio de 1 producto", "Falta 1 precio"],
    [2, "Falta el precio de 2 productos", "Faltan 2 precios"],
  ])("RF-PR-03: %i line(s) without price", (count, long, short) => {
    expect([pendingText(count), shortPendingText(count)]).toEqual([long, short]);
  });
});
