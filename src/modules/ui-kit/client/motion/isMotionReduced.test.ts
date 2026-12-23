// ADR-0014, RF-CF-01: every animation stops with the person's motion setting or the system's reduced motion.
import { afterEach, describe, expect, it, vi } from "vitest";
import { isMotionReduced } from "./isMotionReduced";

const page = ({ motion, isReduced }: { motion?: string; isReduced: boolean }): void => {
  vi.stubGlobal("document", { documentElement: { dataset: motion ? { motion } : {} } });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" && isReduced,
  }));
};

afterEach(() => vi.unstubAllGlobals());

describe("isMotionReduced", () => {
  it("ADR-0014: animations run when neither the person nor the system turned them off", () => {
    page({ isReduced: false });
    expect(isMotionReduced()).toBe(false);
  });

  it("RF-CF-01: «Animaciones» off in Configuración stops them", () => {
    page({ motion: "off", isReduced: false });
    expect(isMotionReduced()).toBe(true);
  });

  it("ADR-0014: the system's reduced motion stops them too", () => {
    page({ isReduced: true });
    expect(isMotionReduced()).toBe(true);
  });
});
