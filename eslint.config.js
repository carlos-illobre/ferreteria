// Enforces src/CONVENTIONS.md: limits, exports and folder dependencies (ADR-0008, ADR-0012, ADR-0020,
// ADR-0022 §7, ADR-0047 §1).
import { readdirSync, readFileSync } from "node:fs";
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const noImport = (groups, message) => ["error", { patterns: [{ group: groups, message }] }];

// Backend: never the frontend; another top folder only through @backend and only a common one (app, db,
// daily, reading); raw SQL and the drivers only in db/. A relative import that climbs out of the file's
// top folder is caught by depth, since ESLint replaces (not merges) no-restricted-imports per file.
// A reusable module's server and migrations are only for the backend: the rest imports its shared/ alone.
const moduleServer = ["@modules/*/server/*", "@modules/*/migrations/*", "**/modules/*/server/*"];

// ADR-0047 §1: a module under src/modules knows nothing of the application nor of another module. It imports
// itself (relative, never above its folder), kysely (no raw SQL), hono and valibot; its shared/, only itself and
// valibot, since the screens load it. Its tests (and its fixtures) may also use vitest, better-sqlite3 and sql.
// ADR-0053 §1: its server/ also the libraries its README lists for it; its client/, only itself, its shared/,
// Preact, @preact/signals and the libraries its README lists for it.
const commonPackages = ["kysely", "hono", "valibot"];
const testPackages = ["vitest", "better-sqlite3"];
const escaped = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const anyOf = (names) => names.map(escaped).join("|");
const aboveModule = {
  regex: "^(\\.\\./){2}",
  message: "A module never imports above its own folder (ADR-0047 §1).",
};

const moduleImports = ({ isShared, isTest, libraries = [] }) => [
  "error",
  {
    paths: isTest
      ? []
      : [{ name: "kysely", importNames: ["sql"], message: "A module writes no raw SQL (ADR-0047 §2)." }],
    patterns: [
      {
        regex: isShared
          ? "^(?!\\./[^/]+$|valibot$)"
          : `^(?!\\.{1,2}/|(${anyOf([...commonPackages, ...libraries, ...(isTest ? testPackages : [])])})(/|$))`,
        message: isShared
          ? "A module's shared/ imports only itself and valibot (ADR-0047 §1)."
          : "A module imports only itself, kysely, hono, valibot and the libraries its README lists (ADR-0047 §1, ADR-0053 §1).",
      },
      aboveModule,
    ],
  },
];
const clientImports = ({ isTest, libraries }) => [
  "error",
  {
    patterns: [
      {
        regex: `^(?!\\./|\\.\\./shared/|(${anyOf(["preact", "@preact/signals", ...libraries, ...(isTest ? ["vitest"] : [])])})(/|$))`,
        message:
          "A module's client/ imports only itself, its shared/, Preact, @preact/signals and the libraries its README lists (ADR-0053 §1).",
      },
      aboveModule,
    ],
  },
];
const moduleTests = ["src/modules/*/**/*.test.ts", "src/modules/*/server/*Fixtures.ts"];

