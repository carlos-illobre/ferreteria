// S11 R-2 RF-SC-21: the page gives way to another account's: nothing in sight at once, and nothing of whoever was in left on the
// device before the new page is asked for.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { openFresh } from "@features/login/openFresh";
import { nextPage } from "./nextPage";

vi.mock("@domain/Offline/offlineDevice", () => ({ offlineDevice: { forget: vi.fn() } }));
vi.mock("@features/login/openFresh", () => ({ openFresh: vi.fn() }));

const steps: string[] = [];
beforeEach(() => {
  vi.stubGlobal("location", { pathname: "/sell", search: "?a=1" });
  steps.length = 0;
});
afterEach(() => vi.unstubAllGlobals());

it.each([true, false])(
  "the key and the copy go first, and only then the page is asked for (it comes: %s)",
  async (comes) => {
    const forgotten = { done: (): void => undefined };
    vi.mocked(offlineDevice.forget).mockReturnValue(
      new Promise<void>((done) => (forgotten.done = () => done())).then(() => void steps.push("forgotten")),
    );
    vi.mocked(openFresh).mockImplementation(async (path) => {
      steps.push(path);
      return comes;
    });
    const given = nextPage.giveWay(() => void steps.push("hidden"));
    await Promise.resolve();
    expect(steps).toEqual(["hidden"]);
    forgotten.done();
    expect(await given).toBe(comes);
    expect(steps).toEqual(["hidden", "forgotten", "/sell?a=1"]);
    expect(nextPage.isComing()).toBe(comes);
  },
);
