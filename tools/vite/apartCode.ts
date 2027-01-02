// ADR-0067 §8, RNF-30: `import code from "./file?apart"` gives a module and all it imports as one script in a text, to run it in another
// process (sheetApart): the server itself never does that work. What it exports stays in `apart`.
import { build, type AliasOptions, type Plugin } from "vite";

const suffix = "?apart";

interface Chunk {
  code: string;
}

const bundled = async (entry: string, alias: AliasOptions): Promise<string> => {
  const built = await build({
    ...{ configFile: false, logLevel: "silent", publicDir: false, resolve: { alias } },
    build: {
      ...{ write: false, minify: true, target: "node22", emptyOutDir: false },
      lib: { entry, formats: ["iife"], name: "apart", fileName: "apart" },
    },
  });
  const [output] = [built].flat() as unknown as { output: [Chunk] }[];
  return (output as { output: [Chunk] }).output[0].code;
};

// Vitest keeps what it transformed by the file's own text, and this one is made of many others.
interface VitestContext {
  defineCacheKeyGenerator: (keyOf: (file: { id: string }) => false | undefined) => void;
}

export const apartCode = (alias: AliasOptions): Plugin & { configureVitest: (c: VitestContext) => void } => ({
  name: "apart-code",
  enforce: "pre",
  configureVitest: ({ defineCacheKeyGenerator }) =>
    defineCacheKeyGenerator(({ id }) => (id.endsWith(suffix) ? false : undefined)),
  load: async (id) =>
    id.endsWith(suffix)
      ? `export default ${JSON.stringify(await bundled(id.slice(0, -suffix.length), alias))};`
      : null,
});
