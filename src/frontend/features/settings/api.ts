import type { Settings } from "@shared/settings/types";
import { settingsWithPhone } from "./mocks/settingsWithPhone";

// Mock data until the backend exists.
export const getSettings = async (): Promise<Settings> => settingsWithPhone;
