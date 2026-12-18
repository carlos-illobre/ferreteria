// RF-US-13: Privacidad's contact against the backend (ADR-0031 §10), without a session; mocks/api.ts has the same
// exports.
import { http } from "@lib/http/http";
import type { PrivacyContact } from "@shared/privacy/types";

export const getPrivacyContact = (): Promise<PrivacyContact> => http.get("/api/privacy/contact");
