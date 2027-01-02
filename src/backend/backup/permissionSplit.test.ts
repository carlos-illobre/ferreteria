// RF-CF-30 RF-US-19 RF-US-29: each thing of the copies asks for its own permission, on the server: with every one of them
// alone, and with none; the SuperAdministrador keeps them all.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";

const routes = [
  ["GET", "/api/backup/backups", "backups.view"],
  ["POST", "/api/backup/copyNow", "backups.copy"],
  ["POST", "/api/backup/settings", "backups.settings"],
  ["POST", "/api/backup/drive/connect", "backups.drives"],
  ["GET", "/api/backup/drive/callback", "backups.drives"],
  ["POST", "/api/backup/drive/disconnect", "backups.drives"],
  ["GET", "/api/backup/recover", "backups.restore"],
  ["GET", "/api/backup/recover/copies", "backups.restore"],
  ["POST", "/api/backup/recover/prepare", "backups.restore"],
  ["POST", "/api/backup/recover/leave", "backups.restore"],
  ["POST", "/api/backup/recover/deleteBefore", "backups.restore"],
  ["POST", "/api/backup/recover/confirm", "backups.restore"],
] as const;
// «Conectar Google Drive» and «Recuperar una copia» belong to no role: the SuperAdministrador's alone.
const ids = ["backups.view", "backups.copy", "backups.settings"] as const;

// The codes of the guard alone: what a route answers once let through is its own test's.
const refusalOf = async (app: TestApp, method: string, path: string): Promise<string | null> => {
  const response = await app.request(path, method === "GET" ? { redirect: "manual" } : postJson({}));
  const said = await response.text();
  return ["no_permission", "confirm_needed"].find((code) => said.includes(`"${code}"`)) ?? null;
};

describe("the permissions of the copies", () => {
  it.each([...ids, null])("RF-CF-30: with «%s» alone, each route lets through only its own", async (one) => {
    const app = await testApp();
    await holdOnly(app, one ? [one] : []);
    await confirmedNow(app);
    // What an action needs comes with it: whoever may do something sees the copies.
    const held = one === null ? [] : [one, "backups.view"];
    for (const [method, path, needed] of routes)
      expect([path, await refusalOf(app, method, path)]).toEqual([
        path,
        held.includes(needed) ? null : "no_permission",
      ]);
  });

  it("RF-US-17: the SuperAdministrador, without any role made by people, may do everything", async () => {
    const app = await testApp();
    await holdOnlySuperAdmin(app);
    await confirmedNow(app);
    // The last step of recovering a copy always asks for a confirmation of its own (recoverRoutes.test.ts).
    const own = "/api/backup/recover/confirm";
    for (const [method, path] of routes)
      expect([path, await refusalOf(app, method, path)]).toEqual([
        path,
        path === own ? "confirm_needed" : null,
      ]);
  });

  it("RF-US-29: every action asks to confirm who acts; looking does not", async () => {
    const app = await testApp();
    await holdOnlySuperAdmin(app);
    for (const [method, path] of routes.filter(([, path]) => !path.endsWith("callback")))
      expect([path, await refusalOf(app, method, path)]).toEqual([
        path,
        method === "GET" ? null : "confirm_needed",
      ]);
  });
});
