// The linked phone as a scanner for the computer (RF-US-06, ADR-0030 §2 §3): who it belongs to while it is
// connected, and the computer's wait for its scan.
import { h, render } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./mocks/linkedPhoneApi";
import { usePhoneRead } from "./usePhoneRead";
import { useLinkedPhone } from "./useLinkedPhone";

vi.mock("./mocks/linkedPhoneApi", { spy: true });

// Draws a component that runs the hook (nothing on the page); the last value it gave, and how to take it away.
const mount = <T>(hook: () => T): { latest: () => T | undefined; unmount: () => void } => {
  const ran: T[] = [];
  const root = {} as Element;
  const Probe = (): null => {
    ran.push(hook());
    return null;
  };
  render(h(Probe, null), root);
  return { latest: () => ran.at(-1), unmount: () => render(null, root) };
};

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the linked phone on the computer", () => {
  it("RF-US-06: «Celular de X · conectado» while the user's phone has its channel open", async () => {
    let tell = (presence: { isPhoneConnected: boolean; isComputerConnected: boolean }): void => void presence;
    vi.mocked(api.listenPresence).mockImplementation((listener) => {
      tell = listener;
      return () => undefined;
    });
    vi.mocked(api.getOwner).mockRejectedValueOnce(new Error("offline"));
    const hook = mount(useLinkedPhone);
    expect(hook.latest()).toBeNull();
    await vi.waitFor(() => expect(api.listenPresence).toHaveBeenCalled());
    tell({ isPhoneConnected: true, isComputerConnected: true });
    await vi.waitFor(() => expect(api.getOwner).toHaveBeenCalledTimes(1));
    expect(hook.latest()).toBeNull();
    // Who it belongs to could not be asked: the next presence asks again.
    tell({ isPhoneConnected: true, isComputerConnected: true });
    await vi.waitFor(() => expect(hook.latest()).toBe("Usuario de prueba"));
    tell({ isPhoneConnected: false, isComputerConnected: true });
    await vi.waitFor(() => expect(hook.latest()).toBeNull());
    hook.unmount();
  });
});

describe("the computer waiting for the phone's scan", () => {
  it("RF-US-06: opens the phone's camera, takes the code it reads and closes it when done", async () => {
    let scan = (code: string): void => void code;
    vi.mocked(api.listenScan).mockImplementation((listener) => {
      scan = listener;
      return () => undefined;
    });
    const codes: string[] = [];
    const wait = mount(() => usePhoneRead(true, (code) => codes.push(code)));
    await vi.waitFor(() => expect(api.askPhoneScan).toHaveBeenCalledWith(true));
    scan("7798456777991");
    expect(codes).toEqual(["7798456777991"]);
    wait.unmount();
    await vi.waitFor(() => expect(api.askPhoneScan).toHaveBeenLastCalledWith(false));
  });

  it("RF-US-06: not waiting, it asks nothing", async () => {
    const idle = mount(() => usePhoneRead(false, () => undefined));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(api.askPhoneScan).not.toHaveBeenCalled();
    idle.unmount();
  });

  it("RF-GE-02: if the phone's camera could not be asked to open, the computer says so", async () => {
    vi.mocked(api.askPhoneScan).mockRejectedValue(new Error("offline"));
    const wait = mount(() => usePhoneRead(true, () => undefined));
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo abrir la cámara del celular"));
    toastList.value = [];
    wait.unmount();
    // Closing it fails too, without a second notice.
    await vi.waitFor(() => expect(api.askPhoneScan).toHaveBeenLastCalledWith(false));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(lastToast()).toBeUndefined();
  });
});
