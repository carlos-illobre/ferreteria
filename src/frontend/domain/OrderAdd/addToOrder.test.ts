// «Al pedido de PROVEEDOR» (CU-12 step 1, RF-LP-15, RNF-08, RF-GE-05): shown at once, sent once «Deshacer» is gone,
// and kept in a notice with «Reintentar» when it could not be sent.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { Product } from "@shared/sell/types";
import { addToOrder } from "./addToOrder";
import * as api from "./orderAddApi";

vi.mock("./mocks/orderAddApi", { spy: true });

const product = mockRows[0] as Product;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("a product to its supplier's draft order (RF-LP-15)", () => {
  it("RF-LP-15: the toast names it from a list, and it is sent 5 s later", async () => {
    addToOrder({ product, isNamed: true });
    expect(lastToast()?.text).toBe(`Se sumó «${product.name}» al pedido en borrador de ${product.supplier}`);
    expect(api.saveToOrder).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveToOrder).toHaveBeenCalledExactlyOnceWith(product.id, expect.any(String));
  });

  it("RNF-08: on its own screen the toast names the supplier; «Deshacer» sends nothing", async () => {
    addToOrder({ product, isNamed: false });
    expect(lastToast()?.text).toBe(`Se agregó al pedido de ${product.supplier} (borrador)`);
    lastToast()?.onUndo?.();
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveToOrder).not.toHaveBeenCalled();
  });

  it("RF-GE-05: not sent, it says so and «Reintentar» sends it again", async () => {
    vi.mocked(api.saveToOrder).mockRejectedValueOnce(httpFailure("offline"));
    addToOrder({ product, isNamed: true });
    await vi.advanceTimersByTimeAsync(5000);
    expect(lastToast()?.text).toBe(`No se pudo sumar «${product.name}» al pedido de ${product.supplier}`);
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(api.saveToOrder).toHaveBeenCalledTimes(2);
  });
});
