// A product's row in its supplier's sheet and «Está mal» (RF-LP-23, RF-LP-24, ADR-0067 §8; ADR-0046 «Stores del frontend»).
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { ProductRow } from "@shared/lists/productRowTypes";
import { deviceRows } from "../DeviceCatalog/deviceCatalog";
import { createProductRow, type ProductRowStore } from "./createProductRow";
import { markDoubted } from "./markDoubted";
import * as api from "./productRowApi";
import { doubtText, missingText, placeText, rowNotes } from "./rowTexts";

vi.mock("./mocks/productRowApi", { spy: true });

const onDoubt = vi.fn();
const opened = async (productId: string): Promise<ProductRowStore> => {
  const store = createProductRow(productId, onDoubt);
  await store.load();
  return store;
};
const rowIn = ({ row }: ProductRowStore): ProductRow => {
  if (!row.value || row.value === "failed") throw new Error("There is no row.");
  return row.value;
};
const settled = (store: ProductRowStore): Promise<void> =>
  vi.waitFor(() => expect(store.sending.value).toBeNull());

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the row (RF-LP-23)", () => {
  it("where it is, in one row or in several", async () => {
    expect(placeText(rowIn(await opened("any")))).toBe("fila 214");
    const twice = rowIn(await opened("twice"));
    expect(placeText(twice)).toBe("filas 214 y 388");
    expect(rowNotes(twice)).toEqual(["Su código está en 2 filas."]);
  });

  it("says when its code is not there, when the file is gone and when there is no list", async () => {
    const notFound = rowIn(await opened("notFound"));
    expect(placeText(notFound)).toBeNull();
    expect(missingText(notFound)).toBe("El código de este producto no está en la planilla.");
    expect(rowNotes(notFound)).toEqual(["Ya no viene en la lista de ERPA."]);
    const noFile = rowIn(await opened("noFile"));
    expect(missingText(noFile)).toBe("El archivo de esa lista ya no está guardado.");
    expect(missingText({ ...noFile, list: null })).toBe("Todavía no hay una lista importada de ERPA.");
    expect(missingText(rowIn(await opened("any")))).toBeNull();
  });

  it("says whose day its price is, what is hidden and that a newer list waits", async () => {
    const kept = rowIn(await opened("kept"));
    expect(rowNotes(kept)).toEqual([
      "Sin actualizar: su precio es el de la lista del 02/11/2026.",
      "2 columnas escondidas por el proveedor.",
      "Hay una lista más nueva sin importar: «Lista ERPA enero.xlsx», subida hoy, 10:00.",
    ]);
    expect(rowNotes({ ...kept, hiddenColumns: 1 })).toContain("1 columna escondida por el proveedor.");
  });

  it("RF-GE-01: one that could not be brought is asked for again", async () => {
    vi.mocked(api.getProductRow).mockRejectedValueOnce(httpFailure("offline"));
    const store = await opened("any");
    expect(store.row.value).toBe("failed");
    await store.load();
    expect(rowIn(store).state).toBe("found");
  });
});

describe("«Está mal» (RF-LP-24)", () => {
  it("with a line, the product is in doubt, and settled it is not any more", async () => {
    const store = await opened("told");
    store.note.value = " Vino a $ 8.400 ";
    store.report();
    await settled(store);
    expect(api.reportPrice).toHaveBeenCalledWith(
      { productId: "told", note: "Vino a $ 8.400" },
      expect.any(String),
    );
    expect(store.note.value).toBeNull();
    expect(onDoubt).toHaveBeenLastCalledWith(true);
    const { doubt } = rowIn(store);
    expect(doubt && doubtText(doubt)).toBe("Lo avisó Usuario de prueba, hoy, 10:04: «Vino a $ 8.400»");
    store.settle("right");
    await settled(store);
    expect(rowIn(store).doubt).toBeNull();
    expect(onDoubt).toHaveBeenLastCalledWith(false);
  });

  it("the line is optional, and the row may not have come", async () => {
    const store = createProductRow("untold", onDoubt);
    store.report();
    await settled(store);
    expect(api.reportPrice).toHaveBeenCalledWith({ productId: "untold" }, expect.any(String));
    expect(store.row.value).toBeNull();
    expect(doubtText({ by: "Ana", when: "02/12", note: null })).toBe("Lo avisó Ana, 02/12.");
  });

  it("RF-GE-02: what fails keeps what was written, with «Reintentar»", async () => {
    const store = await opened("fails");
    vi.mocked(api.reportPrice).mockRejectedValueOnce(httpFailure("saveFailed"));
    store.note.value = "No es";
    store.report();
    await settled(store);
    expect(store.note.value).toBe("No es");
    expect(lastToast()?.text).toBe("No se pudo avisar que el precio está mal");
  });

  it("RF-LP-24: somebody settled it first: the row of now says so", async () => {
    const store = await opened("late");
    const late = { kind: "saveFailed", status: 409, code: "doubt_settled", message: "" } as const;
    vi.mocked(api.settlePrice).mockRejectedValueOnce(new HttpError(late));
    store.settle("corrected");
    await settled(store);
    expect(onDoubt).toHaveBeenLastCalledWith(false);
    await vi.waitFor(() => expect(rowIn(store).doubt).toBeNull());
    vi.mocked(api.settlePrice).mockRejectedValueOnce(httpFailure("saveFailed"));
    store.settle("corrected");
    await settled(store);
    expect(lastToast()?.text).toBe("No se pudo resolver el precio en duda");
  });

  it("RF-LP-24: «Ya se corrigió» with the same price still: it says so, and stays in doubt", async () => {
    const store = await opened("unchanged");
    const same = { kind: "saveFailed", status: 409, code: "price_unchanged", message: "" } as const;
    vi.mocked(api.settlePrice).mockRejectedValueOnce(new HttpError(same));
    store.settle("corrected");
    await settled(store);
    expect(lastToast()?.text).toContain("El precio sigue siendo el que avisaron que está mal");
    expect(lastToast()?.failure).toBeUndefined();
    expect(onDoubt).not.toHaveBeenCalled();
  });

  it("is seen at once in the finders and in the sale", () => {
    const isDoubted = (): unknown => deviceRows.value.find(({ id }) => id === "p1")?.isPriceDoubted;
    markDoubted("p1", true);
    expect(isDoubted()).toBe(true);
    markDoubted("p1", false);
    expect(isDoubted()).toBeUndefined();
  });
});
