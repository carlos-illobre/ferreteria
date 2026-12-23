// A window (dialog or sheet, ADR-0009): Esc closes it (lineamientos «Estilo») and, closing, its backdrop fades out and
// its box plays the way out (ADR-0014).
import { afterEach, describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { useExit } from "../useExit/useExit";
import { useLayer } from "../useLayer/useLayer";
import { useOverlayLayer } from "./useOverlayLayer";

vi.mock("../useLayer/useLayer", () => ({ useLayer: vi.fn() }));
vi.mock("../useExit/useExit", () => ({ useExit: vi.fn() }));

afterEach(() => {
  vi.clearAllMocks();
});

describe("useOverlayLayer", () => {
  it("lineamientos «Estilo»: Esc closes the window with what it was given", () => {
    const onClose = vi.fn();
    runHook(() =>
      useOverlayLayer({ current: null }, { look: { isIn: "in", isOut: "out" }, ms: 260, onClose }),
    );
    expect(useLayer).toHaveBeenCalledExactlyOnceWith(onClose);
  });

  it("ADR-0014: the backdrop fades out and the box plays its own way out, both for as long as the window says", () => {
    const box = { current: null };
    const backdrop = runHook(() =>
      useOverlayLayer(box, { look: { isIn: "in", isOut: "out" }, ms: 280, onClose: () => undefined }),
    );
    expect(vi.mocked(useExit).mock.calls).toEqual([
      [backdrop, { isIn: "in", ms: 280 }],
      [box, { isIn: "in", isOut: "out", ms: 280 }],
    ]);
  });
});
