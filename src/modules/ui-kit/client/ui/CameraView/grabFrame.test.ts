// The photo of a delivery note or an invoice taken with the camera (CU-13, ADR-0035 §4): the camera's current frame,
// whole, as a JPEG to shrink before it is used (ADR-0026 §1).
import { afterEach, describe, expect, it, vi } from "vitest";
import { grabFrame } from "./grabFrame";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("grabFrame", () => {
  it("CU-13: the whole frame, at the camera's size, as a JPEG of quality 0.92", async () => {
    const drawn: unknown[][] = [];
    const sizes: number[][] = [];
    const asked: unknown[] = [];
    const photo = new Blob(["frame"], { type: "image/jpeg" });
    vi.stubGlobal(
      "OffscreenCanvas",
      class {
        constructor(width: number, height: number) {
          sizes.push([width, height]);
        }
        getContext(kind: string): unknown {
          return kind === "2d" ? { drawImage: (...args: unknown[]) => drawn.push(args) } : null;
        }
        convertToBlob(options: unknown): Promise<Blob> {
          asked.push(options);
          return Promise.resolve(photo);
        }
      },
    );
    const video = { videoWidth: 1280, videoHeight: 720 } as HTMLVideoElement;
    expect(await grabFrame(video)).toBe(photo);
    expect(sizes).toEqual([[1280, 720]]);
    expect(drawn).toEqual([[video, 0, 0]]);
    expect(asked).toEqual([{ type: "image/jpeg", quality: 0.92 }]);
  });
});
