// CU-13 ADR-0028 §6 (S11 S-4): the phone's photo reaches the computer once.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { reachOf } from "@lib/http/reachOf";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import * as receive from "./api";
import { photoSend } from "./photoSend";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => (toastSettings.reachOf = reachOf));
afterEach(() => (toastSettings.reachOf = () => "refused"));

it("S11 S-4: la foto para la computadora is shrunk once: the same bytes with the same key", async () => {
  vi.mocked(receive.shrinkPhonePhoto).mockImplementation(async () => new Blob(["x"]));
  vi.mocked(receive.sendPhonePhoto).mockRejectedValueOnce(httpFailure("offline"));
  const send = photoSend(new Blob(["photo"]));
  await expect(send()).rejects.toThrow();
  await send();
  const [first, second] = vi.mocked(receive.sendPhonePhoto).mock.calls;
  expect(second?.[0]).toBe(first?.[0]);
  expect(second?.[1]).toBe(first?.[1]);
  expect(receive.shrinkPhonePhoto).toHaveBeenCalledOnce();
});
