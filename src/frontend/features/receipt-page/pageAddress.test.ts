// @vitest-environment happy-dom
// RF-RS-70 ADR-0063: what the address asks for, taken out of it at once.
import { expect, it } from "vitest";
import { pageAddress } from "./pageAddress";

it.each([
  ["#0a1b", { kind: "open", token: "0a1b" }],
  ["#vincular=xYz_-1", { kind: "link", code: "xYz_-1" }],
  ["", null],
])("RF-RS-70: with «%s» it asks for %j, and the address keeps nothing", (hash, asked) => {
  history.replaceState(null, "", `/recibo${hash}`);
  expect(pageAddress.take()).toEqual(asked);
  expect(location.href).not.toContain("#");
  expect(pageAddress.take()).toBeNull();
});
