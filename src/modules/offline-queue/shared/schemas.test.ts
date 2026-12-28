// ADR-0060 §5 (RF-SC-22, RNF-30): what may arrive, bounded.
import { expect, it } from "vitest";
import * as v from "valibot";
import { operationSchema } from "./operationSchema";
import { sealedEntrySchema } from "./sealedEntrySchema";

const entry = { keyId: "k-1", position: 1, iv: "A".repeat(16), sealed: "AAAA" };
const instant = "2026-12-28T13:40:00.000Z";
const operation = {
  id: "0193d000-0000-7000-8000-000000000001",
  kind: "sale",
  version: 1,
  doneAt: { time: instant, isSure: true, clock: instant },
  data: { any: "thing" },
};

it("RNF-30: an entry has a key, a place, a vector and a sealed text, each with its limit", () => {
  expect(v.is(sealedEntrySchema, entry)).toBe(true);
  for (const wrong of [
    { keyId: "../x" },
    { position: 0 },
    { position: 1.5 },
    { iv: "short" },
    { sealed: "" },
    { sealed: "A".repeat(95_001) },
  ])
    expect(v.is(sealedEntrySchema, { ...entry, ...wrong })).toBe(false);
});

it("RF-SC-22: an operation says what it is, never where it goes", () => {
  expect(v.is(operationSchema, operation)).toBe(true);
  for (const wrong of [
    { id: "1" },
    { kind: "/api/roles" },
    { version: 0 },
    { doneAt: { ...operation.doneAt, time: "yesterday" } },
  ])
    expect(v.is(operationSchema, { ...operation, ...wrong })).toBe(false);
});
