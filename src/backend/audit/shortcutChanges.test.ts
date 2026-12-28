// CU-24 RF-AU-05 RF-AU-19: the shortcuts a person changed, in words, from the entry their save leaves (S11 SRV-1: one
// change per save).
import { expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import type { AuditEntryChange } from "@modules/audit/shared/types";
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

const said = (shortcut: string, before: string, after: string) => ({
  ...{ record: "Atajo de teclado", shortcut },
  fields: [{ name: "Tecla", before, after }],
});

it("RF-AU-19, S11 SRV-1: several in one save read one by one", async () => {
  const app = await testApp();
  const save = (choices: { action: string; keys: string | null }[]): Promise<Response> =>
    app.request("/api/settings/shortcuts", postJson({ choices }));
  await save([
    { action: "sell.charge", keys: "Alt+K" },
    { action: "sell.scan", keys: null },
  ]);
  await save([
    { action: "sell.scan", keys: "Alt+Q" },
    { action: "app.menu", keys: "Alt+9" },
  ]);
  const last = (await entriesOf(app.db)).at(-1);
  expect(activityChanges(last?.changes ?? [], [])).toEqual([
    said("sell.charge", "Alt + K", "Como viene"),
    said("sell.scan", "Sin tecla", "Alt + Q"),
    said("app.menu", "Como viene", "Alt + 9"),
  ]);
});

it("RF-AU-19: an entry sealed with one change per action reads the same", () => {
  const of = (kind: AuditEntryChange["kind"], fields: AuditEntryChange["fields"]): AuditEntryChange => ({
    ...{ table: "user_shortcut", key: { user_id: "u", action: "sell.charge" }, kind, fields },
  });
  const changes = [
    of("insert", { user_id: [null, "u"], action: [null, "sell.charge"] }),
    of("update", { keys: [null, "Alt+K"] }),
    of("delete", { user_id: ["u", null], action: ["sell.charge", null], keys: ["Alt+K", null] }),
  ];
  expect(activityChanges(changes, [])).toEqual([
    said("sell.charge", "Como viene", "Sin tecla"),
    said("sell.charge", "Sin tecla", "Alt + K"),
    said("sell.charge", "Alt + K", "Como viene"),
  ]);
});
