// CU-20 «conectar», RF-CF-08: the texts of the return from Google, without any email.
import { expect, it } from "vitest";
import { driveConnectTexts } from "./driveConnectTexts";

it("CU-20, RF-CF-08: each return from Google in plain words, never naming an account", () => {
  expect(driveConnectTexts).toEqual({
    connected: "Listo: Google Drive conectado.",
    otherAccount: "Esa cuenta de Google no es la del responsable. Entrá con la cuenta del responsable.",
    notConnected: "No se conectó Google Drive.",
  });
  expect(Object.values(driveConnectTexts).some((text) => text.includes("@"))).toBe(false);
});
