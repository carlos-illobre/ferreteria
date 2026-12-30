// The server's stand-in for the tests that save several values at once (CU-02 RF-CF-02 RF-CF-04): it keeps what is saved, as the
// real one, and what the notices of a failed save say.
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { ParamValues } from "@shared/admin/types";
import { initialShopHours, type ShopHours } from "@shared/shopHours/shopHours";
import { vi } from "vitest";
import type { AdminStore } from "./AdminContext";
import * as api from "./api";

export const initials = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;

export const inForce: { values: ParamValues; hours: ShopHours } = {
  values: initials,
  hours: initialShopHours,
};

export const startServer = (): void => {
  Object.assign(inForce, { values: initials, hours: initialShopHours });
  vi.mocked(api.saveParams).mockImplementation(
    async (values) => (inForce.values = { ...inForce.values, ...values }),
  );
  vi.mocked(api.savePublicData).mockImplementation(async (changed) => ({ contactEmail: "", ...changed }));
  vi.mocked(api.saveShopHours).mockImplementation(async (changed) => {
    const hours = [...inForce.hours];
    for (const { day, opening } of changed) hours[day] = opening;
    return (inForce.hours = hours);
  });
};

export const stopServer = (): void => {
  vi.resetAllMocks();
  toastList.value = [];
};

export const failureTexts = (): string[] =>
  toastList.value.filter(({ failure }) => failure).map(({ text }) => text);

export const retry = (): Promise<boolean> | undefined =>
  toastList.value.find(({ failure }) => failure)?.failure?.onRetry();

// The three parts of the changes, at once.
export const changeAll = (store: AdminStore): void => {
  store.type("pcts0", "350");
  store.typePublic("contactEmail", "otra@ejemplo.com");
  store.setDayOpen(0, false);
};

export const typedNow = (store: AdminStore): unknown[] => [
  store.typed.value.pcts0,
  store.typedPublic.value.contactEmail,
  store.typedHours.value[0],
];
