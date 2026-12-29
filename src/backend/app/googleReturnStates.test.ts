// ADR-0048 §3.1, ADR-0062 §2, S11: the state of a connection with Google lasts its minutes and no more, also when the server's clock was ahead and is back; one connection's
// opens nothing of another.
import { expect, it } from "vitest";
import { googleReturnStates } from "./googleReturnStates";

const start = Date.parse("2026-12-16T15:00:00.000Z");
const minutesAfter = (minutes: number): Date => new Date(start + minutes * 60_000);
const checksOf = (state: string) => ({ state, nonce: "n", verifier: "v" });
const tokenHash = "hash";

it("ADR-0048 §3.1: within its minutes, once; a clock that was ahead does not lengthen it", () => {
  const states = googleReturnStates(10);
  states.keep(checksOf("a"), { tokenHash, now: minutesAfter(0) });
  expect(states.take("a", { tokenHash, now: minutesAfter(9) })).toEqual(checksOf("a"));
  expect(states.take("a", { tokenHash, now: minutesAfter(9) })).toBeUndefined();
  states.keep(checksOf("b"), { tokenHash, now: minutesAfter(180) });
  expect(states.take("b", { tokenHash, now: minutesAfter(1) })).toBeUndefined();
});

it("ADR-0062 §2: the state of one connection is not another's", () => {
  const drive = googleReturnStates(10);
  drive.keep(checksOf("a"), { tokenHash, now: minutesAfter(0) });
  expect(googleReturnStates(10).take("a", { tokenHash, now: minutesAfter(0) })).toBeUndefined();
});
