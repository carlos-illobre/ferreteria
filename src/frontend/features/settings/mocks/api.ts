// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import type { Preferences, Settings } from "@shared/settings/types";
import { settingsWithPhone } from "./settingsWithPhone";

export const getSettings = async (): Promise<Settings> => settingsWithPhone;

// Nobody chose yet: the device keeps its own look (the visual tests pick light or dark through the browser).
export const getPreferences = async (): Promise<Preferences | null> => null;

export const savePreferences = async (preferences: Preferences): Promise<Preferences> => preferences;

export const deleteSession = async (): Promise<void> => undefined;
