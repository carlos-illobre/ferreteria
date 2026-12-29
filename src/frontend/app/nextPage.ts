// S11 NEW-22 R-2 (ADR-0043 §9): another account over the screen of the one before gets a page of its own. Until it comes, seconds
// with a bad signal, this one shows nobody's things and never takes the new account in; only if none can come does it go on
// with it.
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { openFresh } from "@features/login/openFresh";
import { within } from "./turns";

let isComing = false;

export const nextPage = {
  // Another page is on its way: this one only waits for it.
  isComing: (): boolean => isComing,
  // Answers whether it comes. RF-SC-21: neither the key nor the copy of whoever was in outlives this page: the new one may
  // open in a cut.
  giveWay: async (hide: () => void): Promise<boolean> => {
    hide();
    await within(offlineDevice.forget());
    isComing = await openFresh(location.pathname + location.search, { isSigningIn: true });
    return isComing;
  },
};
