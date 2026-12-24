// RF-AN-05, RF-AN-07 (ADR-0052 §5): the page's uncaught errors go to the server only on the real app and from someone
// signed in, with the screen as it is declared; and the server's names of the screens are the screens' own titles.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { tell } from "@lib/http/tell";
import { screenNames } from "@shared/anomalies/screenNames";
import { watchScreenErrors } from "./screenErrors";

const state = vi.hoisted(() => ({ isSimulated: false, isDemo: false, user: { email: "" } }));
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
// The screens' files are read for their paths and titles, without drawing any: the two loaded at once need a page.
vi.mock("@features/settings/SettingsScreen", () => ({ SettingsScreen: () => null }));
vi.mock("@features/sell/SellScreen", () => ({ SellScreen: () => null }));
vi.mock("@lib/http/tell", () => ({ tell: vi.fn(async () => undefined) }));
vi.mock("./session", () => ({ session: { user: state.user } }));

const file = "https://tienda.ejemplo.com/assets/sell-4f2a5b6c.js";
const raise = async (from: string): Promise<void> => {
  const error = Object.assign(new Error("boom"), { stack: `Error: boom\n    at Pe (${from}:1:2)` });
  target.dispatchEvent(Object.assign(new Event("error"), { error }));
  await new Promise((resolve) => setTimeout(resolve));
};

let target: EventTarget;

beforeEach(() => {
  target = new EventTarget();
  Object.assign(state, { isSimulated: false, isDemo: false });
  state.user.email = "usuario1@ejemplo.com";
  vi.mocked(tell).mockClear();
  vi.stubGlobal("location", { origin: "https://tienda.ejemplo.com", pathname: "/customer/4567" });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it("RF-AN-05: an error of the app's own files is sent with the declared route, never the address with its id", async () => {
  watchScreenErrors(target);
  await raise(file);
  expect(vi.mocked(tell).mock.calls).toEqual([
    [
      "/api/anomalies/screenError",
      expect.objectContaining({ name: "Error", message: "boom", screen: "/customer/:id", version: "dev" }),
    ],
  ]);
  expect(JSON.stringify(vi.mocked(tell).mock.calls)).not.toContain("4567");
});

it("RF-AN-05: on an address of no screen, it says the site's; an extension's error is not sent", async () => {
  vi.stubGlobal("location", { origin: "https://tienda.ejemplo.com", pathname: "/nada/4567" });
  watchScreenErrors(target);
  await raise("chrome-extension://abc/x.js");
  expect(tell).not.toHaveBeenCalled();
  await raise(file);
  expect(vi.mocked(tell).mock.calls[0]?.[1]).toMatchObject({ screen: "/" });
});

it("S5 UI-6: a request refused or without connection is not an error of the screen", async () => {
  watchScreenErrors(target);
  for (const kind of ["saveFailed", "offline"] as const) {
    const reason = Object.assign(httpFailure(kind), { stack: `HttpError: x\n    at Pe (${file}:1:2)` });
    target.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason }));
  }
  await new Promise((resolve) => setTimeout(resolve));
  expect(tell).not.toHaveBeenCalled();
});

it("RF-AN-07: before anyone signs in nothing is sent", async () => {
  state.user.email = "";
  watchScreenErrors(target);
  await raise(file);
  expect(tell).not.toHaveBeenCalled();
});

it.each([
  ["invented data (mocks, the public demo)", { isSimulated: true }],
  ["the sample phone of Ingreso", { isDemo: true }],
])("RF-AN-05: with %s it is not installed", async (_, on) => {
  Object.assign(state, on);
  watchScreenErrors(target);
  await raise(file);
  expect(tell).not.toHaveBeenCalled();
});

it("RF-AN-05: every screen has its name for Anomalías, its own title", () => {
  const routes = import.meta.glob<{ route?: { path: string; title: string } }>("./routes/*.ts", {
    eager: true,
  });
  const titles = Object.values(routes).flatMap(({ route }) => (route ? [[route.path, route.title]] : []));
  expect(screenNames).toEqual(Object.fromEntries(titles));
});
