// Uploaded files (ADR-0026 §6, ADR-0043 §5; RF-IN-11, RF-LP-10): checked by their content, named by the hash
// of it, served with their fixed type and cached for good, deleted when no longer needed.
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "./appEnv";
import { deleteFile } from "./deleteFile";
import { saveFile } from "./saveFile";
import { testApp } from "./testApp";

const probe = new Hono<AppEnv>()
  .post("/photo", async (c) => c.json({ name: await saveFile(c, ["webp"]) }))
  .post("/sheet", async (c) => c.json({ name: await saveFile(c, ["xlsx", "xls", "csv"]) }))
  .post("/forget", async (c) => {
    await deleteFile(c.var.filesDir, await c.req.text());
    return c.json({});
  })
  .post("/note", async (c) => c.json({ size: (await c.req.text()).length }));
const withProbe = { routes: { "../probe/routes.ts": { routes: probe } } };

const bytes = (...parts: (string | number[])[]): Uint8Array =>
  new Uint8Array(parts.flatMap((part) => (typeof part === "string" ? [...Buffer.from(part)] : part)));
const webp = (size = 32): Uint8Array => {
  const file = new Uint8Array(size);
  file.set(bytes("RIFF", [0, 0, 0, 0], "WEBP"));
  return file;
};
const png = bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d], "IHDR");
const xlsx = bytes([0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0]);
const xls = bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
const csv = bytes("code;description;price\n101;Martillo;12500\n");
const sha256 = (file: Uint8Array): string => createHash("sha256").update(file).digest("hex");

const upload = (file: Uint8Array | null, type: string): RequestInit => ({
  method: "POST",
  body: file,
  headers: { "Content-Type": type },
});

describe("files", () => {
  it("ADR-0026 §6: a photo is stored once, named by the hash of its content", async () => {
    const { request, filesDir } = await testApp(withProbe);
    const photo = webp();
    const first = await request("/api/probe/photo", upload(photo, "image/webp"));
    const again = await request("/api/probe/photo", upload(photo, "image/webp"));
    expect(await first.json()).toEqual({ name: `${sha256(photo)}.webp` });
    expect(await again.json()).toEqual({ name: `${sha256(photo)}.webp` });
    expect(readdirSync(filesDir)).toEqual([`${sha256(photo)}.webp`]);
  });

  it.each([
    ["a PNG declared as WebP", png, "image/webp"],
    ["an empty body", null, "image/webp"],
    ["a sheet sent as a photo", xlsx, "image/webp"],
  ])("ADR-0043 §5: %s is rejected with 415 and nothing is stored", async (_, file, type) => {
    const { request, filesDir } = await testApp(withProbe);
    const response = await request("/api/probe/photo", upload(file, type));
    expect(response.status).toBe(415);
    expect(((await response.json()) as { code: string }).code).toBe("file_type_not_accepted");
    expect(readdirSync(filesDir)).toEqual([]);
  });

  it.each([
    ["xlsx", xlsx, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    ["xls", xls, "application/vnd.ms-excel"],
    ["csv", csv, "text/csv; charset=utf-8"],
  ])("RF-LP-10: a supplier's .%s sheet is accepted and keeps its kind", async (kind, file, type) => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/sheet", upload(file, type));
    expect(await response.json()).toEqual({ name: `${sha256(file)}.${kind}` });
  });

  it("ADR-0043 §5: a binary that is no sheet is rejected as a sheet", async () => {
    const { request } = await testApp(withProbe);
    expect((await request("/api/probe/sheet", upload(webp(), "text/csv"))).status).toBe(415);
  });

  it.each([
    ["a 1 MB photo", webp(1024 * 1024), "image/webp", 200],
    ["a photo over 5 MB", webp(5 * 1024 * 1024 + 1), "image/webp", 413],
    ["a photo over 100 KB not declared as a file", webp(100 * 1024 + 1), "application/octet-stream", 413],
  ])("ADR-0043 §5: %s answers %s", async (...[, file, type, status]) => {
    const { request } = await testApp(withProbe);
    expect((await request("/api/probe/photo", upload(file, type))).status).toBe(status);
  });

  it("ADR-0043 §5: without session a body declared as a photo is still capped at 100 KB", async () => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/photo", {
      ...upload(webp(200 * 1024), "image/webp"),
      headers: { "Content-Type": "image/webp", Cookie: "" },
    });
    expect(response.status).toBe(413);
  });

  it("ADR-0043 §5: a body over 100 KB that declares no type is rejected", async () => {
    const { request } = await testApp(withProbe);
    expect((await request("/api/probe/photo", { method: "POST", body: webp(100 * 1024 + 1) })).status).toBe(
      413,
    );
  });

  it("ADR-0043 §5: a route that takes no files keeps 100 KB even for a body declared as a file", async () => {
    const { request } = await testApp(withProbe);
    expect((await request("/api/probe/note", upload(webp(200 * 1024), "image/webp"))).status).toBe(413);
    expect(await (await request("/api/probe/note", upload(webp(1024), "image/webp"))).json()).toEqual({
      size: 1024,
    });
  });

  it.each([
    ["a 6 MB sheet", 6 * 1024 * 1024, 200],
    ["a sheet over 20 MB", 20 * 1024 * 1024 + 1, 413],
  ])("ADR-0043 §5: %s answers %s", async (_, size, status) => {
    const { request } = await testApp(withProbe);
    const sheet = new Uint8Array(size).fill(0x41);
    expect((await request("/api/probe/sheet", upload(sheet, "text/csv"))).status).toBe(status);
  });

  it("ADR-0026 §6: a stored file is served with its fixed type and cached for good", async () => {
    const { request } = await testApp(withProbe);
    const photo = webp();
    const { name } = (await (await request("/api/probe/photo", upload(photo, "image/webp"))).json()) as {
      name: string;
    };
    const response = await request(`/api/files/${name}`);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toBe("private, max-age=31536000, immutable");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(photo);
  });

  it.each([
    ["a name that was never stored", `${"0".repeat(64)}.webp`, 404],
    ["a name saveFile cannot give", "..", 404],
    ["a kind the server does not keep", `${"0".repeat(64)}.png`, 404],
  ])("ADR-0043 §5: %s answers 404", async (_, name, status) => {
    const { request } = await testApp(withProbe);
    expect((await request(`/api/files/${name}`)).status).toBe(status);
  });

  it("ADR-0043 §4: a stored file is not served without session", async () => {
    const { request } = await testApp(withProbe);
    const { name } = (await (await request("/api/probe/photo", upload(webp(), "image/webp"))).json()) as {
      name: string;
    };
    expect((await request(`/api/files/${name}`, { headers: { Cookie: "" } })).status).toBe(401);
  });

  it("RF-IN-11, ADR-0026 §2–3: a replaced or processed file is deleted, also when already gone", async () => {
    const { request, filesDir } = await testApp(withProbe);
    const { name } = (await (await request("/api/probe/photo", upload(webp(), "image/webp"))).json()) as {
      name: string;
    };
    expect((await request("/api/probe/forget", { method: "POST", body: name })).status).toBe(200);
    expect(existsSync(`${filesDir}/${name}`)).toBe(false);
    expect((await request("/api/probe/forget", { method: "POST", body: name })).status).toBe(200);
    expect((await request(`/api/files/${name}`)).status).toBe(404);
  });
});
