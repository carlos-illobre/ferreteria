// ADR-0060 §2, §3: what the device asks to be able to go on without the server.
import { afterEach, expect, it, vi } from "vitest";
import { http } from "@lib/http/http";
import { offlineRequests } from "./offlineRequests";

afterEach(() => vi.restoreAllMocks());

it("this sign-in's key and Vender's settings, always read and never kept by an action", async () => {
  const get = vi.spyOn(http, "get").mockResolvedValue({});
  await offlineRequests.key();
  await offlineRequests.sell();
  expect(get.mock.calls).toEqual([["/api/offline/key"], ["/api/sell/sell"]]);
});
