// The device's camera (ADR-0035 §2 §5): the back one at 1280 × 720, on only while the window wants it and the screen
// is visible; when it cannot be used, why (RF-GE-06), with «Reintentar». It reads the codes of RF-VE-01.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCameraStream, type CameraStream } from "./useCameraStream";

interface FakeStream {
  stopped: number;
  getTracks: () => { stop: () => void }[];
}

const streamOf = (): FakeStream => {
  const stream: FakeStream = {
    stopped: 0,
    getTracks: () => [{ stop: () => stream.stopped++ }, { stop: () => stream.stopped++ }],
  };
  return stream;
};

const page = new EventTarget() as EventTarget & { visibilityState: DocumentVisibilityState };
const show = (state: DocumentVisibilityState): Promise<void> =>
  act(() => {
    page.visibilityState = state;
    page.dispatchEvent(new Event("visibilitychange"));
  });

const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<unknown>>();

const mount = (
  isOn: boolean,
): { now: () => CameraStream; want: (isOn: boolean) => void; leave: () => void } => {
  const parent = {} as Element;
  const seen: CameraStream[] = [];
  const Probe = ({ isOn: isWanted }: { isOn: boolean }): null => {
    seen.push(useCameraStream(isWanted));
    return null;
  };
  act(() => render(h(Probe, { isOn }), parent));
  return {
    now: () => seen.at(-1) as CameraStream,
    want: (next) => act(() => render(h(Probe, { isOn: next }), parent)),
    leave: () => act(() => render(null, parent)),
  };
};

beforeEach(() => {
  page.visibilityState = "visible";
  vi.stubGlobal("document", page);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("useCameraStream", () => {
  it("ADR-0035 §2: the back camera at 1280 × 720, without sound, shown once it opens", async () => {
    const stream = streamOf();
    getUserMedia.mockResolvedValue(stream);
    const camera = mount(true);
    await vi.waitFor(() => expect(camera.now().stream).toBe(stream));
    expect(getUserMedia).toHaveBeenCalledExactlyOnceWith({
      audio: false,
      video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    expect(camera.now().problem).toBeNull();
    expect(camera.now().video).toEqual({ current: null });
    camera.leave();
    expect(stream.stopped).toBe(2);
  });

  it("ADR-0035 §2: not asked for while the window does not want it; off as soon as it stops wanting it", async () => {
    const stream = streamOf();
    getUserMedia.mockResolvedValue(stream);
    const camera = mount(false);
    expect(getUserMedia).not.toHaveBeenCalled();
    camera.want(true);
    await vi.waitFor(() => expect(camera.now().stream).toBe(stream));
    camera.want(false);
    expect(stream.stopped).toBe(2);
    expect(camera.now().stream).toBeNull();
    camera.leave();
  });

  it("ADR-0035 §2: the screen hidden turns it off, and visible again turns it back on", async () => {
    const first = streamOf();
    const second = streamOf();
    getUserMedia.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    const camera = mount(true);
    await vi.waitFor(() => expect(camera.now().stream).toBe(first));
    show("hidden");
    expect(first.stopped).toBe(2);
    expect(camera.now().stream).toBeNull();
    show("visible");
    await vi.waitFor(() => expect(camera.now().stream).toBe(second));
    camera.leave();
  });

  it("ADR-0035 §2: nothing is asked for while the screen is hidden, nor after the window closed", () => {
    page.visibilityState = "hidden";
    const camera = mount(true);
    expect(getUserMedia).not.toHaveBeenCalled();
    camera.leave();
    show("visible");
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("ADR-0035 §2: a camera that opens after the window stopped wanting it is turned off at once", async () => {
    let open: (stream: unknown) => void = () => undefined;
    getUserMedia.mockReturnValue(new Promise((resolve) => (open = resolve)));
    const camera = mount(true);
    await vi.waitFor(() => expect(getUserMedia).toHaveBeenCalled());
    camera.leave();
    const late = streamOf();
    open(late);
    await vi.waitFor(() => expect(late.stopped).toBe(2));
  });

  it.each([
    ["NotAllowedError", "blocked"],
    ["SecurityError", "blocked"],
    ["NotFoundError", "missing"],
    ["OverconstrainedError", "missing"],
    ["NotReadableError", "busy"],
    ["AbortError", "busy"],
  ])("RF-GE-06: %s says why the camera does not open (%s)", async (name, problem) => {
    getUserMedia.mockRejectedValue(new DOMException("camera", name));
    const camera = mount(true);
    await vi.waitFor(() => expect(camera.now().problem).toBe(problem));
    expect(camera.now().stream).toBeNull();
    camera.leave();
  });

  it("RF-GE-06: any other failure, or no camera API outside HTTPS, leaves the viewfinder dark", async () => {
    getUserMedia.mockRejectedValueOnce(new DOMException("camera", "TypeError")).mockRejectedValueOnce(null);
    const camera = mount(true);
    await vi.waitFor(() => expect(getUserMedia).toHaveBeenCalledOnce());
    expect(camera.now().problem).toBeNull();
    act(() => camera.now().retry());
    await vi.waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(2));
    expect(camera.now().problem).toBeNull();
    camera.leave();
    vi.stubGlobal("navigator", {});
    const noApi = mount(true);
    await Promise.resolve();
    expect(noApi.now()).toMatchObject({ stream: null, problem: null });
    noApi.leave();
  });

  it("RF-GE-06: «Reintentar» asks again and, once fixed, the camera shows without the problem", async () => {
    const stream = streamOf();
    getUserMedia
      .mockRejectedValueOnce(new DOMException("camera", "NotAllowedError"))
      .mockResolvedValueOnce(stream);
    const camera = mount(true);
    await vi.waitFor(() => expect(camera.now().problem).toBe("blocked"));
    act(() => camera.now().retry());
    await vi.waitFor(() => expect(camera.now().stream).toBe(stream));
    expect(camera.now().problem).toBeNull();
    camera.leave();
  });
});
