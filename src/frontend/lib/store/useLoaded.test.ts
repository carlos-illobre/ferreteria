// What a screen loads (ADR-0046): it arrives, it loads again when asked for something else, an old answer is
// ignored, and a failed load goes to the frame with its retry (RF-GE-01, ADR-0028 §7).
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadFailure } from "./loadFailure";
import { useLoaded, type LoadedOptions } from "./useLoaded";

interface Shown {
  seen: (string | undefined)[];
  show: (id: string) => void;
  leave: () => void;
}

// A screen that loads `load(id)` and keeps what it showed on each render. `show` and `leave` run inside act(), so
// the effects and the cleanups of a screen that left (Preact 11 defers them past the next frame) have run when
// they return: a wall-clock wait would be too short on a busy machine.
const screen = (load: (id: string) => Promise<string>, options: LoadedOptions = {}): Shown => {
  const seen: (string | undefined)[] = [];
  const parent = {} as Element;
  const Screen = ({ id }: { id: string }): null => {
    seen.push(useLoaded(() => load(id), [id], options));
    return null;
  };
  return {
    seen,
    show: (id) => act(() => render(h(Screen, { id }), parent)),
    leave: () => act(() => render(null, parent)),
  };
};
const later = <T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
} => {
  let resolve: (value: T) => void = () => undefined;
  let reject: (error: unknown) => void = () => undefined;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};

afterEach(() => {
  loadFailure.value = null;
});

describe("useLoaded", () => {
  it("RF-GE-01: nothing until it arrives, then what the api answered", async () => {
    const { seen, show } = screen(async (id) => `data ${id}`);
    show("a");
    expect(seen).toEqual([undefined]);
    await vi.waitFor(() => expect(seen.at(-1)).toBe("data a"));
  });

  it("RF-GE-01: before the first paint when the screen asks for it", async () => {
    const load = vi.fn(async (id: string) => id);
    const { show } = screen(load, { isBeforePaint: true });
    show("a");
    await Promise.resolve();
    expect(load).toHaveBeenCalledWith("a");
  });

  it("RF-GE-01: asked for another one, it keeps the old one until the new one arrives; a late answer is ignored", async () => {
    const answers = { a: later<string>(), b: later<string>() };
    const load = vi.fn((id: string) => answers[id as "a" | "b"].promise);
    const { seen, show } = screen(load);
    show("a");
    show("b");
    expect(load.mock.calls).toEqual([["a"], ["b"]]);
    answers.b.resolve("data b");
    await vi.waitFor(() => expect(seen.at(-1)).toBe("data b"));
    // Inside act(), so a render it caused would have happened before the check.
    await act(async () => {
      answers.a.resolve("data a");
      await answers.a.promise;
    });
    expect(seen.at(-1)).toBe("data b");
  });

  it("RF-GE-01: a failed load goes to the frame with its retry, which loads it and says so", async () => {
    const error = new Error("down");
    const load = vi
      .fn<(id: string) => Promise<string>>()
      .mockRejectedValueOnce(error)
      .mockResolvedValue("data a");
    const { seen, show } = screen(load);
    show("a");
    await vi.waitFor(() => expect(loadFailure.value?.error).toBe(error));
    expect(await loadFailure.value?.retry()).toBe(true);
    await vi.waitFor(() => expect(seen.at(-1)).toBe("data a"));
  });

  it("RF-GE-01: a retry that fails again puts the new failure in its place", async () => {
    const load = vi.fn<(id: string) => Promise<string>>().mockRejectedValue(new Error("down"));
    const { show } = screen(load);
    show("a");
    await vi.waitFor(() => expect(loadFailure.value).not.toBeNull());
    const first = loadFailure.value;
    expect(await first?.retry()).toBe(false);
    expect(loadFailure.value).not.toBe(first);
  });

  it("RF-GE-01: a screen the user left neither shows nor reports what arrives later", async () => {
    const answer = later<string>();
    const load = vi.fn(() => answer.promise);
    const { seen, show, leave } = screen(load);
    show("a");
    // The screen asked for it, so useLoaded handles the rejection: the test never leaves one unhandled.
    expect(load).toHaveBeenCalledOnce();
    leave();
    await act(async () => {
      answer.reject(new Error("down"));
      await answer.promise.catch(() => undefined);
    });
    expect(loadFailure.value).toBeNull();
    expect(seen).toEqual([undefined]);
  });
});
