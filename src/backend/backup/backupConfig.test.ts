// ADR-0048 §2 capa 2, §3; CU-20 «sin configurar» (plan C8): the copies are configured only with the app's name, its
// environment, the owner's account and the sign-in's Google client in the server's env.
import { expect, it } from "vitest";
import { backupConfigOf } from "./backupConfig";

const env = {
  BACKUP_APP: "ferrebress",
  BACKUP_ENVIRONMENT: "produccion",
  OWNER_EMAIL: " Usuario1@Ejemplo.com ",
  GOOGLE_CLIENT_ID: "cliente-de-prueba.apps.example",
  GOOGLE_CLIENT_SECRET: "secreto-de-prueba",
};

it("ADR-0048 §2: with all of it, the app, its environment, the owner's account in lowercase and the client", () => {
  expect(backupConfigOf(env)).toEqual({
    app: "ferrebress",
    environment: "produccion",
    ownerEmail: "usuario1@ejemplo.com",
    client: { id: "cliente-de-prueba.apps.example", secret: "secreto-de-prueba" },
  });
});

it.each([
  ["without BACKUP_APP", { BACKUP_APP: undefined }],
  ["with an app name that is not kebab-case", { BACKUP_APP: "Ferre Bress" }],
  ["with an app name too long for a folder", { BACKUP_APP: "a".repeat(51) }],
  ["without BACKUP_ENVIRONMENT", { BACKUP_ENVIRONMENT: undefined }],
  ["with another environment", { BACKUP_ENVIRONMENT: "desarrollo" }],
  ["without OWNER_EMAIL", { OWNER_EMAIL: undefined }],
  ["with an OWNER_EMAIL that is not an email", { OWNER_EMAIL: "responsable" }],
  ["without the Google client", { GOOGLE_CLIENT_ID: " " }],
  ["without the client's secret", { GOOGLE_CLIENT_SECRET: undefined }],
])("CU-20: %s the copies are not configured", (_, change) => {
  expect(backupConfigOf({ ...env, ...change })).toBeNull();
});
