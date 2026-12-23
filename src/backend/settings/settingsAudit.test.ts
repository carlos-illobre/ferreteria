// What Configuración leaves in the audit (RF-AU-05, RF-AU-08; ADR-0050 §1 and §4): the person's own preferences,
// before and after, done by anyone who signs in; the time they were saved is no change.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import type { AuditEntrySummary } from "@modules/audit/shared/types";

describe("the audit of the preferences", () => {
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
    expect(phraseOf(first as AuditEntrySummary)).toBe("Cambió sus preferencias de colores y movimiento");
  });
});
