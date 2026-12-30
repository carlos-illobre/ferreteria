// The built frontend served by the instance (ADR-0041 §5, ADR-0028 §4).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { privatePageHeaders } from "@shared/payslips/privatePageHeaders";
import { testApp } from "./testApp";
import { tempFolder } from "./tempFolder";

// A tiny build: index.html and a hashed asset, each with its brotli copy as the build leaves them.
const built = (): string => {
  const dir = tempFolder();
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "index.html"), "<!doctype html>app");
  writeFileSync(join(dir, "index.html.br"), "brotli html");
  writeFileSync(join(dir, "recibo.html"), "<!doctype html>receipt");
  writeFileSync(join(dir, "assets", "main-abc123.js"), "console.log(1)");
  writeFileSync(join(dir, "assets", "main-abc123.js.br"), "brotli js");
  return dir;
};
const brotli = { headers: { "Accept-Encoding": "gzip, br" } };

describe("frontend files", () => {
  it("ADR-0028 §4: a browser that accepts brotli gets the file compressed by the build", async () => {
    const { app } = await testApp({ staticDir: built() });
    const response = await app.request("/assets/main-abc123.js", brotli);
    expect(response.headers.get("Content-Encoding")).toBe("br");
    expect(response.headers.get("Content-Type")).toMatch(/javascript/);
    expect(await response.text()).toBe("brotli js");
  });

  it("ADR-0041 §5: hashed files are cached for good; index.html is revalidated so a deploy shows at once", async () => {
    const { app } = await testApp({ staticDir: built() });
    const asset = await app.request("/assets/main-abc123.js");
    expect(asset.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
    const index = await app.request("/");
    expect(index.headers.get("Cache-Control")).toBe("no-cache");
    expect(await index.text()).toBe("<!doctype html>app");
  });

  it("ADR-0041 §5: a screen's address opens the app, which routes it", async () => {
    const { app } = await testApp({ staticDir: built() });
    const response = await app.request("/catalogo/producto", brotli);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("brotli html");
  });

  it.each(["/recibo", "/recibo.html"])(
    "RF-RS-70 ADR-0063: %s is a page of its own, kept nowhere, in no search nor frame, the same for anybody",
    async (path) => {
      const { app } = await testApp({ staticDir: built() });
      const page = await app.request(path);
      expect(await page.text()).toBe("<!doctype html>receipt");
      expect(Object.fromEntries(page.headers)).toMatchObject({
        "cache-control": "private, no-store, no-cache, must-revalidate",
        ...{ "x-robots-tag": "noindex, nofollow, noarchive", "referrer-policy": "no-referrer" },
        ...{ "x-content-type-options": "nosniff", "x-frame-options": "DENY" },
        "content-security-policy": expect.stringMatching(/default-src 'none'.*frame-ancestors 'none'/),
      });
    },
  );

  it("RF-RS-70 ADR-0063 §5: the page itself says the same policy, but what only a header may", () => {
    const html = readFileSync(new URL("../../frontend/recibo.html", import.meta.url), "utf8");
    const policy = privatePageHeaders["Content-Security-Policy"].replace("; frame-ancestors 'none'", "");
    expect(html).toContain(`content="${policy}"`);
    expect(html).toContain('name="referrer" content="no-referrer"');
  });

  it("ADR-0028 §7: an /api path is never answered with the app", async () => {
    const { request } = await testApp({ staticDir: built() });
    const response = await request("/api/nothing");
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: "not_found" });
  });
});
