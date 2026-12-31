// RF-VE-16, RNF-20 `time.server`: with 30,000 products, a full page of 200 lines adds little to the seconds the reading takes. Measured
// on the development machine: 0.35 s to make the catalog ready, once, and 0.25 s for the page. The thresholds leave room for a slower one.
import { expect, it } from "vitest";
import { alikeProducts } from "./alikeProducts";
import { likenessCatalog } from "./likenessCatalogFixtures";
import { likenessIndex } from "./likenessIndex";
import { likeliest } from "./likeliest";
import { notebookLines } from "./notebookLinesFixtures";
import { readProduct } from "./readProduct";

const products = Array.from({ length: 30_000 }, (_, at) => {
  const product = likenessCatalog[at % likenessCatalog.length] as (typeof likenessCatalog)[number];
  // As a real one: many brands and models of the same thing, and words of their own.
  const own = (at * 7919).toString(36).replace(/\d/g, "k");
  return {
    ...product,
    id: String(at),
    name: `${product.name} ${own}`,
    brand: `marca${String.fromCharCode(97 + (at % 26))}`,
  };
});

const timed = <T>(run: () => T): [T, number] => {
  const from = performance.now();
  const done = run();
  return [done, performance.now() - from];
};

it("RF-VE-16: a page of 200 lines against 30,000 products", () => {
  const [index, readyMs] = timed(() => likenessIndex(products.map(readProduct)));
  const lines = Array.from({ length: 200 }, (_, at) => notebookLines[at % notebookLines.length]?.[0] ?? "");
  const [alike, pageMs] = timed(() => lines.map((line) => likeliest(alikeProducts(index, line), () => 1)));
  process.stdout.write(
    `ready ${Math.round(readyMs)} ms, page ${Math.round(pageMs)} ms, ${index.words.length} words` + "\n",
  );
  expect(alike.filter((some) => some.length > 0).length).toBeGreaterThan(100);
  expect(readyMs).toBeLessThan(2000);
  expect(pageMs).toBeLessThan(2000);
});
