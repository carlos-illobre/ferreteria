// Enforces src/CONVENTIONS.md: limits, exports and folder dependencies (ADR-0008, ADR-0012, ADR-0020,
// ADR-0022 §7, ADR-0047 §1, ADR-0055 §1, §3).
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

// ADR-0055 §1: a module may import the shared/ of the leaf modules its README declares («**Depends on:** `es-ar`»).
// The alternative it adds to a rule's «anything but» regex.
const leafShared = (leaves = []) => (leaves.length ? `|@modules/(${anyOf(leaves)})/shared/[^/]+$` : "");

const moduleImports = ({ isShared, isTest, libraries = [], leaves = [] }) => [
  "error",
  {
    paths: isTest
      ? []
      : [{ name: "kysely", importNames: ["sql"], message: "A module writes no raw SQL (ADR-0047 §2)." }],
    patterns: [
      {
        regex: isShared
          ? `^(?!\\./[^/]+$|valibot$${leafShared(leaves)})`
          : `^(?!\\.{1,2}/|(${anyOf([...commonPackages, ...libraries, ...(isTest ? testPackages : [])])})(/|$)${leafShared(leaves)})`,
        message: isShared
          ? "A module's shared/ imports only itself, valibot and the shared/ of the leaf modules its README declares (ADR-0047 §1, ADR-0055 §1)."
          : "A module imports only itself, kysely, hono, valibot, the libraries its README lists and the shared/ of the leaf modules it declares (ADR-0047 §1, ADR-0053 §1, ADR-0055 §1).",
      },
      aboveModule,
    ],
  },
];
// ADR-0055 §3: a module's client/ may have subfolders (the kit's theme/, store/, ui/<Name>/), so «never above its
// folder» is measured by depth, as in src/backend: from a file `depth` folders below the module's root, up to
// depth - 1 steps stay inside client/, `depth` steps reach only the module's shared/, one more leaves the module.
const clientImports = ({ isTest, libraries, leaves, depth }) => {
  const inside = depth > 1 ? `|(\\.\\./){1,${depth - 1}}(?!\\.\\./)` : "";
  const packages = anyOf(["preact", "@preact/signals", ...libraries, ...(isTest ? ["vitest"] : [])]);
  return [
    "error",
    {
      patterns: [
        {
          regex: `^(?!\\./${inside}|(\\.\\./){${depth}}shared/|(${packages})(/|$)${leafShared(leaves)})`,
          message:
            "A module's client/ imports only itself, its shared/, Preact, @preact/signals, the libraries its README lists and the shared/ of the leaf modules it declares; nothing else of the frontend (ADR-0053 §1, ADR-0055 §1, §3).",
        },
        { regex: `^(\\.\\./){${depth + 1}}`, message: aboveModule.message },
      ],
    },
  ];
};
const clientDepths = [1, 2, 3, 4];
const moduleTests = [
  "src/modules/*/**/*.test.ts",
  "src/modules/*/server/*Fixtures.ts",
  "src/modules/*/client/**/*Fixtures.ts",
];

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
// ADR-0055 §1: the modules a module depends on, as its README declares them on its «**Depends on:**» line. A leaf
// module declares none; a module may depend only on leaf modules.
const moduleNames = readdirSync(modulesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name);
const dependsOn = (module) => {
  const readme = readFileSync(new URL(`${module}/README.md`, modulesDir), "utf8");
  const line = readme.match(/^\*\*Depends on:\*\* (.+)$/m)?.[1] ?? "";
  return [...line.matchAll(/`([^`]+)`/g)].map(([, name]) => name);
};
const leavesOf = (module) =>
  dependsOn(module).map((leaf) => {
    if (!moduleNames.includes(leaf) || dependsOn(leaf).length) {
      throw new Error(`${module} depends on ${leaf}, which is not a leaf module (ADR-0055 §1).`);
    }
    return leaf;
  });

const moduleLibraryRules = moduleNames.flatMap((name) => {
  const { server, client } = librariesOf(name);
  const leaves = leavesOf(name);
  const at = `src/modules/${name}`;
  const rule = (value) => ({ "no-restricted-imports": value });
  return [
    {
      files: [`${at}/shared/*.ts`],
      ignores: moduleTests,
      rules: rule(moduleImports({ isShared: true, isTest: false, leaves })),
    },
    {
      files: [`${at}/shared/*.test.ts`],
      rules: rule(moduleImports({ isShared: false, isTest: true, leaves })),
    },
    {
      files: [`${at}/server/**/*.ts`],
      ignores: moduleTests,
      rules: rule(moduleImports({ isShared: false, isTest: false, libraries: server, leaves })),
    },
    {
      files: [`${at}/server/**/*.test.ts`, `${at}/server/*Fixtures.ts`],
      rules: rule(moduleImports({ isShared: false, isTest: true, libraries: server, leaves })),
    },
    ...clientDepths.flatMap((depth) => {
      const folder = `${at}/client/${"*/".repeat(depth - 1)}`;
      return [
        {
          files: [`${folder}*.{ts,tsx}`],
          ignores: moduleTests,
          rules: rule(clientImports({ isTest: false, libraries: client, leaves, depth })),
        },
        {
          files: [`${folder}*.test.ts`, `${folder}*Fixtures.ts`],
          rules: rule(clientImports({ isTest: true, libraries: client, leaves, depth })),
        },
      ];
    }),
  ];
});

