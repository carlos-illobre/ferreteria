// RF-RS-67 RNF-08: the answers of a screen's rows, when the person leaves it.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import type { AskedNow, QuickAnswers } from "./createQuickAnswers";
import { useQuickAnswers } from "./useQuickAnswers";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(api.saveSetting).mockResolvedValue({} as never);
});
afterEach(() => {
  vi.useRealTimers();
  toastList.value = [];
});
const ask: AskedNow = {
  ...{ ownerId: "ana", ownerName: "Ana Ejemplo", setting: "drivesFar", month: "2026-12" },
  ...{ content: null, until: null, version: null },
};

it("RF-RS-67: leaving the screen saves what waits, once, and reads the screen as it is now", async () => {
  const reloads = [vi.fn(), vi.fn()] as const;
  let answers: QuickAnswers | undefined;
  const Screen = ({ reload }: { reload: () => void }): null => {
    answers = useQuickAnswers(reload);
    return null;
  };
  const parent = {} as Element;
  const show = (reload: (() => void) | null): void =>
    void act(() => render(reload && h(Screen, { reload }), parent));
  show(reloads[0]);
  const first = answers;
  show(reloads[1]);
  expect(answers).toBe(first);
  answers?.answer(ask, { content: true, until: null });
  show(null);
  await vi.advanceTimersByTimeAsync(5000);
  expect(api.saveSetting).toHaveBeenCalledOnce();
  expect(reloads.map((reload) => reload.mock.calls.length)).toEqual([0, 1]);
});
