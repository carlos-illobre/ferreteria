// The capture of the screen (RF-EM-01, ADR-0038): the busy state of the report button is not in it; the button is
// drawn as it was before the tap.
import { describe, expect, it } from "vitest";
import { isLeftOut, restoreInClone } from "./captureMarks";

const element = (capture?: string): HTMLElement =>
  ({ dataset: capture ? { capture } : {}, style: { opacity: "0" } }) as unknown as HTMLElement;
const text = { data: "Vender" } as unknown as Node;

describe("captureMarks", () => {
  it("RF-EM-01: the spinner of a busy button is left out of the capture; the rest is drawn", () => {
    expect(isLeftOut(element("skip"))).toBe(true);
    expect(isLeftOut(element("restore"))).toBe(false);
    expect(isLeftOut(element())).toBe(false);
    expect(isLeftOut(text)).toBe(false);
  });

  it("RF-EM-01, ADR-0038 §4: a camera's video is left out", () => {
    expect(isLeftOut({ dataset: {}, nodeName: "VIDEO" } as unknown as Node)).toBe(true);
  });

  it("RF-EM-01: the icon hidden while busy shows in the capture as before the tap; nothing else changes", () => {
    const icon = element("restore");
    const other = element();
    restoreInClone(icon);
    restoreInClone(other);
    restoreInClone(text);
    expect(icon.style.opacity).toBe("1");
    expect(other.style.opacity).toBe("0");
  });
});
