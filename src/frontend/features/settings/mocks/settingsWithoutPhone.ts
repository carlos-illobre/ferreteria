import type { Settings } from "@shared/settings/types";
import { settingsWithPhone } from "./settingsWithPhone";

export const settingsWithoutPhone: Settings = { ...settingsWithPhone, phone: null };
