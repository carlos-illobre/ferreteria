// Enforces src/CONVENTIONS.md: limits, exports and folder dependencies (ADR-0008, ADR-0012, ADR-0020,
// ADR-0022 §7).
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const noImport = (groups, message) => ["error", { patterns: [{ group: groups, message }] }];

// Backend: never the frontend; another top folder only through @backend and only a common one (app, db,
// daily, reading); raw SQL and the drivers only in db/. A relative import that climbs out of the file's
// top folder is caught by depth, since ESLint replaces (not merges) no-restricted-imports per file.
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
        ],
        "shared is plain TypeScript for frontend and backend: no UI, no Preact.",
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
          "**/backend/**",
          "@backend/*",
        ],
        "lib is product-agnostic: it cannot import domain, app, features, shared (but @shared/dates and @shared/money) or backend.",
      ),
    },
  },
  {
    files: ["src/frontend/domain/**"],
    rules: {
      "no-restricted-imports": noImport(
        ["@app/*", "@features/*", "**/app/**", "**/features/**", "**/backend/**", "@backend/*"],
        "domain imports only from @lib, @shared and itself (ADR-0012).",
      ),
    },
  },
  {
    files: ["src/frontend/app/**"],
    rules: {
      "no-restricted-imports": noImport(
        ["**/backend/**", "@backend/*"],
        "The frontend never imports the backend: it talks to it through api.ts.",
      ),
    },
  },
  {
    files: ["src/frontend/features/**"],
    rules: {
      "no-restricted-imports": noImport(
        ["@app/*", "@features/*", "**/backend/**", "@backend/*"],
        "A feature imports only from @lib, @domain, @shared and its own folder (relative).",
      ),
    },
  },
  ...backendDepths,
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
  {
    // Mocks are throwaway: no size or complexity limits.
    files: ["src/frontend/features/*/mocks/**", "src/frontend/domain/mocks/**"],
    rules: { "max-lines": "off", "max-lines-per-function": "off", complexity: "off" },
  },
);
