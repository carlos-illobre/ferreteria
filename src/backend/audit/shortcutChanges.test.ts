// CU-24 RF-AU-05 RF-AU-19: the shortcuts a person changed, in words, from the entry their save leaves.
import { expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import { activityChanges } from "./activityChanges";

it("RF-AU-19: from the factory key, to another, without one and back, each with its action", async () => {
  const app = await testApp();
  for (const choices of [
    [{ action: "sell.charge", keys: "Alt+K" }],
    [{ action: "sell.charge", keys: null }],
    [{ action: "sell.charge", keys: "Alt+J" }],
    [],
  ])
    await app.request("/api/settings/shortcuts", postJson({ choices }));
  const said = (await entriesOf(app.db)).flatMap(({ changes }) => activityChanges(changes, []));
  expect(said).toEqual(
    [
      ["Como viene", "Alt + K"],
      ["Alt + K", "Sin tecla"],
      ["Sin tecla", "Alt + J"],
      ["Alt + J", "Como viene"],
    ].map(([before, after]) => ({
      record: "Atajo de teclado",
      shortcut: "sell.charge",
      fields: [{ name: "Tecla", before, after }],
    })),
  );
});
