// ADR-0048 §3.1, S11: the state of «Conectar Google Drive» lasts its minutes and no more, also when the server's clock
// was ahead and is back.
import { expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { driveConnectStates } from "./driveConnectStates";

const start = Date.parse("2026-12-16T15:00:00.000Z");
const minutesAfter = (minutes: number): Date => new Date(start + minutes * 60_000);
const { driveConnectStateMinutes: lasts } = securityLimits;
const checksOf = (state: string) => ({ state, nonce: "n", verifier: "v" });

it("ADR-0048 §3.1: within its minutes, once; a clock that was ahead does not lengthen it", () => {
  const tokenHash = "hash";
  driveConnectStates.keep(checksOf("a"), { tokenHash, now: minutesAfter(0) });
  expect(driveConnectStates.take("a", { tokenHash, now: minutesAfter(lasts - 1) })).toEqual(checksOf("a"));
  expect(driveConnectStates.take("a", { tokenHash, now: minutesAfter(lasts - 1) })).toBeUndefined();
  driveConnectStates.keep(checksOf("b"), { tokenHash, now: minutesAfter(180) });
  expect(driveConnectStates.take("b", { tokenHash, now: minutesAfter(1) })).toBeUndefined();
});
