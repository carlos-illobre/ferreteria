// RNF-29: what the person leaves in this browser goes, whichever way they leave: the sale in progress, the drawing, their
// shortcuts and the catalog; answers once the catalog and the key of what waits without
// internet went too (RF-SC-21). What they were told was done and is not saved is only in the page's memory,
// with its notice, and never goes in another account's name (S11 NEW-13).
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { forgetCatalog } from "@domain/DeviceCatalog/deviceCatalog";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { forgetShortcuts } from "@domain/Shortcuts/myShortcuts";
import { forgetKeptDrawing } from "@features/processes/forgetKeptDrawing";
import { forgetKeptSale } from "@features/sell/keptSale";

export const forgetWork = async (): Promise<void> => {
  whoIsIn.value = null;
  forgetKeptSale();
  forgetKeptDrawing();
  forgetShortcuts();
  await Promise.all([forgetCatalog(), offlineDevice.forget()]);
};
