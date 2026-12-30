// The phone connects itself to a computer already in (RF-US-06): it reads the computer's code and the fingerprint signs
// only the phone in; why it was not connected, in a toast. Against the mocks, no page.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { useComputerScan } from "./components/useComputerScan";
import { fakePage, testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const CODE = "AbCdEfGhIjKlMnOpQrSt-_";
const lastToast = (): string | undefined => toastList.value.at(-1)?.text;
const ends = { onClose: vi.fn(), onIn: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
  vi.mocked(api.saveCodeRead).mockResolvedValueOnce({
    computer: {
      ...{ browser: "Chrome", system: "Windows", askedAt: "10:00" },
      ...{ isSameNetwork: true, purpose: "connect" },
    },
    isSignedIn: false,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  toastList.value = [];
});

it("RF-US-06: the fingerprint approves it as what it is, and does not say that a computer went in", async () => {
  testHook(() => useComputerScan(CODE, ends));
  await vi.advanceTimersByTimeAsync(2000);
  expect(api.saveCodeApproval).toHaveBeenCalledWith(CODE, "connect", null);
  expect(lastToast()).toBe("Listo: entraste en este celular");
  expect([ends.onClose.mock.calls.length, ends.onIn.mock.calls.length]).toEqual([1, 1]);
});

it.each([
  [
    403,
    "phone_of_other_account",
    "En este celular está otra persona. Para conectarlo, tiene que salir y entrar vos.",
  ],
  [500, null, "No se pudo conectar el celular. Probá de nuevo."],
])("RF-US-06: not connected (%s %s)", async (status, code, text) => {
  const error = new HttpError({ kind: "saveFailed", status, code, message: "" });
  vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(error);
  testHook(() => useComputerScan(CODE, ends));
  await vi.advanceTimersByTimeAsync(200);
  expect(lastToast()).toBe(text);
  expect(ends.onIn).not.toHaveBeenCalled();
});
