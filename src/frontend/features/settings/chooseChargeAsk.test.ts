// CU-09 RF-VE-15: the switch of confirming before charging: the page and the device's copy follow what the server answers.
import { afterEach, expect, it, vi } from "vitest";
import { chargeAsk } from "@domain/ChargeAsk/chargeAsk";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./mocks/api";
import { chooseChargeAsk } from "./chooseChargeAsk";

vi.mock("./mocks/api", { spy: true });
const keep = vi.spyOn(offlineDevice, "keep").mockResolvedValue();
afterEach(() => {
  vi.clearAllMocks();
  chargeAsk.keep({});
});

it("RF-VE-15: on until the person says otherwise, also with a copy that says nothing of it", async () => {
  expect(chargeAsk.isOn()).toBe(true);
  await chooseChargeAsk(false);
  expect(chargeAsk.isOn()).toBe(false);
  expect(keep).toHaveBeenCalledWith(expect.objectContaining({ asksBeforeCharge: false }));
  chargeAsk.keep({});
  expect(chargeAsk.isOn()).toBe(true);
});

it("RF-GE-02: without the server nothing changes, and it can be tried again", async () => {
  vi.mocked(api.saveChargeAsk).mockRejectedValueOnce(httpFailure("offline"));
  await chooseChargeAsk(false);
  expect(chargeAsk.isOn()).toBe(true);
  expect(await lastToast()?.failure?.onRetry()).toBe(true);
  expect(chargeAsk.isOn()).toBe(false);
});
