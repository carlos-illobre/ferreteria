// RF-GE-19: the photo taken with the computer's camera: one that is ready late, after another press of the shutter or with the
// window closed, is not used nor kept.
import { h, render } from "preact";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { localImages } from "@lib/image/localImages";
import { grabFrame } from "@modules/ui-kit/client/ui/CameraView/grabFrame";
import { usePhotoShot, type PhotoShot } from "./usePhotoShot";

vi.mock("@modules/ui-kit/client/ui/CameraView/grabFrame");

const live = { videoWidth: 1280, pause: vi.fn(), play: vi.fn() } as unknown as HTMLVideoElement;
const frame = new Blob(["frame"]);
// The frames asked for, each to be ready when the test says so.
let ready: (() => void)[] = [];

beforeEach(() => {
  ready = [];
  vi.mocked(grabFrame).mockImplementation(
    () => new Promise((resolve) => void ready.push(() => resolve(frame))),
  );
  vi.spyOn(localImages, "forget");
});
afterEach(() => void vi.restoreAllMocks());

const camera = (): { last: () => PhotoShot; close: () => void } => {
  const ran: PhotoShot[] = [];
  const root = {} as Element;
  const video = { current: live };
  const Probe = (): null => {
    ran.push(usePhotoShot({ sample: null, video, size: null, onUse: () => undefined }));
    return null;
  };
  render(h(Probe, null), root);
  return { last: () => ran.at(-1) as PhotoShot, close: () => render(null, root) };
};

const shots = (window: ReturnType<typeof camera>, count: number): Promise<void> =>
  vi.waitFor(() => expect(window.last().shots).toBe(count));

it("RF-GE-19: a frame discarded with a second press is not offered when it is ready", async () => {
  const window = camera();
  window.last().shoot();
  await shots(window, 1);
  window.last().shoot();
  await shots(window, 0);
  ready[0]?.();
  await vi.waitFor(() => expect(localImages.forget).toHaveBeenCalledOnce());
  expect(window.last().photo).toBeNull();
  // The next one is its own.
  window.last().shoot();
  await shots(window, 1);
  ready[1]?.();
  await vi.waitFor(() => expect(window.last().photo).toMatch(/^blob:/));
  window.close();
});

it("RF-GE-19 RNF-01: a photo ready once the window closed is forgotten", async () => {
  const window = camera();
  window.last().shoot();
  await shots(window, 1);
  // The effects of a window drawn run a moment later.
  await new Promise((resolve) => setTimeout(resolve, 150));
  window.close();
  await new Promise((resolve) => setTimeout(resolve, 150));
  ready[0]?.();
  await vi.waitFor(() => expect(localImages.forget).toHaveBeenCalledOnce());
  expect(window.last().photo).toBeNull();
});
