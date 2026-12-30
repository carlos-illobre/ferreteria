// RF-CF-27: the steps to renew the key open by themselves coming from Anomalías, once, if there is a key.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { secretsMockData } from "./mocks/secretsMockData";
import { renewAsked } from "./renewAsked";

const replaceState = vi.fn();
const at = (href: string): void => void vi.stubGlobal("location", { href });

beforeEach(() => void vi.stubGlobal("history", { state: null, replaceState }));
afterEach(() => {
  vi.unstubAllGlobals();
  replaceState.mockClear();
});

it.each([
  ["expiring", { kind: "renew", id: "githubIssuesToken" }],
  ["missing", null],
] as const)("RF-CF-27: with ?renew and the key %s", (scenario, asking) => {
  at("https://example.com/secrets?renew=&a=1");
  expect(renewAsked(secretsMockData[scenario]().secrets)).toEqual(asking);
  expect(String(replaceState.mock.calls[0]?.[2])).toBe("https://example.com/secrets?a=1");
});

it("RF-CF-27: without it, nothing opens and the address stays", () => {
  at("https://example.com/secrets");
  expect(renewAsked(secretsMockData.expiring().secrets)).toBeNull();
  expect(replaceState).not.toHaveBeenCalled();
});
