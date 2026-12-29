// CU-09 CU-25 RF-SC-06 RF-SC-10: what Vender opens with: the server's; when it does not answer, what the device kept, without
// customers (they need internet). Any other failure is the screen's, as always.
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { serverContact } from "@domain/Offline/serverContact";
import { getSellData } from "./api";
import type { SellData } from "./sellData";

export const sellDataNow = async (): Promise<SellData> => {
  try {
    const data = await getSellData();
    void offlineDevice.keepSell(data);
    return data;
  } catch (error) {
    const copy = serverContact.isCut.peek() ? await offlineDevice.read() : null;
    if (!copy) throw error;
    return { ...copy.sell, sale: { lines: [], isCharged: false } };
  }
};
