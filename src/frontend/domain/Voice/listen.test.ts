// RF-VE-21 ADR-0066 §2: it listens once, it says what was understood, and it always ends.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeRecognition, fakeRecognitions } from "./fakeRecognitionFixtures";
import { type Hearing, listen, type Listening } from "./listen";

let made: FakeRecognition[];
const begin = (): { one: FakeRecognition; listening: Listening } & Record<"onWords" | "onEnd", unknown> => {
  const hearing = { onWords: vi.fn<Hearing["onWords"]>(), onEnd: vi.fn<Hearing["onEnd"]>() };
  const listening = listen(hearing);
  return { one: made.at(-1) as FakeRecognition, listening, ...hearing };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { onLine: true });
  made = fakeRecognitions();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("listen", () => {
  it("RF-VE-21: Argentina's Spanish, the words as they are said, and every way it was understood at the end", () => {
    const { one, onWords, onEnd } = begin();
    expect(one).toMatchObject({ lang: "es-AR", interimResults: true, maxAlternatives: 5 });
    expect(one.start).toHaveBeenCalledOnce();
    one.onstart?.();
    one.hears(["torni"]);
    one.hears(["tornillo "], [" ocho", "orcho"]);
    expect(vi.mocked(onWords as Hearing["onWords"]).mock.calls).toEqual([[""], ["torni"], ["tornillo ocho"]]);
    expect(onEnd).not.toHaveBeenCalled();
    one.onend?.();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ said: ["tornillo ocho", "tornillo orcho"] });
  });

  it("RF-VE-21: another tap ends it with what was said", () => {
    const { one, listening, onEnd } = begin();
    one.onstart?.();
    one.hears(["pinza"]);
    listening.finish();
    expect(one.stop).toHaveBeenCalledOnce();
    one.onend?.();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ said: ["pinza"] });
    // Its limits no longer count.
    vi.runAllTimers();
    expect(one.stop).toHaveBeenCalledOnce();
    expect(one.abort).not.toHaveBeenCalled();
  });

  it("RF-VE-21: a tap while Chrome still asks whether it may listen drops it", () => {
    const { one, listening, onEnd } = begin();
    listening.finish();
    expect(one.abort).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ said: [] });
  });

  it("RF-VE-21: dropped, nothing that comes later counts", () => {
    const { one, listening, onEnd } = begin();
    one.onstart?.();
    one.hears(["pinza"]);
    listening.drop();
    one.hears(["pinza pico"]);
    one.onend?.();
    vi.runAllTimers();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ said: [] });
  });

  it("RF-VE-21: the microphone is never left open, with noise around nor with a dictation that does not answer", () => {
    const { one, onEnd } = begin();
    one.onstart?.();
    one.hears(["pinza"]);
    vi.advanceTimersByTime(19_999);
    expect(one.stop).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(one.stop).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(3000);
    expect(one.abort).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ said: ["pinza"] });
  });

  it("RF-VE-21: a final that comes twice, or again with more words, counts once", () => {
    const { one, onEnd } = begin();
    one.onstart?.();
    one.hears(["cinta azul", "tinta azul"], ["Cinta azul"], ["cinta azul veinte"], ["metros"]);
    one.onend?.();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ said: ["cinta azul veinte metros"] });
  });

  it("RF-VE-21: one at a time in the page", () => {
    const first = begin();
    const second = begin();
    expect(first.one.abort).toHaveBeenCalledOnce();
    expect(first.onEnd).toHaveBeenCalledExactlyOnceWith({ said: [] });
    expect(second.onEnd).not.toHaveBeenCalled();
    second.listening.drop();
  });

  it.each([
    ["not-allowed", true, "blocked"],
    ["audio-capture", true, "missing"],
    ["no-speech", true, "silent"],
    ["network", true, "failed"],
    ["network", false, "offline"],
    ["service-not-allowed", true, "failed"],
  ])("RF-VE-21: «%s», with the network %s, is «%s»", (error, onLine, problem) => {
    vi.stubGlobal("navigator", { onLine });
    const { one, onEnd } = begin();
    one.fails(error);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ problem });
  });

  it("RF-VE-21: nothing understood is silence; taken by another page, it is dropped; cut with words, they count", () => {
    const nothing = begin();
    nothing.one.onstart?.();
    nothing.one.hears();
    nothing.one.hears([" "]);
    nothing.one.onend?.();
    expect(nothing.onEnd).toHaveBeenCalledExactlyOnceWith({ problem: "silent" });
    const taken = begin();
    taken.one.fails("aborted");
    expect(taken.onEnd).toHaveBeenCalledExactlyOnceWith({ said: [] });
    const cut = begin();
    cut.one.hears(["pinza"]);
    cut.one.fails("network");
    expect(cut.onEnd).toHaveBeenCalledExactlyOnceWith({ said: ["pinza"] });
  });
});
