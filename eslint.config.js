// Enforces src/CONVENTIONS.md: limits, exports and folder dependencies (ADR-0008).
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const noImport = (groups, message) => ["error", { patterns: [{ group: groups, message }] }];

export default tseslint.config(
  { ignores: ["dist", "docs", "tools", "node_modules"] },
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
      "no-restricted-exports": ["error", { restrictDefaultExports: { direct: true, named: true, defaultFrom: true, namedFrom: true, namespaceFrom: true } }],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: ["src/lib/**"],
    rules: { "no-restricted-imports": noImport(["@app/*", "@features/*", "**/app/**", "**/features/**"], "lib is product-agnostic: it cannot import app or features.") },
  },
  {
    files: ["src/features/**"],
    rules: { "no-restricted-imports": noImport(["@app/*", "@features/*"], "A feature imports only from @lib and its own folder (relative).") },
  },
  {
    // Los mocks son descartables: sin límites de tamaño ni de complejidad.
    files: ["src/features/*/mocks/**"],
    rules: { "max-lines": "off", "max-lines-per-function": "off", complexity: "off" },
  },
);
