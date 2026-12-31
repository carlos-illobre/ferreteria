// The phone's photo for an ask of the computer (RF-GE-19, ADR-0030 §2): sent again if the computer asks again.
import { describe, expect, it, vi } from "vitest";
import { createKeptShot } from "./createKeptShot";

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("the photo kept while its ask is open", () => {
  it("RF-GE-19: asked again while it is on its way, it goes once more after it; ended, no more", async () => {
    const arrived: (() => void)[] = [];
    const send = vi.fn(() => new Promise<void>((resolve) => void arrived.push(resolve)));
    const shot = createKeptShot(send);
    shot.sendAgain();
    shot.sendAgain();
    await settle();
    expect(send).toHaveBeenCalledTimes(1);
    arrived[0]?.();
    await settle();
    expect(send).toHaveBeenCalledTimes(2);
    shot.sendAgain();
    shot.end();
    arrived[1]?.();
    await settle();
    expect(send).toHaveBeenCalledTimes(2);
  });
});
