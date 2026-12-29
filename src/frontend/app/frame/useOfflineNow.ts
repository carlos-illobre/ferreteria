// What the band says of selling without internet (domain/Offline/offlineBand), from what this device knows now.
import { addDays } from "@modules/es-ar/shared/addDays";
import { enteredInCut } from "@domain/Offline/enteredInCut";
import { keptHere } from "@domain/Offline/keptHere";
import type { OfflineNow } from "@domain/Offline/offlineBand";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { offlineLimit, type LimitPlace } from "@domain/Offline/offlineLimit";
import { offlineNews } from "@domain/Offline/offlineNews";
import { offlineSwitch } from "@domain/Offline/offlineSwitch";
import { serverContact } from "@domain/Offline/serverContact";
import { shopTime } from "@shared/shopHours/shopTime";
import { frameAlerts } from "./frameAlerts";

const hourMs = 60 * 60 * 1000;

// Past the limit the copy opens nothing, and it is the limit that says why.
const isReadyAt = (limit: LimitPlace): boolean => offlineDevice.isReady.value || offlineLimit.isPast(limit);

export const useOfflineNow = (): OfflineNow => {
  const isOn = offlineSwitch.isOn();
  const isSilent = isOn && serverContact.isCut.value;
  const hours = offlineSwitch.hours();
  const heard = serverContact.heardAt() ?? new Date();
  const limit = offlineLimit.place.value;
  return {
    isCut: frameAlerts.isOffline.value || isSilent,
    isReady: isOn && isReadyAt(limit),
    ...{ limit, hours, heardAt: shopTime.clockOf(heard) },
    until: shopTime.clockOf(new Date(heard.getTime() + hours * hourMs)),
    kept: keptHere.now.value,
    sending: offlineNews.sending.value,
    told: offlineNews.told.value,
    isEntryReady: enteredInCut.isReady.value,
    hasOthers: offlineNews.hasOthers.value,
    isRefused: offlineNews.isRefused.value,
    yesterday: addDays(shopTime.dayOf(new Date(serverContact.now().time)), -1),
  };
};
