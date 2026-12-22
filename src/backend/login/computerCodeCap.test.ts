// The computer's codes a client without session can hold (RF-US-02; ADR-0031 §4, ADR-0043 §5): at most
// computerCodesPerNetwork live per network (an IPv4 address, or an IPv6 /64), so one client cannot use up everyone's;
// computerCodesInAll live in all (securityLimits).
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { computer, world, type World } from "./testCode";

const { computerCodesPerNetwork: perNetwork, computerCodesInAll: inAll } = securityLimits;

describe("live codes", () => {
  // The codes a network asks for, one after the other, until one is refused: how many it got, and the refusal.
  const askAll = async (w: World, ip: string, most: number): Promise<[number, string]> => {
    for (let got = 0; got < most; got += 1) {
      const response = await w.ask("new", computer({}, ip));
      if (response.status !== 200) return [got, ((await response.json()) as { code: string }).code];
    }
    return [most, ""];
  };

  it("ADR-0043 §5, RF-CF-17: a network holds at most computerCodesPerNetwork live codes; others still get theirs", async () => {
    const w = await world();
    w.app.setNow("2026-12-16T15:02:00.000Z");
    expect(await askAll(w, "192.0.2.77", 2 * perNetwork)).toEqual([perNetwork, "too_many_codes"]);
    // Another address of the same IPv6 /64 is the same network.
    expect(await askAll(w, "2001:db8:5:7::1", 2 * perNetwork)).toEqual([perNetwork, "too_many_codes"]);
    expect(await askAll(w, "2001:DB8:5:7:aa:bb:cc:dd", 1)).toEqual([0, "too_many_codes"]);
    expect(await askAll(w, "2001:db8:5:8::1", 1)).toEqual([1, ""]);
    expect(await askAll(w, "192.0.2.78", 1)).toEqual([1, ""]);
    w.app.setNow("2026-12-16T15:03:00.000Z");
    expect(await askAll(w, "192.0.2.77", 1)).toEqual([1, ""]);
  });

  // As many requests as the cap itself: slower than the default 5 s under a loaded machine.
  it("ADR-0043 §5, RF-CF-17: past computerCodesInAll live codes nobody gets another until some expire", async () => {
    const w = await world();
    let refused: [number, string] = [perNetwork, ""];
    for (let network = 0; network <= inAll / perNetwork && refused[0] === perNetwork; network += 1)
      refused = await askAll(w, `10.2.${network >> 8}.${network & 255}`, perNetwork);
    // Refused before its share: the codes of all reached computerCodesInAll (some are left by the other tests).
    expect(refused[1]).toBe("too_many_codes");
    expect(refused[0]).toBeLessThan(perNetwork);
    w.app.setNow("2026-12-16T15:05:00.000Z");
    expect((await w.ask("new", computer({}, w.ip))).status).toBe(200);
    // The rest of the file finds the memory empty again.
    w.app.setNow("2026-12-16T15:10:00.000Z");
    await w.ask("new", computer({}, w.ip));
  }, 20_000);
});
