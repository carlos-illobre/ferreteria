// What Configuración leaves in the audit (RF-AU-05, RF-AU-08; ADR-0050 §1 and §4): the person's own preferences and shortcuts,
// before and after, done by anyone who signs in; the time they were saved is no change.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import { maxChoices } from "@modules/shortcuts/shared/choicesSchema";
import type { AuditEntrySummary } from "@modules/audit/shared/types";

describe("the audit of Configuración", () => {
  it("RF-AU-05: the first save and a change, with only what changed", async () => {
    const app = await testApp();
    await app.request(
      "/api/settings/preferences",
      postJson({ isMotionOn: true, palette: "lavender", colorMode: null }),
    );
    await app.request(
      "/api/settings/preferences",
      postJson({ isMotionOn: true, palette: "forest", colorMode: null }),
    );
    const [first, changed] = await entriesOf(app.db);
    expect(first).toMatchObject({
      type: "settings.preferencesChanged",
      changes: [{ table: "user_preference", key: { user_id: app.userId }, kind: "insert" }],
      targets: [],
      reasons: [{ name: "Lo puede hacer cualquiera que entra" }],
    });
    expect(changed?.changes).toEqual([
      {
        table: "user_preference",
        key: { user_id: app.userId },
        kind: "update",
        fields: { palette: ["lavender", "forest"] },
      },
    ]);
    expect(phraseOf(first as AuditEntrySummary)).toBe("Cambió sus preferencias de cómo se ve la aplicación");
  });

  it("RF-AU-05, RF-TE-26: the shortcuts, only those that changed, each saying which action", async () => {
    const app = await testApp();
    const save = (choices: { action: string; keys: string | null }[]): Promise<Response> =>
      app.request("/api/settings/shortcuts", postJson({ choices }));
    const kept = { action: "sell.scan", keys: "Alt+Q" };
    await save([kept, { action: "sell.charge", keys: "Alt+K" }]);
    await save([kept, { action: "sell.charge", keys: "Alt+J" }]);
    await save([kept, { action: "sell.charge", keys: "Alt+J" }]);
    const entries = await entriesOf(app.db);
    expect(entries.map(({ type }) => type)).toEqual([
      "settings.shortcutsChanged",
      "settings.shortcutsChanged",
    ]);
    const key = { user_id: app.userId };
    expect(entries.map(({ changes }) => changes)).toEqual([
      [
        {
          ...{ table: "user_shortcut", key, kind: "update" },
          fields: { "sell.scan": ["factory", "Alt+Q"], "sell.charge": ["factory", "Alt+K"] },
        },
      ],
      [{ table: "user_shortcut", key, kind: "update", fields: { "sell.charge": ["Alt+K", "Alt+J"] } }],
    ]);
    expect(phraseOf(entries[0] as AuditEntrySummary)).toBe("Cambió sus atajos de teclado");
  });

  it("S11 SRV-1: the longest list changed whole is one change, and its entry stays small", async () => {
    const app = await testApp();
    const list = (name: string) =>
      Array.from({ length: maxChoices }, (_, i) => ({
        action: `${name}${i}.`.padEnd(60, "x"),
        keys: "Alt+K",
      }));
    for (const name of ["p", "q"])
      await app.request("/api/settings/shortcuts", postJson({ choices: list(name) }));
    const changes = await app.db.selectFrom("audit_change").select(["entry_id", "fields"]).execute();
    expect(changes).toHaveLength(2);
    expect(String(changes[1]?.fields).length).toBeLessThan(20_000);
  });
});
