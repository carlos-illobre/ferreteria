// What the device asks the server to be able to go on without it (ADR-0060 §2, §3).
import { http } from "@lib/http/http";
import type { DeviceKey } from "@modules/offline-queue/shared/types";
import type { SellScreenData } from "@shared/sell/types";

export const offlineRequests = {
  key: (): Promise<DeviceKey> => http.get("/api/offline/key"),
  sell: (): Promise<SellScreenData> => http.get("/api/sell/sell"),
};
