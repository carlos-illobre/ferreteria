// The mock backend (ADR-0046): Privacidad's contact for pnpm dev, the previews and the visual tests. An invented
// address: the real one lives only in the server's env (RF-US-13).
import type { PrivacyContact } from "@shared/privacy/types";

export const getPrivacyContact = async (): Promise<PrivacyContact> => ({
  email: "consultas@ejemplo.com",
  ai: "off",
});
