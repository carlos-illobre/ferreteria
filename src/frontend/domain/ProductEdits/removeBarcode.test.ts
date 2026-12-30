// RF-VE-10 RNF-08 RF-GE-02: «Deshacer» of a code taken off that could not be done says so, and why when it is known.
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

const failed = "No se pudo guardar el cambio del código de barras";
it.each([
  [409, `${failed}: el producto ya no tiene ese código. Escanealo de nuevo para ponérselo.`],
  [500, failed],
])("RF-VE-10: an undo answered %s", async (status, text) => {
  const product = { id: "p1", name: "Llave" };
  removeBarcode({ product, code: "111", hide: vi.fn(), putBack: vi.fn() });
  const error = new HttpError({ kind: "saveFailed", status, code: null, message: "" });
  vi.mocked(api.saveBarcodeRemoved).mockRejectedValueOnce(error);
  lastToast()?.onUndo?.();
  await vi.waitFor(() => expect(lastToast()?.text).toBe(text));
});
