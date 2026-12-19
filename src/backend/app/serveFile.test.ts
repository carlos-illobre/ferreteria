// ADR-0026 §6, RNF-01: a stored file is served with its fixed type; only a catalog image (a product's photo, a
// customer's logo) stays in the browser's cache: a document photo or a capture does not outlive «Salir».
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { testApp } from "./testApp";

const photo = new Uint8Array([..."RIFF\0\0\0\0WEBP"].map((char) => char.charCodeAt(0)));
const hash = createHash("sha256").update(photo).digest("hex");

describe("serveFile", () => {
  it("RNF-01 ADR-0026 §6: an image no product or customer shows is not cached; a customer's logo is, for good", async () => {
    const { request, db, filesDir } = await testApp();
    writeFileSync(join(filesDir, `${hash}.webp`), photo);
    const response = await request(`/api/files/${hash}.webp`);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(photo);
    await db
      .insertInto("customer")
      .values({
        ...{ id: "customer-1", name: "Cliente", description: "", logo_hash: hash, invoice_type: "B" },
        ...{ cuit: null, can_use_account: 0, blocked_at: null, created_at: "2026-12-16T12:00:00.000Z" },
      })
      .execute();
    expect((await request(`/api/files/${hash}.webp`)).headers.get("Cache-Control")).toBe(
      "private, max-age=31536000, immutable",
    );
  });
});
