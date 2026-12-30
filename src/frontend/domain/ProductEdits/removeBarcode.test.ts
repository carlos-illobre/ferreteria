// RF-VE-10 RNF-08 RF-GE-02: «Deshacer» of a code taken off that could not be done: when the code is gone it says so and the
// screen goes back; any other failure keeps «Reintentar».
import { afterEach, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./productEditsApi";
import { removeBarcode } from "./removeBarcode";

vi.mock("./mocks/productEditsApi", { spy: true });
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

const answered = (status: number): HttpError =>
  new HttpError({ kind: "saveFailed", status, code: null, message: "" });
const gone = "No se pudo deshacer: el producto ya no tiene ese código. Escanealo de nuevo para ponérselo.";
const failed = "No se pudo guardar el cambio del código de barras";

it.each([
  ["a code that is gone", answered(409), gone],
  ["a server failure", answered(500), failed],
  ["a failure that is no answer", new Error("broken"), failed],
])("RF-VE-10: undoing with %s", async (_, error, text) => {
  const isGone = text === gone;
  const undoPutBack = vi.fn();
  const product = { id: "p1", name: "Llave" };
  removeBarcode({ product, code: "111", hide: vi.fn(), putBack: () => undoPutBack });
  vi.mocked(api.saveBarcodeRemoved).mockRejectedValueOnce(error);
  lastToast()?.onUndo?.();
  await vi.waitFor(() => expect(lastToast()?.text).toBe(text));
  expect([undoPutBack.mock.calls.length, lastToast()?.failure === undefined]).toEqual([
    isGone ? 1 : 0,
    isGone,
  ]);
});