// ADR-0053 §1: the libraries a module uses beyond the common ones, as its README lists them under «## Libraries», one
// line per folder: «- `server/`: `node:crypto`, `openid-client`».
const modulesDir = new URL("./src/modules/", import.meta.url);
const librariesOf = (module) => {
  const readme = readFileSync(new URL(`${module}/README.md`, modulesDir), "utf8");
  const section = readme.split(/^## Libraries$/m)[1]?.split(/^## /m)[0] ?? "";
  const libraries = { server: [], client: [] };
  for (const [, folder, list] of section.matchAll(/^- `(server|client)\/`: (.+)$/gm)) {
    libraries[folder] = [...list.matchAll(/`([^`]+)`/g)].map(([, name]) => name);
  }
  return libraries;
};
const moduleLibraryRules = readdirSync(modulesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap(({ name }) => {
    const { server, client } = librariesOf(name);
    const at = `src/modules/${name}`;
    const rule = (value) => ({ "no-restricted-imports": value });
    return [
      {
        files: [`${at}/server/**/*.ts`],
        ignores: moduleTests,
        rules: rule(moduleImports({ isShared: false, isTest: false, libraries: server })),
      },
      {
        files: [`${at}/server/**/*.test.ts`, `${at}/server/*Fixtures.ts`],
        rules: rule(moduleImports({ isShared: false, isTest: true, libraries: server })),
      },
      {
        files: [`${at}/client/**/*.{ts,tsx}`],
        ignores: moduleTests,
        rules: rule(clientImports({ isTest: false, libraries: client })),
      },
      {
        files: [`${at}/client/**/*.test.ts`],
        rules: rule(clientImports({ isTest: true, libraries: client })),
      },
    ];
  });

// ADR-0052 §5, §7: the anomalies module's client/ is DOM TypeScript without a framework: it imports only itself and its
// shared/ (its tests also vitest). Only this module: other modules' client/ keep the rule above.
const anomaliesClientImports = (isTest) => [
  "error",
  {
    patterns: [
      {
        regex: `^(?!\\./|\\.\\./shared/${isTest ? "|vitest$" : ""})`,
        message:
          "The anomalies module's client/ imports only itself and its shared/, no framework (ADR-0052 §7).",
      },
      aboveModule,
    ],
  },
];
const anomaliesClientRules = [
  {
    files: ["src/modules/anomalies/client/**/*.{ts,tsx}"],
    ignores: moduleTests,
    rules: { "no-restricted-imports": anomaliesClientImports(false) },
  },
  {
    files: ["src/modules/anomalies/client/**/*.test.ts"],
    rules: { "no-restricted-imports": anomaliesClientImports(true) },
  },
];

const backendFrontend = [
  "@lib/*",
  "@domain/*",
  "@app/*",
  "@features/*",
  "**/frontend/**",
  "preact",
  "preact/*",
];
const backendImports = ({ depth, isDb }) => [
  "error",
  {
    paths: isDb
      ? []
      : [
          {
            name: "kysely",
            importNames: ["sql"],
            message: "Raw SQL lives only in src/backend/db/ (ADR-0022).",
          },
        ],
    patterns: [
      { group: backendFrontend, message: "The backend never imports the frontend (ADR-0020)." },
      {
        regex: "^@modules/[^/]+/(?!(server|shared)/)",
        message: "The backend imports a module's server/ and shared/ only (ADR-0047 §1).",
      },
      {
        regex: "^@backend/(?!(app|db|daily|reading)/)",
        message:
          "A backend folder imports only the common ones: @backend/app, db, daily, reading (ADR-0020).",
      },
      {
        regex: `^(\\.\\./){${depth}}`,
        message: "Import another backend folder through its @backend alias, never with a relative path.",
      },
      ...(isDb
        ? []
        : [
            {
              group: ["better-sqlite3", "pg"],
              message: "Database drivers live only in src/backend/db/ (ADR-0022).",
            },
          ]),
    ],
  },
];
const backendDepths = [1, 2, 3, 4].flatMap((depth) =>
  [false, true].map((isDb) => {
    const top = isDb ? "src/backend/db/" : "src/backend/*/";
    return {
      files: [`${top}${"*/".repeat(depth - 1)}*.ts`],
      ...(isDb ? {} : { ignores: ["src/backend/db/**"] }),
      rules: { "no-restricted-imports": backendImports({ depth, isDb }) },
    };
  }),
);

// ADR-0008: a feature imports only from @lib, @domain, @shared, a module's shared/ and its own folder. A relative
// import that climbs out of the feature's folder (into another feature) is caught by depth.
const featureMessage =
  "A feature imports only from @lib, @domain, @shared, a module's shared/ and its own folder (relative).";
const featureDepths = [1, 2, 3, 4].map((depth) => ({
  files: [`src/frontend/features/*/${"*/".repeat(depth - 1)}*.{ts,tsx}`],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: ["@app/*", "@features/*", "**/backend/**", "@backend/*", ...moduleServer],
            message: featureMessage,
          },
          { regex: `^(\\.\\./){${depth}}`, message: featureMessage },
        ],
      },
    ],
  },
}));

// ADR-0051 §1: the bpmn module's own import rule. Its shared/ also reads XML with saxen; its client/ draws an
// editor with preact and @preact/signals (the one module client/ with a framework). Each part imports itself;
// server/ and client/ also the module's shared/; tests and fixtures also vitest, better-sqlite3, sql and the
// module's fixtures/. Never above the module's folder, never the application or another module.
const bpmnPackages = {
  shared: "valibot|saxen",
  server: "valibot|saxen|kysely",
  client: "preact|@preact/signals",
};
const bpmnImports = ({ part, depth, isTest }) => {
  const packages = `${bpmnPackages[part]}${isTest ? "|vitest|better-sqlite3" : ""}`;
  const siblings = [...(part === "shared" ? [] : ["shared"]), ...(isTest ? ["fixtures"] : [])];
  const leave = siblings.length ? `(?!(${siblings.join("|")})/)` : "";
  const reach = siblings.map((folder) => ` and the module's ${folder}/`).join("");
  return [
    "error",
    {
      paths:
        isTest || part !== "server"
          ? []
          : [{ name: "kysely", importNames: ["sql"], message: "A module writes no raw SQL (ADR-0047 §2)." }],
      patterns: [
        {
          regex: `^(?!\\.{1,2}/|(${packages})(/|$))`,
          message: `The bpmn module's ${part}/ imports only the module and ${packages.replaceAll("|", ", ")} (ADR-0051 §1).`,
        },
        {
          regex: `^(\\.\\./){${depth}}${leave}`,
          message: `The bpmn module's ${part}/ imports only itself${reach} (ADR-0051 §1).`,
        },
      ],
    },
  ];
};
const bpmnTestFiles = ["*.test.ts", "*Fixtures.ts"];
const bpmnRules = [false, true].flatMap((isTest) =>
  ["shared", "server", "client"].flatMap((part) =>
    [1, 2].map((depth) => {
      const folder = `src/modules/bpmn/${part}/${"*/".repeat(depth - 1)}`;
      return {
        files: isTest ? bpmnTestFiles.map((name) => folder + name) : [`${folder}*.{ts,tsx}`],
        rules: { "no-restricted-imports": bpmnImports({ part, depth, isTest }) },
      };
    }),
  ),
);

