// RF-CF-21 (S7 UI-1, UI-5): the band the installation shows is the one its server last said, with or without a
// session; the device remembers it, so it opens without network as usual, and one that never heard it knows nothing
// and asks again when the connection comes back and when the page is in sight again.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import * as api from "@features/login/mocks/api";
import { environment } from "./environment";

vi.mock("@features/login/mocks/api", { spy: true });

const storage = (): Storage => {
  const stored = new Map<string, string>();
  return {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  } as Storage;
};

// A page whose connection and sight the test drives.
const page = (): Window & { show: () => void } => {
  const window = new EventTarget() as Window & { show: () => void };
  const document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  return Object.assign(window, {
    document,
    show: () => document.dispatchEvent(new Event("visibilitychange")),
  }) as never;
};

const answers = (installation: "usual" | "preproduction" | "unknown"): void =>
  void vi.mocked(api.getInstallation).mockResolvedValue({ installation });
const fails = (): void => void vi.mocked(api.getInstallation).mockRejectedValue(httpFailure("offline"));

beforeEach(() => {
  vi.stubGlobal("localStorage", storage());
  vi.mocked(api.getInstallation).mockReset();
});

describe("the environment's band", () => {
  it.each(["preproduction", "usual", "unknown"] as const)(
    "RF-CF-21 S7 UI-5 SRV-1: the server says %s, signed in or not",
    async (installation) => {
      answers(installation);
      await environment.start(page());
      expect([environment.band.value, environment.isAsked.value]).toEqual([installation, true]);
    },
  );

  it("S7 UI-1: a device that never heard the server knows nothing, and asks again when the connection comes back", async () => {
    fails();
    const opened = page();
    await environment.start(opened);
    expect(environment.band.value).toBeNull();
    answers("preproduction");
    opened.dispatchEvent(new Event("online"));
    await vi.waitFor(() => expect(environment.band.value).toBe("preproduction"));
  });

  it("S7 UI-1: and when the page is in sight again", async () => {
    fails();
    const opened = page();
    await environment.start(opened);
    answers("preproduction");
    opened.show();
    await vi.waitFor(() => expect(environment.band.value).toBe("preproduction"));
  });

  it("S7 UI-1: opened again without network, the device recalls the last band it heard", async () => {
    answers("preproduction");
    await environment.start(page());
    fails();
    await environment.start(page());
    expect(environment.band.value).toBe("preproduction");
  });

  it("S7 UI-1: hidden, the page does not ask", async () => {
    answers("usual");
    const opened = page();
    await environment.start(opened);
    Object.assign(opened.document, { visibilityState: "hidden" });
    opened.show();
    expect(api.getInstallation).toHaveBeenCalledTimes(1);
  });

  it("S7 UI-1: something else kept under its key is not a band", async () => {
    localStorage.setItem("/|environment-band", "produccion");
    fails();
    await environment.start(page());
    expect(environment.band.value).toBeNull();
  });
});
