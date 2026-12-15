// Enforces src/CONVENTIONS.md: limits, exports and folder dependencies (ADR-0008, ADR-0012).
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const noImport = (groups, message) => ["error", { patterns: [{ group: groups, message }] }];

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
          // The generic date functions (days as ISO strings) are the one part of shared lib may use.
          "!@shared/dates",
          "**/domain/**",
          "**/app/**",
          "**/features/**",
          "**/shared/**",
          "**/backend/**",
        ],
        "lib is product-agnostic: it cannot import domain, app, features, shared (but @shared/dates) or backend.",
      ),
    },
  },
  {
    files: ["src/frontend/domain/**"],
    rules: {
      "no-restricted-imports": noImport(
        ["@app/*", "@features/*", "**/app/**", "**/features/**", "**/backend/**"],
        "domain imports only from @lib, @shared and itself (ADR-0012).",
      ),
    },
  },
  {
    files: ["src/frontend/app/**"],
    rules: {
      "no-restricted-imports": noImport(
        ["**/backend/**"],
        "The frontend never imports the backend: it talks to it through api.ts.",
      ),
    },
  },
  {
    files: ["src/frontend/features/**"],
    rules: {
      "no-restricted-imports": noImport(
        ["@app/*", "@features/*", "**/backend/**"],
        "A feature imports only from @lib, @domain, @shared and its own folder (relative).",
      ),
    },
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
