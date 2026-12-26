// The tests that time a requirement's number (RF-PN-21, RF-AU-21: «*Speed.test.ts»), apart from the rest and without
// coverage: coverage counts every branch and slows the code several times over, so a time measured under it says
// more about the counting than about the code. Same thresholds as written in each test; «Revisión» needs them green
// (its job «velocidad»), and pnpm test runs them after the others.
import { configDefaults, defineConfig } from "vitest/config";
import baseConfig from "./vitest.config.ts";

export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,
    include: ["src/**/*Speed.test.ts"],
    exclude: [...configDefaults.exclude],
    coverage: { enabled: false },
  },
});
