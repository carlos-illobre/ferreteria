// What is done in Planillas with a sheet on its way and with the VAT of a list (CU-04, RF-LP-06, RF-LP-20, RF-LP-21; ADR-0046 «Stores del frontend»).
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { SupplierList } from "@shared/lists/types";
import * as api from "./api";
import { go, loaded, pending } from "./listsTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("«Contestar»", () => {
  it("RF-LP-21: goes to the question; one older than the list in force, to its window", async () => {
    const store = await loaded();
    store.openPath("unanswered");
    await vi.waitFor(() => expect(go).toHaveBeenCalledWith("/lists/path/unanswered"));
    store.openPath("older");
    await vi.waitFor(() => expect(store.window.value?.kind).toBe("older"));
  });

  it("RF-GE-02: one that could not be opened says so", async () => {
    vi.mocked(api.getSheetPath).mockRejectedValueOnce(httpFailure("offline"));
    (await loaded()).openPath("unanswered");
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo abrir esa planilla"));
  });
});

describe("an older list", () => {
  it("RF-LP-20: «Importar la vieja» imports it and shows what it ended in", async () => {
    const store = await loaded();
    const path = await api.getSheetPath("older");
    store.window.value = { kind: "older", path };
    store.importOlder(path);
    expect(store.isSending.value).toBe(true);
    await vi.waitFor(() => expect(store.isSending.value).toBe(false));
    expect(api.decideSheet).toHaveBeenCalledWith(
      { sheetId: "older", decision: "import" },
      expect.any(String),
    );
    expect(store.window.value).toBeNull();
    expect(go).toHaveBeenCalledWith("/lists/path/older");
  });
});

describe("the VAT of a list in force", () => {
  const vatOf = (lists: SupplierList[], id: string): string | undefined =>
    lists.find(({ sheetId }) => sheetId === id)?.vat?.label;

  it.each([
    [true, "Con IVA", "incluyen"],
    [false, "Sin IVA", "no incluyen"],
  ])("RF-LP-06: answered wrong, it is changed (%s)", async (isWithVat, label, said) => {
    const store = await loaded();
    const [list] = store.lists.value as [SupplierList];
    store.askVat(list);
    expect(store.window.value).toEqual({ kind: "vat", list });
    store.changeVat(list, isWithVat);
    await vi.waitFor(() => expect(store.window.value).toBeNull());
    expect(vatOf(store.lists.value, String(list.sheetId))).toBe(label);
    expect(lastToast()?.text).toBe(`Los precios de ERPA ${said} IVA`);
  });

  it("RF-LP-06: of a list whose supplier is not said", async () => {
    (await loaded()).changeVat(pending({ sheetId: "x" }), true);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("Los precios de esa lista incluyen IVA"));
  });

  it("RF-GE-02: what fails leaves the window as it was, with «Reintentar»", async () => {
    vi.mocked(api.changeListVat).mockRejectedValueOnce(httpFailure("saveFailed"));
    const store = await loaded();
    const [list] = store.lists.value as [SupplierList];
    store.askVat(list);
    store.changeVat(list, true);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo cambiar el IVA"));
    expect(store.window.value).not.toBeNull();
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(store.window.value).toBeNull();
  });

  it("RF-CF-07: a list without its file has nothing to send", async () => {
    (await loaded()).changeVat(pending({}), true);
    expect(api.changeListVat).not.toHaveBeenCalled();
  });
});
