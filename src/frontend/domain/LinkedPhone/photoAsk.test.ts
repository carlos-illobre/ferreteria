// What the phone does with the computer's asks for a photo (RF-GE-19, ADR-0030 §2 §3): which one its camera is open for, and
// when one is over though its end was missed.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "./mocks/linkedPhoneApi";
import { nextPhotoAsk } from "./nextPhotoAsk";
import { watchAskOver } from "./watchAskOver";

vi.mock("./mocks/linkedPhoneApi", { spy: true });

afterEach(() => void vi.resetAllMocks());

describe("an ask whose end the phone missed", () => {
  it("RF-GE-19 ADR-0030 §3: the phone back with a computer that does not repeat its ask gives it up; with none connected, it waits", () => {
    vi.useFakeTimers();
    let tell = (isComputerConnected: boolean): void => void isComputerConnected;
    vi.mocked(api.listenPresence).mockImplementation((listener) => {
      tell = (isComputerConnected) => listener({ isPhoneConnected: true, isComputerConnected });
      // A state: the last one comes at once.
      tell(true);
      return () => undefined;
    });
    const onOver = vi.fn();
    const stop = watchAskOver(onOver);
    vi.advanceTimersByTime(60_000);
    tell(false);
    vi.advanceTimersByTime(60_000);
    expect(onOver).not.toHaveBeenCalled();
    tell(true);
    vi.advanceTimersByTime(4000);
    expect(onOver).toHaveBeenCalledOnce();
    tell(true);
    // The ask came again: it is watched anew.
    stop();
    vi.advanceTimersByTime(60_000);
    expect(onOver).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});

describe("what the phone's camera is open for", () => {
  it("RF-GE-19: an ask opens it, a newer one takes its place and only its own end closes it", () => {
    const one = { id: "1", purpose: "product", productName: "Martillo" } as const;
    const two = { id: "2", purpose: "notebook", productName: null } as const;
    expect(nextPhotoAsk(null, { ...one, isOpen: true })).toEqual(one);
    expect(nextPhotoAsk(one, { ...two, isOpen: true })).toEqual(two);
    expect(nextPhotoAsk(two, { ...one, isOpen: false })).toBe(two);
    expect(nextPhotoAsk(two, { ...two, isOpen: false })).toBeNull();
    expect(nextPhotoAsk(null, { ...two, isOpen: false })).toBeNull();
  });
});
