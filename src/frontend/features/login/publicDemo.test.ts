// RF-US-14: the public demo is on only in the GitHub Pages build and only in the page itself (not in the sample
// phone's frame); «Probar la demo» shows only with its address set at build time and never inside the demo;
// «Empezar de nuevo» forgets what the demo kept and goes back to its Ingreso.
import { afterEach, describe, expect, it, vi } from "vitest";
import { publicDemo } from "./publicDemo";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("the demo", () => {
  it("RF-US-14: is off in any other build (pnpm dev, the visual tests, the server's)", () => {
    expect(publicDemo.isOn()).toBe(false);
  });

  it("RF-US-14: is on in the GitHub Pages build", () => {
    vi.stubEnv("VITE_PUBLIC_DEMO", "1");
    expect(publicDemo.isOn()).toBe(true);
  });

  it("RF-US-14: is off inside a frame, like the sample phone of the computer's Ingreso", () => {
    vi.stubEnv("VITE_PUBLIC_DEMO", "1");
    vi.stubGlobal("top", {});
    expect(publicDemo.isOn()).toBe(false);
  });
});

describe("«Probar la demo»", () => {
  it("RF-US-14: is not shown without the demo's address", () => {
    expect(publicDemo.link()).toBeNull();
    vi.stubEnv("VITE_PUBLIC_DEMO_URL", "");
    expect(publicDemo.link()).toBeNull();
  });

  it("RF-US-14: goes to the address set at build time", () => {
    vi.stubEnv("VITE_PUBLIC_DEMO_URL", "https://demo.ejemplo.com/");
    expect(publicDemo.link()).toBe("https://demo.ejemplo.com/");
  });

  it("RF-US-14: is not shown inside the demo itself", () => {
    vi.stubEnv("VITE_PUBLIC_DEMO_URL", "https://demo.ejemplo.com/");
    vi.stubEnv("VITE_PUBLIC_DEMO", "1");
    expect(publicDemo.link()).toBeNull();
  });
});

describe("«Empezar de nuevo»", () => {
  const stubPage = (storage: () => void): ReturnType<typeof vi.fn> => {
    const assign = vi.fn();
    vi.stubGlobal("localStorage", { clear: storage });
    vi.stubGlobal("sessionStorage", { clear: storage });
    vi.stubGlobal("location", { assign });
    return assign;
  };

  it("RF-US-14: forgets what the demo kept in the browser and opens its Ingreso", () => {
    const clear = vi.fn();
    const assign = stubPage(clear);
    publicDemo.restart();
    expect(clear).toHaveBeenCalledTimes(2);
    expect(assign).toHaveBeenCalledWith("/");
  });

  it("RF-US-14: with the storage blocked, it still opens Ingreso", () => {
    const assign = stubPage(() => {
      throw new Error("blocked");
    });
    publicDemo.restart();
    expect(assign).toHaveBeenCalledWith("/");
  });
});