// ADR-0052 §5, §7, ADR-0058 §6, ADR-0060 §9: the client/ of these modules is DOM TypeScript without a framework: it imports
// only itself and its shared/ (its tests also vitest and fake-indexeddb, a browser's database in Node). Only these: other modules' client/ keep the rule above.
const plainClients = ["anomalies", "keyboard-navigation", "offline-queue", "shortcuts"];
const plainClientImports = (isTest) => [
  "error",
  {
    patterns: [
      {
        regex: `^(?!\\./|\\.\\./shared/${isTest ? "|vitest$|fake-indexeddb(/|$)" : ""})`,
        message:
          "This module's client/ imports only itself and its shared/, no framework (ADR-0052 §7, ADR-0058 §6, ADR-0060 §9).",
      },
      aboveModule,
    ],
  },
];
const plainClientRules = [
  {
    files: plainClients.map((name) => `src/modules/${name}/client/**/*.{ts,tsx}`),
    ignores: moduleTests,
    rules: { "no-restricted-imports": plainClientImports(false) },
  },
  {
    files: plainClients.flatMap((name) =>
      ["*.test.ts", "*Fixtures.ts"].map((file) => `src/modules/${name}/client/**/${file}`),
    ),
    rules: { "no-restricted-imports": plainClientImports(true) },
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
  // RF-US-14: the browser's storage only through the kit's client/storage (localValue, sessionValue), so every key
  // carries the build's prefix and «Empezar de nuevo» forgets them all and nothing else.
  {
    files: ["src/frontend/**/*.{ts,tsx}", "src/modules/ui-kit/**/*.{ts,tsx}"],
    ignores: [
      "src/modules/ui-kit/client/storage/**",
      "src/**/*.test.ts",
      "src/frontend/features/login/testSignIn.ts",
    ],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "localStorage", message: "Use localValue (@modules/ui-kit/client/storage/localValue)." },
        {
          name: "sessionStorage",
          message: "Use sessionValue (@modules/ui-kit/client/storage/sessionValue).",
        },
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
          "@modules/*/client/*",
        ],
        "shared is plain TypeScript for frontend and backend: no UI, no Preact, no module server nor client.",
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
          "**/domain/**",
          "**/app/**",
          "**/features/**",
          "**/shared/**",
          // ADR-0054 §3, ADR-0055 §1: modules are the lowest layer, so lib may use a module's shared/ (the protocol of
          // the API; the texts of amounts, numbers and days of es-ar) and the kit's client/ (theme, storage, store).
          "!@modules/*/shared/*",
          "**/backend/**",
          "@backend/*",
          ...moduleServer,
        ],
        "lib is product-agnostic: it cannot import domain, app, features, shared (but a module's shared/) or backend.",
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
  ...plainClientRules,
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
