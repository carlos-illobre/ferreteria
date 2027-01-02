// Vitest (ADR-0046): everything that is not a browser test. The frontend runs in mocks mode; coverage must be 100 %
// of the backend, the reusable modules, the shared rules, the HTTP client, the screens' stores and rules (every
// feature's .ts) and the pieces listed, the requests (api.ts) and the mocks aside: the end-to-end tests cover those.
import { configDefaults, defineConfig } from "vitest/config";
import { apartCode } from "./tools/vite/apartCode.ts";
import { mocksMode } from "./tools/vite/mocksMode.ts";
import viteConfig from "./vite.config.ts";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;
const features = "src/frontend/features";

const alias = { ...viteConfig.resolve?.alias, "@backend": dir("./src/backend") };

export default defineConfig({
  plugins: [mocksMode(), apartCode(alias)],
  resolve: { alias },
  test: {
    include: ["src/**/*.test.ts"],
    // The tests that time a requirement's number (*Speed.test.ts) run apart, without coverage, which slows the code
    // several times over (vitest.speed.config.ts); every line they run is covered by the others.
    exclude: [...configDefaults.exclude, "src/**/*Speed.test.ts"],
    passWithNoTests: true,
    globalSetup: ["./tools/python/tellMissing.ts"],
    coverage: {
      provider: "v8",
      include: [
        "src/backend/**/*.ts",
        "src/shared/**/*.ts",
        // ADR-0047 §1, ADR-0055 §3: the reusable modules, tested on their own (the kit's pieces, theme, storage and
        // store among them).
        "src/modules/**/*.ts",
        "src/frontend/lib/http/**/*.ts",
        // RF-GE-13: what leaving asks about.
        "src/frontend/lib/router/{leaveGuard,guardHistory}.ts",
        // ADR-0030 §1 §3: the event channel and the states it keeps.
        "src/frontend/lib/events/**/*.ts",
        // RF-PR-12 RF-VP-15: what the eye hides.
        "src/frontend/lib/privacy/hiddenText.ts",
        "src/frontend/app/frame/frameAlerts.ts",
        // RF-US-29: confirming who acts, on the phone and on the computer.
        "src/frontend/app/confirmAgain.ts",
        "src/frontend/app/frame/{useFingerprintConfirm,useConfirmCode,useConnectPhone}.ts",
        // RF-US-22: what the person may open and do, from the session's permissions.
        "src/frontend/domain/Access/**/*.ts",
        // RF-US-18 RF-US-29: which roles one may give or take, and what it asks.
        "src/frontend/domain/RoleGiving/**/*.ts",
        // RF-VE-14: what the finder shows first.
        "src/frontend/domain/ProductFinder/{searchProducts,typedProducts,matchQuality,typedWord,searchTextOf,markedParts}.ts",
        // RF-VE-21: listening to whoever speaks, and the search it ends in.
        "src/frontend/domain/Voice/**/*.ts",
        // RNF-29 (S6 UI-2, UI-4): what the tab keeps for a person, only for that person.
        "src/frontend/domain/KeptForPerson/**/*.ts",
        // ADR-0029 §1: the copy of the catalog on the device.
        "src/frontend/domain/DeviceCatalog/{catalogStore,catalogPack,mergeRows}.ts",
        "src/frontend/app/{nextPage,menu,canOpen,menuScreens,menuEntryOf,shownMenu,homeScreen,lackingOf,grantAskOf,namedLacking,showsSalaries,environment,dropLost,screenPlace,signedOutElsewhere,accountNow,turns,holdFailures,leaving,removedAccount,unsavedTexts}.ts",
        // RF-TE-19: where «Otras cosas» goes.
        "src/frontend/app/keyboard/{placeMore,letterSpot,followShortcuts}.ts",
        // RF-TE-21, ADR-0058 §3: the factory keys of the shortcuts, and what each person sees of them.
        "src/frontend/domain/Shortcuts/**/*.ts",
        // ADR-0006: the windows out of the first load.
        "src/frontend/domain/WindowsApart/**/*.ts",
        // ADR-0034 §9: a photo seen while it is read.
        "src/frontend/domain/ReceiptUpload/{readPhoto,liveReading}.ts",
        "src/frontend/domain/LiveReading/**/*.ts",
        // RF-VE-15: whether they confirm before charging.
        "src/frontend/domain/ChargeAsk/**/*.ts",
        "src/frontend/app/{canOpenPlace,movedScreen}.ts",
        // RF-AN-05: the page's uncaught errors.
        "src/frontend/app/screenErrors.ts",
        // ADR-0036 §6: a kept file of the app that was not the published one.
        "src/frontend/app/keptFiles.ts",
        "src/frontend/app/frame/createReportOpening.ts",
        "src/frontend/lib/image/captureMarks.ts",
        // RF-RS-49 RF-RS-74: the drawn pages of a receipt, and out of the memory.
        "src/frontend/lib/pdf/{createPageHold,createRedraw}.ts",
        // What any screen changes of a product, and a product to its supplier's order.
        "src/frontend/domain/ProductEdits/**/*.ts",
        "src/frontend/domain/OrderAdd/**/*.ts",
        // RF-LP-23 RF-LP-24: a product in its supplier's sheet, and its price in doubt.
        "src/frontend/domain/ProductRow/**/*.ts",
        "src/frontend/app/sheetNotices.ts",
        `${features}/**/*.ts`,
      ],
      exclude: [
        "**/*.test.ts",
        `${features}/*/api.ts`,
        "src/frontend/domain/ProductEdits/productEditsApi.ts",
        "src/frontend/domain/OrderAdd/orderAddApi.ts",
        "src/frontend/domain/ProductRow/productRowApi.ts",
        "**/mocks/**",
      ],
      thresholds: { 100: true },
      reporter: [["text", { skipFull: true }]],
    },
  },
});
