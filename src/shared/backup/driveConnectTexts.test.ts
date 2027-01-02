// CU-20 «conectar», RF-CF-08: the texts of the return from Google, without any email.
import { expect, it } from "vitest";
import { driveConnectTexts } from "./driveConnectTexts";

it("CU-20, RF-CF-08: each return from Google in plain words, never naming an account", () => {
  expect(driveConnectTexts.connected).toBe("Listo: Google Drive conectado.");
  expect(driveConnectTexts.otherAccount).toContain("tiene que ser la de un SuperAdministrador");
  expect(driveConnectTexts.sameAccount).toContain("ya está conectada");
  expect(driveConnectTexts.noPlace).toContain("No se conectó");
  expect(driveConnectTexts.notConnected).toBe("No se conectó Google Drive.");
  expect(Object.values(driveConnectTexts).some((text) => text.includes("@"))).toBe(false);
});
