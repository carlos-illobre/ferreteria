// RF-AN-05, ADR-0036 §6 (S11 NEW-21): the kept files that were not the published ones go to Anomalías once per page, from
// someone signed in and only on the real app.
import { signal } from "@preact/signals";
import * as v from "valibot";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { tell } from "@lib/http/tell";
import { screenErrorSchema } from "@modules/anomalies/shared/screenErrorSchema";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { securityLimits } from "@shared/security/securityLimits";
import { watchKeptFiles } from "./keptFiles";

const state = vi.hoisted(() => ({ isSimulated: false, isDemo: false, email: { value: "" } }));
vi.mock("@features/login/api", () => ({
  get isSessionSimulated() {
    return state.isSimulated;
  },
}));
vi.mock("./demo/demoFrame", () => ({
  demoFrame: {
    get isOn() {
      return state.isDemo;
    },
  },
}));
vi.mock("@lib/http/tell", () => ({ tell: vi.fn(async () => true) }));
vi.mock("./findScreen", () => ({ findScreen: (path: string) => (path === "/sell" ? { path } : null) }));
vi.mock("./session", () => ({
  session: {
    get user() {
      return { email: state.email.value };
    },
  },
}));

let worker: EventTarget;
const found = (changedFile: string): boolean =>
  worker.dispatchEvent(Object.assign(new Event("message"), { data: { changedFile } }));

beforeEach(() => {
  worker = new EventTarget();
  Object.assign(state, { isSimulated: false, isDemo: false, email: signal("") });
  vi.mocked(tell).mockClear();
  vi.stubGlobal("location", { pathname: "/sell" });
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it("RF-AN-05: it waits for who is signed in, and tells once, with the files' names without their hash", () => {
  watchKeptFiles(worker);
  found("assets/index-Ab12Cd34.js");
  found("assets/index-Zz-_9876.css");
  expect(tell).not.toHaveBeenCalled();
  state.email.value = "usuario1@ejemplo.com";
  found("assets/SellScreen-Ab12Cd34.js");
  expect(tell).toHaveBeenCalledTimes(1);
  const [path, report] = vi.mocked(tell).mock.calls[0] ?? [];
  expect(path).toBe("/api/anomalies/screenError");
  expect(v.parse(screenErrorSchema, report)).toMatchObject({
    name: "ChangedFile",
    screen: "/sell",
    frames: [{ fn: "index.css" }, { fn: "index.js" }],
  });
});

it("RF-AN-05: closed before anyone signed in, the next page tells it, once", async () => {
  watchKeptFiles(worker);
  found("assets/index-Ab12Cd34.js");
  found("assets/index-Ab12Cd34.js");
  found("assets/index-Zz-_9876.css");
  state.email = signal("usuario1@ejemplo.com");
  watchKeptFiles(new EventTarget());
  expect(vi.mocked(tell).mock.calls[0]?.[1]).toMatchObject({
    frames: [{ fn: "index.css" }, { fn: "index.js" }],
  });
  await new Promise((resolve) => setTimeout(resolve));
  watchKeptFiles(new EventTarget());
  expect(tell).toHaveBeenCalledTimes(1);
});

it("RF-AN-05: found with someone already in, the next page does not tell it again", async () => {
  state.email.value = "usuario1@ejemplo.com";
  watchKeptFiles(worker);
  found("assets/index-Ab12Cd34.js");
  await new Promise((resolve) => setTimeout(resolve));
  watchKeptFiles(new EventTarget());
  expect(tell).toHaveBeenCalledTimes(1);
});

it("RF-AN-05 (S11 C-2): with no answer from the server, the next page tells it", async () => {
  vi.mocked(tell).mockResolvedValueOnce(false);
  watchKeptFiles(worker);
  found("assets/index-Ab12Cd34.js");
  state.email.value = "usuario1@ejemplo.com";
  await new Promise((resolve) => setTimeout(resolve));
  watchKeptFiles(new EventTarget());
  expect(vi.mocked(tell).mock.calls[1]?.[1]).toMatchObject({ frames: [{ fn: "index.js" }] });
});

it("RF-AN-05 (S11 C-1): names someone wrote on the device neither fill the report nor hide the ones just found", () => {
  const junk = Array.from({ length: 5000 }, (_, at) => `${at}${"\u0001".repeat(79)}`);
  const alike = Array.from({ length: 5000 }, (_, at) => `assets/${at}${"x".repeat(60)}.js`);
  const key = `${import.meta.env.BASE_URL}|ferrebress-changed-files`;
  localStorage.setItem(key, ["", "a b.js", "a".repeat(81), ...junk, ...alike].join("\n"));
  watchKeptFiles(worker);
  found("assets/index-Ab12Cd34.js");
  state.email.value = "usuario1@ejemplo.com";
  const report = v.parse(screenErrorSchema, vi.mocked(tell).mock.calls[0]?.[1]);
  expect(report.frames.map(({ fn }) => fn).slice(0, 2)).toEqual(["index.js", `0${"x".repeat(60)}.js`]);
  expect(new TextEncoder().encode(JSON.stringify(report)).length).toBeLessThan(
    securityLimits.screenErrorBytes,
  );
});

it("RF-AN-05 (S11 C-1): with nothing but names no file has, nothing is told", () => {
  localStorage.setItem(`${import.meta.env.BASE_URL}|ferrebress-changed-files`, "\u0001\n<b>");
  state.email.value = "usuario1@ejemplo.com";
  watchKeptFiles(worker);
  expect(tell).not.toHaveBeenCalled();
});

it("RF-AN-05: on an address of no screen, it says the site's", () => {
  vi.stubGlobal("location", { pathname: "/nada/4567" });
  state.email.value = "usuario1@ejemplo.com";
  watchKeptFiles(worker);
  found("index.html");
  expect(vi.mocked(tell).mock.calls[0]?.[1]).toMatchObject({ screen: "/", frames: [{ fn: "index.html" }] });
});

it.each([
  ["invented data (mocks, the public demo)", { isSimulated: true }],
  ["the sample phone of Ingreso", { isDemo: true }],
])("RF-AN-05: with %s it is not installed", (_, on) => {
  Object.assign(state, on, { email: signal("usuario1@ejemplo.com") });
  watchKeptFiles(worker);
  found("index.html");
  expect(tell).not.toHaveBeenCalled();
});
