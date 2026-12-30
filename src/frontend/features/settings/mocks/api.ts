// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import type { SignedInAccount } from "@shared/login/types";
import type { ChargeAsk, LinkedPhone, OfflineChoice, Preferences, Settings } from "@shared/settings/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { settingsWithPhone } from "./settingsWithPhone";

export const getSettings = async (): Promise<Settings> => settingsWithPhone;

// The invented phone, connected from the start.
export const listenLinkedPhone = (
  _owner: string,
  _isPhone: boolean,
  onPhone: (phone: LinkedPhone | null) => void,
): (() => void) => {
  onPhone(settingsWithPhone.phone);
  return () => undefined;
};

// Nobody chose yet: the device keeps its own look (the visual tests pick light or dark through the browser).
export const getPreferences = async (): Promise<Preferences | null> => null;

export const savePreferences = async (preferences: Preferences): Promise<Preferences> => preferences;

const accountWith = (changed: Partial<SignedInAccount>): SignedInAccount => ({
  ...{ account: settingsWithPhone.account, fingerprint: settingsWithPhone.fingerprint },
  permissions: permissionCatalog.permissions.map(({ id }) => id),
  sessionRef: "sample",
  offline: { isOn: true, hours: 12 },
  asksBeforeCharge: true,
  ...changed,
});

export const saveOffline = async ({ isOn }: OfflineChoice): Promise<SignedInAccount> =>
  accountWith({ offline: { isOn, hours: 12 } });

export const saveChargeAsk = async ({ isOn }: ChargeAsk): Promise<SignedInAccount> =>
  accountWith({ asksBeforeCharge: isOn });
