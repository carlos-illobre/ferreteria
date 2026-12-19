// lineamientos «Ingreso en la computadora» [SI], ADR-0046: in the build that talks to the backend, the sample phone
// of the computer's Ingreso still runs on mocks mode's invented data. Every import of a frontend module with a
// mocks/ twin (as tools/vite/mocksMode.ts finds it) goes through a switch that asks app/demo/demoSwitch.ts which
// one answers; app/demo/demoMocks.ts becomes the module that puts all the twins in use, loaded apart and only in
// the sample's frame. Outside it nothing changes: the real modules answer and the mocks are never fetched.
import { readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import ts from "typescript";
import type { Plugin } from "vite";

const SWITCH = "\0demo-switch:";

interface Exported {
  name: string;
  isFunction: boolean;
}

const isFunctionNode = (node: ts.Node | undefined): boolean =>
  node !== undefined && (ts.isArrowFunction(node) || ts.isFunctionExpression(node));

const isExported = (statement: ts.Statement): boolean =>
  ts.canHaveModifiers(statement) &&
  (ts.getModifiers(statement) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);

// What one statement exports (types aside). A name exported from another module is one of its functions
// (`export { discardReading } from …`).
const exportsOf = (statement: ts.Statement, source: ts.SourceFile): Exported[] => {
  if (ts.isVariableStatement(statement) && isExported(statement))
    return statement.declarationList.declarations.map((d) => ({
      name: d.name.getText(source),
      isFunction: isFunctionNode(d.initializer),
    }));
  if (ts.isFunctionDeclaration(statement) && isExported(statement) && statement.name)
    return [{ name: statement.name.text, isFunction: true }];
  if (ts.isExportDeclaration(statement) && !statement.isTypeOnly && statement.exportClause)
    return ts.isNamedExports(statement.exportClause)
      ? statement.exportClause.elements
          .filter((e) => !e.isTypeOnly)
          .map((e) => ({ name: e.name.text, isFunction: true }))
      : [];
  return [];
};

// The values a module exports, read from its source.
const valueExports = (file: string): Exported[] => {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  return source.statements.flatMap((statement) => exportsOf(statement, source));
};

// Each module of the frontend that has a mocks/ twin: its file and its twin's.
const twinsUnder = (frontend: string): Map<string, string> => {
  const twins = new Map<string, string>();
  for (const entry of readdirSync(frontend, { recursive: true, withFileTypes: true })) {
    const isMock = basename(entry.parentPath) === "mocks" && /^[^.]+\.ts$/.test(entry.name);
    const real = join(dirname(entry.parentPath), entry.name);
    if (isMock && readdirSync(dirname(real)).includes(entry.name))
      twins.set(real, join(entry.parentPath, entry.name));
  }
  return twins;
};

const keyOf = (frontend: string, file: string): string => relative(frontend, file).replace(/\.ts$/, "");

// A function asks on every call which module answers; it and its real one stay out of the build when nothing
// calls it. Any other value is a live binding that takes the twin's once the mocks are in use.
const switchCode = (props: { file: string; key: string; demoSwitch: string }): string => {
  const exported = valueExports(props.file);
  const key = JSON.stringify(props.key);
  const values = exported.filter(({ isFunction }) => !isFunction).map(({ name }) => name);
  return [
    `import { ${exported.map(({ name }) => `${name} as real_${name}`).join(", ")} } from ${JSON.stringify(props.file)};`,
    `import { demoSwitch } from ${JSON.stringify(props.demoSwitch)};`,
    `const mock = () => demoSwitch.of(${key});`,
    ...exported.map(({ name, isFunction }) =>
      isFunction
        ? `export const ${name} = (...args) => (mock()?.${name} ?? real_${name})(...args);`
        : `export let ${name} = real_${name};`,
    ),
    ...(values.length === 0
      ? []
      : [
          `demoSwitch.onUse(${key}, (mock) => {`,
          ...values.map((name) => `  ${name} = mock.${name};`),
          `});`,
        ]),
  ].join("\n");
};

export const demoMocks = (frontend: string): Plugin => {
  const twins = twinsUnder(frontend);
  const demoSwitch = join(frontend, "app/demo/demoSwitch.ts");
  const demoMocksFile = join(frontend, "app/demo/demoMocks.ts");
  const demoApart = join(frontend, "app/demo/demoApart.ts");
  return {
    name: "ferrebress-demo-mocks",
    enforce: "pre",
    async resolveId(source, importer) {
      if (importer?.startsWith(SWITCH)) return null;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      return resolved && twins.has(resolved.id) ? SWITCH + resolved.id : null;
    },
    load(id) {
      if (id.startsWith(SWITCH)) {
        const file = id.slice(SWITCH.length);
        return switchCode({ file, key: keyOf(frontend, file), demoSwitch });
      }
      if (id !== demoMocksFile) return null;
      const pairs = [...twins].map(([real, mock], index) => ({ real, mock, name: `m${index}` }));
      for (const { real, mock } of pairs) {
        const mocked = valueExports(mock).map(({ name }) => name);
        const missing = valueExports(real)
          .map(({ name }) => name)
          .filter((name) => !mocked.includes(name));
        if (missing.length > 0) this.error(`${mock} no exporta ${missing.join(", ")}, que exporta ${real}`);
      }
      return [
        `import { demoSwitch } from ${JSON.stringify(demoSwitch)};`,
        `import { demoApart } from ${JSON.stringify(demoApart)};`,
        ...pairs.map(({ mock, name }) => `import * as ${name} from ${JSON.stringify(mock)};`),
        `export const demoMocks = () => {`,
        `  demoApart();`,
        `  demoSwitch.use({`,
        ...pairs.map(({ real, name }) => `    ${JSON.stringify(keyOf(frontend, real))}: ${name},`),
        `  });`,
        `};`,
      ].join("\n");
    },
  };
};
