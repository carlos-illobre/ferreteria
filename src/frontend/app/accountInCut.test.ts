// RF-SC-04, RF-SC-10 (ADR-0060 §2): who is in when the server does not answer.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { copyOf } from "@domain/Offline/offlineCopy";
import { accountOf, sellOf } from "@domain/Offline/offlineTestDevice";
import { leftSession } from "@features/login/leftSession";
import { HttpError } from "@lib/http/HttpError";
import { accountInCut } from "./accountInCut";

const failed = (status: number): HttpError =>
  new HttpError({ kind: "loadFailed", status, code: null, message: "x" });

beforeEach(() => {
  vi.spyOn(offlineDevice, "read").mockResolvedValue(copyOf(accountOf("s1"), sellOf(1000)));
});
afterEach(() => vi.restoreAllMocks());

it.each([0, 502, 503, 504])("RF-SC-10: without an answer (%i), whoever the copy says", async (status) => {
  expect(await accountInCut(failed(status))).toEqual(accountOf("s1"));
});

it.each([failed(401), failed(500), failed(426), new Error("bug")])(
  "RF-SC-04: an answer of the server says more than the copy",
  async (error) => {
    expect(await accountInCut(error)).toBeNull();
    expect(offlineDevice.read).not.toHaveBeenCalled();
  },
);

it("without a copy, or after «Salir», nobody", async () => {
  vi.spyOn(leftSession, "isIt").mockReturnValue(true);
  expect(await accountInCut(failed(0))).toBeNull();
  vi.mocked(offlineDevice.read).mockResolvedValue(null);
  expect(await accountInCut(failed(0))).toBeNull();
});
