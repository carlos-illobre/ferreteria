// Productos remembers the % chosen for a product (RF-PR-02, RF-GE-02): it shows at once, is saved for the
// product's next sale and stays chosen when the save fails.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { signal } from "@preact/signals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Product } from "@shared/sell/types";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import * as api from "./api";
import type { CatalogStore } from "./CatalogContext";
import { catalogActions } from "./catalogActions";
import { createCatalog } from "./createCatalog";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

const loaded = async (): Promise<CatalogStore> => {
  const catalog = createCatalog(await api.getCatalogData(), {
    products: signal<Product[]>(mockRows),
    prep: signal(null),
    ranks: signal(new Map()),
  });
  return { ...catalog, ...catalogActions(catalog) };
};

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the % chosen in Productos (RF-PR-02)", () => {
  it("RF-PR-02: it shows at once and is remembered for the product", async () => {
    const store = await loaded();
    store.setMarkup("p2", 50);
    expect(store.markups.value["p2"]).toBe(50);
    expect(editsApi.saveMarkup).toHaveBeenCalledWith("p2", 50);
  });

  it.each<HttpErrorKind>(["saveFailed", "sessionExpired", "offline"])(
    "RF-GE-02: not saved (%s), it stays chosen, with «Reintentar»",
    async (kind) => {
      const store = await loaded();
      vi.mocked(editsApi.saveMarkup).mockRejectedValueOnce(httpFailure(kind));
      store.setMarkup("p2", 25);
      await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar el porcentaje"));
      expect(store.markups.value["p2"]).toBe(25);
    },
  );
});
