import { devCase } from "@lib/dev/devCase";
import type { Settings } from "@shared/settings/types";
import { settingsWithoutPhone } from "./mocks/settingsWithoutPhone";
import { settingsWithPhone } from "./mocks/settingsWithPhone";

// Mock data until the backend exists. ?case=off (development only) shows the user without a linked phone.
export const getSettings = async (): Promise<Settings> =>
  devCase() === "off" ? settingsWithoutPhone : settingsWithPhone;