export default tseslint.config(
  { ignores: ["dist", "docs", "tools", "node_modules", "test-results", "playwright-report"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      complexity: ["error", 5],
      "max-depth": ["error", 2],
      "max-params": ["error", 3],
      "max-lines-per-function": ["error", { max: 40, skipBlankLines: true, skipComments: true }],
      "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
      "no-restricted-exports": [
        "error",
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  // RF-US-14: the browser's storage only through lib/storage (localValue, sessionValue), so every key carries the
  // build's prefix and «Empezar de nuevo» forgets them all and nothing else.
  {
    files: ["src/frontend/**/*.{ts,tsx}"],
    ignores: ["src/frontend/lib/storage/**", "src/**/*.test.ts", "src/frontend/features/login/testSignIn.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "localStorage", message: "Use localValue (@lib/storage/localValue)." },
        { name: "sessionStorage", message: "Use sessionValue (@lib/storage/sessionValue)." },
      ],
    },
  },
  {
    files: ["src/shared/**"],
    rules: {
      "no-restricted-imports": noImport(
        [
          "@lib/*",
          "@domain/*",
          "@app/*",
          "@features/*",
          "**/frontend/**",
          "**/backend/**",
          "@backend/*",
          "preact",
          "preact/*",
          "@preact/*",
          ...moduleServer,
        ],
        "shared is plain TypeScript for frontend and backend: no UI, no Preact, no module server.",
      ),
    },
  },
  {
    files: ["src/frontend/lib/**"],
    rules: {
      "no-restricted-imports": noImport(
        [
          "@domain/*",
          "@app/*",
          "@features/*",
          "@shared/*",
          // The generic parts of shared lib may use: date functions (days as ISO strings) and money texts.
          "!@shared/dates",
          "!@shared/money",
          "**/domain/**",
          "**/app/**",
          "**/features/**",
          "**/shared/**",
          // ADR-0054 §3: modules are the lowest layer, so lib may use a module's shared/ (the protocol of the API).
          "!@modules/*/shared/*",
          "**/backend/**",
          "@backend/*",
          ...moduleServer,
        ],
        "lib is product-agnostic: it cannot import domain, app, features, shared (but @shared/dates, @shared/money and a module's shared/) or backend.",
      ),
    },
  },
  {
    files: ["src/frontend/domain/**"],
    rules: {
      "no-restricted-imports": noImport(
        [
          "@app/*",
          "@features/*",
          "**/app/**",
          "**/features/**",
          "**/backend/**",
          "@backend/*",
          ...moduleServer,
        ],
        "domain imports only from @lib, @shared, a module's shared/ and itself (ADR-0012, ADR-0047).",
      ),
    },
  },
  {
    files: ["src/frontend/app/**"],
    rules: {
      "no-restricted-imports": noImport(
        ["**/backend/**", "@backend/*", ...moduleServer],
        "The frontend never imports the backend nor a module's server: it talks to them through api.ts.",
      ),
    },
  },
  ...featureDepths,
  ...backendDepths,
  {
    files: ["src/modules/**/*.ts"],
    rules: { "no-restricted-imports": moduleImports({ isShared: false, isTest: false }) },
  },
  {
    files: ["src/modules/*/shared/*.ts"],
    ignores: moduleTests,
    rules: { "no-restricted-imports": moduleImports({ isShared: true, isTest: false }) },
  },
  {
    files: moduleTests,
    rules: { "no-restricted-imports": moduleImports({ isShared: false, isTest: true }) },
  },
  ...moduleLibraryRules,
  ...anomaliesClientRules,
  {
    // A test is a table of cases inside describe(): the function limit would only split the table.
    files: ["src/**/*.test.ts"],
    rules: { "max-lines-per-function": "off" },
  },
  {
    // The visual tests keep the same limits; a spec's test.describe callback only groups tests.
    files: ["tests/**/*.ts"],
    rules: {
      complexity: ["error", 5],
      "max-depth": ["error", 2],
      "max-params": ["error", 3],
      "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: ["tests/**/*.ts"],
    ignores: ["tests/**/*.spec.ts"],
    rules: { "max-lines-per-function": ["error", { max: 40, skipBlankLines: true, skipComments: true }] },
  },
  ...bpmnRules,
  {
    // Mocks are throwaway: no size or complexity limits.
    files: ["src/frontend/features/*/mocks/**", "src/frontend/domain/mocks/**"],
    rules: { "max-lines": "off", "max-lines-per-function": "off", complexity: "off" },
  },
);
