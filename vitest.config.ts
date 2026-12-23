// Vitest (ADR-0046): everything that is not a browser test. The frontend runs in mocks mode; coverage must be 100 %
// of the backend, the reusable modules, the shared rules, the HTTP client, the screens' stores and rules (every
// feature's .ts) and the pieces listed, the requests (api.ts) and the mocks aside: the end-to-end tests cover those.
import { defineConfig } from "vitest/config";
import { mocksMode } from "./tools/vite/mocksMode.ts";
import viteConfig from "./vite.config.ts";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;
const features = "src/frontend/features";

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
        // ADR-0047 §1: the reusable modules, tested on their own.
        "src/modules/**/*.ts",
        "src/frontend/lib/http/**/*.ts",
        // E1: the common states (RF-GE-01 to RF-GE-05) and the screens' stores.
        "src/frontend/lib/store/**/*.ts",
        // RF-US-14: the one way into the browser's storage, under the build's own prefix.
        "src/frontend/lib/storage/**/*.ts",
        // ADR-0007, ADR-0014: mode, palette, motion and the only View Transition, tested before they move to the kit.
        "src/frontend/lib/{theme,motion}/**/*.ts",
        // ADR-0055 §3: the board's moves, places and gestures (CU-03, CU-17).
        "src/frontend/lib/ui/Board/**/*.ts",
        // ADR-0055 §3: the pieces' .ts, tested before they move to the kit (the board apart).
        "src/frontend/lib/ui/{Toast,Overlay,Popover,Calendar,ViewSwitch,Segmented,CameraView}/**/*.ts",
        "src/frontend/lib/ui/{useRowAdded,useScreenTitle,useViewport,useLayer,useExit,useFlash,useAfterDelay,useAutoFocus,dataOf}/**/*.ts",
        "src/frontend/app/frame/frameAlerts.ts",
        // RF-US-22: what the person may open and do, from the session's permissions.
        "src/frontend/domain/Access/**/*.ts",
        "src/frontend/app/{menu,menuScreens,menuEntryOf,shownMenu,homeScreen,lackingOf,grantAskOf,namedLacking}.ts",
        "src/frontend/app/frame/createReportOpening.ts",
        "src/frontend/lib/image/captureMarks.ts",
        // What any screen changes of a product, and a product to its supplier's order.
        "src/frontend/domain/ProductEdits/**/*.ts",
        "src/frontend/domain/OrderAdd/**/*.ts",
        `${features}/**/*.ts`,
      ],
      exclude: [
        "**/*.test.ts",
        `${features}/*/api.ts`,
        "src/frontend/domain/ProductEdits/productEditsApi.ts",
        "src/frontend/domain/OrderAdd/orderAddApi.ts",
        "**/mocks/**",
      ],
      thresholds: { 100: true },
      reporter: [["text", { skipFull: true }]],
    },
  },
});
