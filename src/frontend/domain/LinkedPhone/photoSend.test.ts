// CU-13 RF-IN-11 ADR-0028 §6 (S11 S-4): the phone's photo reaches the computer once.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { reachOf } from "@lib/http/reachOf";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { photoSend, type PhotoWay } from "./photoSend";

beforeEach(() => (toastSettings.reachOf = reachOf));
afterEach(() => (toastSettings.reachOf = () => "refused"));

it("S11 S-4: la foto para la computadora is shrunk once: the same bytes with the same key", async () => {
  const shrink = vi.fn(async () => new Blob(["x"]));
  const send = vi.fn<PhotoWay["send"]>(async () => undefined);
  send.mockRejectedValueOnce(httpFailure("offline"));
  const sendPhoto = photoSend(new Blob(["photo"]), { shrink, send });
  await expect(sendPhoto()).rejects.toThrow();
  await sendPhoto();
  const [first, second] = send.mock.calls;
  expect(second?.[0]).toBe(first?.[0]);
  expect(second?.[1]).toBe(first?.[1]);
  expect(shrink).toHaveBeenCalledOnce();
});
