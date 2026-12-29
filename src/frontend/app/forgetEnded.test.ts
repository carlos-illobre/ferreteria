// O-1 (RF-SC-21): only the server saying there is no session makes the device forget.
import { afterEach, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { HttpError } from "@lib/http/HttpError";
import { forgetEnded } from "./forgetEnded";

afterEach(() => vi.restoreAllMocks());

it.each([
  [new HttpError({ kind: "sessionExpired", status: 401, code: null, message: "x" }), 1],
  [new HttpError({ kind: "offline", status: 0, code: null, message: "x" }), 0],
  [new Error("bug"), 0],
])("%s", (error, times) => {
  const forget = vi.spyOn(offlineDevice, "forget").mockResolvedValue();
  forgetEnded(error);
  expect(forget).toHaveBeenCalledTimes(times);
});
