// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import type { Settings } from "@shared/settings/types";
import { settingsWithPhone } from "./settingsWithPhone";

// Mock data until the backend exists.
export const getSettings = async (): Promise<Settings> => settingsWithPhone;
