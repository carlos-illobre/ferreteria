// ADR-0060 §5: the server opens what a browser closed.
import { expect, it } from "vitest";
import { sealedExample } from "../shared/sealedExample";
import { openEntry } from "./openEntry";

it("ADR-0060 §2: opens the example, and nothing with another key", () => {
  const { secret, entry, value } = sealedExample;
  expect(JSON.parse(openEntry(secret, entry) as string)).toEqual(value);
  expect(openEntry(secret.replace(/^./, "Z"), entry)).toBeUndefined();
});
