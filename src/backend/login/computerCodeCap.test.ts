// The computer's codes a client without session can hold (RF-US-02; ADR-0031 §4, ADR-0043 §5): at most 10 live per
// network (an IPv4 address, or an IPv6 /64), so one client cannot use up everyone's; 1000 live in all.
import { describe, expect, it } from "vitest";
import { computer, world, type World } from "./testCode";

describe("live codes", () => {
  // The codes a network asks for, one after the other, until one is refused: how many it got, and the refusal.
  const askAll = async (w: World, ip: string, most: number): Promise<[number, string]> => {
    for (let got = 0; got < most; got += 1) {
      const response = await w.ask("new", computer({}, ip));
      if (response.status !== 200) return [got, ((await response.json()) as { code: string }).code];
    }
    return [most, ""];
  };

  it("ADR-0043 §5: a network holds at most 10 live codes; the others still get theirs", async () => {
    const w = await world();
    w.app.setNow("2026-12-16T15:02:00.000Z");
    expect(await askAll(w, "192.0.2.77", 20)).toEqual([10, "too_many_codes"]);
    // Another address of the same IPv6 /64 is the same network.
    expect(await askAll(w, "2001:db8:5:7::1", 20)).toEqual([10, "too_many_codes"]);
    expect(await askAll(w, "2001:DB8:5:7:aa:bb:cc:dd", 1)).toEqual([0, "too_many_codes"]);
    expect(await askAll(w, "2001:db8:5:8::1", 1)).toEqual([1, ""]);
    expect(await askAll(w, "192.0.2.78", 1)).toEqual([1, ""]);
    w.app.setNow("2026-12-16T15:03:00.000Z");
    expect(await askAll(w, "192.0.2.77", 1)).toEqual([1, ""]);
  });

  // A thousand requests, the cap itself: slower than the default 5 s under a loaded machine.
  it("ADR-0043 §5: past 1000 live codes nobody gets another until some expire", async () => {
    const w = await world();
    let refused: [number, string] = [10, ""];
    for (let network = 0; network < 101 && refused[0] === 10; network += 1)
      refused = await askAll(w, `10.2.0.${network}`, 10);
    // Refused before its 10: the codes of all reached 1000 (some are left by the other tests of the file).
    expect(refused[1]).toBe("too_many_codes");
    expect(refused[0]).toBeLessThan(10);
    w.app.setNow("2026-12-16T15:05:00.000Z");
    expect((await w.ask("new", computer({}, w.ip))).status).toBe(200);
    // The rest of the file finds the memory empty again.
    w.app.setNow("2026-12-16T15:10:00.000Z");
    await w.ask("new", computer({}, w.ip));
  }, 20_000);
});
