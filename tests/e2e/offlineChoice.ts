// End-to-end tests (CU-25, RF-SC-02): the first invented user's «Seguir vendiendo sin internet», which the tests' server keeps off
// (server.mjs) so that every other test sells as published; on only while an offline computer is open.
import { expect, request } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { e2ePort, e2eToken } from "./e2eSession";

const origin = `http://localhost:${e2ePort}`;

export const chooseOffline = async (isOn: boolean): Promise<void> => {
  const api = await request.newContext({
    baseURL: origin,
    extraHTTPHeaders: {
      ...{ Cookie: `__Host-session=${e2eToken}`, Origin: origin, "X-Api-Version": String(apiVersion) },
      "Idempotency-Key": crypto.randomUUID(),
    },
  });
  expect((await api.post("/api/settings/offline", { data: { isOn } })).status()).toBe(200);
  await api.dispose();
};
