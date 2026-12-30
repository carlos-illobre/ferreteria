// RF-VE-10 RF-GE-02: «Deshacer» refused (409) leaves on screen what the product really has.
import { expect, it, vi } from "vitest";
import { signal } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import type { Product } from "@shared/sell/types";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./productEditsApi";
import { productEdits } from "./productEdits";

vi.mock("./mocks/productEditsApi", { spy: true });

it("RF-VE-10: 111 taken off, 222 associated, «Deshacer» of 111 refused: the product shows 222", async () => {
  const products = signal([
    {
      id: "p1",
      name: "Llave",
      barcode: "111",
      barcodes: ["111"],
    } as unknown as Product,
  ]);
  const edits = productEdits(products);
  edits.removeBarcode(products.value[0] as Product, "111");
  const undo = toastList.value.at(-1)?.onUndo;
  edits.saveBarcode("p1", "222");
  const gone = new HttpError({
    kind: "saveFailed",
    status: 409,
    code: "barcode_gone",
    message: "",
  });
  vi.mocked(api.saveBarcodeRemoved).mockRejectedValueOnce(gone);
  undo?.();
  await vi.waitFor(() => expect(toastList.value.at(-1)?.text).toMatch(/ya no tiene ese código/));
  expect(products.value[0]).toMatchObject({
    barcode: "222",
    barcodes: ["222"],
  });
  expect(toastList.value.at(-1)?.failure).toBeUndefined();
});
