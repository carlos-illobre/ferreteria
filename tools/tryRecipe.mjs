// `RECIPE_KEY=<clave> pnpm try:recipe planilla.xlsx [modelo]` (ADR-0067 §8): tries the guide of the recipes with a real model over a real
// sheet. It spends money of that key, sends the sheet without its contacts to the provider, and imports nothing.
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import process from "node:process";
import { createServer } from "vite";

const [file, model = "claude-opus-5-6"] = process.argv.slice(2);
const key = process.env.RECIPE_KEY;
if (!file || !key) {
  console.error(
    "Uso: RECIPE_KEY=<clave> pnpm try:recipe planilla.xlsx [claude-opus-5-6 | claude-sonnet-5-6 | gemini-4-neon]",
  );
  process.exit(1);
}

const vite = await createServer({
  configFile: "vite.backend.config.ts",
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, entries: [] },
});
const { tryRecipe } = await vite.ssrLoadModule("/src/backend/lists/writer/tryRecipe.ts");
console.log("Escribiendo las dos recetas: puede tardar unos minutos…");
const result = await tryRecipe({
  ...{ bytes: readFileSync(file), kind: extname(file).slice(1).toLowerCase() },
  ...{ fileName: basename(file), key, model },
});
console.log(JSON.stringify(result.recipes, null, 2));
console.log(`Productos leídos: ${result.productCount ?? "ninguno"}`);
console.log(`Diferencias entre las dos recetas: ${result.differenceCount ?? "no se pudieron comparar"}`);
console.log(`Costo: US$ ${result.costUsd.toFixed(2)}`);
await vite.close();
