// CU-06 RF-VE-14: a catalog as long as a real one: invented screws after its own products.
import { gzipSync } from "node:zlib";
import type { Page } from "@playwright/test";

export const COUNT = 300;

// Something after the name makes it take more lines.
export const manyScrews = async (page: Page, nameEnd = "", supplier?: string): Promise<void> => {
  await page.route("**/api/catalog/full", async (route) => {
    const changes = await (await page.request.get("/api/catalog/changes?since=0&sellers=")).json();
    const [first] = changes.rows;
    const screws = Array.from({ length: COUNT }, (_, index) => {
      const name = `Tornillo inventado ${String(index).padStart(3, "0")}${nameEnd}`;
      return {
        ...first,
        id: `screw-${index}`,
        name,
        brand: "",
        code: supplier ? "TORNILLO-INVENTADO-DE-CODIGO-LARGO" : "",
        searchText: name.toLowerCase(),
        ...(supplier && { supplier }),
      };
    });
    const { databaseId, version, bestSellers } = changes;
    const body = gzipSync(
      JSON.stringify({ databaseId, version, bestSellers, rows: [...changes.rows, ...screws] }),
    );
    await route.fulfill({ status: 200, headers: { "Content-Type": "application/gzip" }, body });
  });
};
