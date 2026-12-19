// lineamientos «Ingreso en la computadora» [SI], CU-01: the sample phone of the computer's Ingreso is the app itself
// in a frame (features/login/demo/DemoPhone.tsx), opened with ?demo=1. There it runs on the invented data of mocks
// mode, without a session and without asking the server anything. ?demo=1 counts only in a frame of a page of this
// same site, and it only swaps where the data comes from (demoMocks.ts): it never reaches the real data.
import { isTopPage } from "@lib/frame/isTopPage";

const isSameSiteFrame = (): boolean => {
  if (isTopPage()) return false;
  try {
    return window.parent.location.origin === location.origin;
  } catch {
    // The page around it is another site's: the browser does not let it be read.
    return false;
  }
};

export const demoFrame = {
  // Read when the app starts (restoreDeepLink keeps ?demo=1 in the address).
  isOn: new URLSearchParams(location.search).get("demo") === "1" && isSameSiteFrame(),
  // Before anything asks for data. The mocks come apart, only here: the first load of the app does not carry them.
  start: async (): Promise<void> => {
    const { demoMocks } = await import("./demoMocks");
    demoMocks();
  },
};
