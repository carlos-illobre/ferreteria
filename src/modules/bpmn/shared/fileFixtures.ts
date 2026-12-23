// The module's test files (ADR-0051 §6, §9) as text, by file name: fixtures/good/ are read, fixtures/bad/ refused.
const byName = (files: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(files).map(([path, text]) => [path.slice(path.lastIndexOf("/") + 1), text]),
  );

export const goodFiles = byName(
  import.meta.glob<string>("../fixtures/good/*.bpmn", { query: "?raw", import: "default", eager: true }),
);

export const badFiles = byName(
  import.meta.glob<string>("../fixtures/bad/*", { query: "?raw", import: "default", eager: true }),
);
