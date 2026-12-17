// Vitest (ADR-0046): everything that is not a browser test. The frontend runs in mocks mode; coverage must
// be 100 % of what the plan lists, and a feature joins it by itself once its api.ts calls the backend (@lib/http).
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { mocksMode } from "./tools/vite/mocksMode.ts";
import viteConfig from "./vite.config.ts";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;
const features = "src/frontend/features";
const isConnected = (feature: string): boolean =>
  readFileSync(`${features}/${feature}/api.ts`, "utf8").includes("@lib/http");
const connected = readdirSync(features).filter(isConnected);

export default defineConfig({
  plugins: [mocksMode()],
  resolve: { alias: { ...viteConfig.resolve?.alias, "@backend": dir("./src/backend") } },
  test: {
    include: ["src/**/*.test.ts"],
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      include: [
        "src/backend/**/*.ts",
        "src/shared/**/*.ts",
        "src/frontend/lib/http/**/*.ts",
        // E1: the common states (RF-GE-01 to RF-GE-05) and the screens' stores.
        "src/frontend/lib/store/**/*.ts",
        "src/frontend/lib/ui/Toast/sendWithUndo.ts",
        "src/frontend/app/frame/frameAlerts.ts",
        "src/frontend/app/frame/createReportOpening.ts",
        "src/frontend/lib/image/captureMarks.ts",
        // K2: what any screen changes of a product (its requests, like a feature's api.ts, are left out).
        "src/frontend/domain/ProductEdits/**/*.ts",
        ...connected.map((feature) => `${features}/${feature}/**/*.ts`),
      ],
      exclude: [
        "**/*.test.ts",
        `${features}/*/api.ts`,
        "src/frontend/domain/ProductEdits/productEditsApi.ts",
        "**/mocks/**",
      ],
      thresholds: { 100: true },
      reporter: [["text", { skipFull: true }]],
    },
  },
});
