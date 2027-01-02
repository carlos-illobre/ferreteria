// The store of Planillas (CU-04; ADR-0046 «Stores del frontend»): a list's state and its file.
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { myPermissions } from "@domain/Access/myPermissions";
import type { SupplierList } from "@shared/lists/types";
import * as api from "./api";
import { ListsContext } from "./ListsContext";
import { file, go, loaded, pending } from "./listsTestStore";
import { useListFile } from "./components/useListFile";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("a list's state and its file", () => {
  it.each([
    ["rejected", pending({ state: "rejected" }), "Quedó en Anomalías: dos lectores la reconocen"],
    [
      "asked",
      pending({ parserRequest: { on: "11/12", state: "waiting" } }),
      "Lector pedido el 11/12: cuando esté, la planilla se importa sola",
    ],
    [
      "not recognised",
      pending({ parserRequest: { on: "07/12", state: "notRecognized" } }),
      "El lector nuevo no la reconoce: sigue en Anomalías",
    ],
  ])("RF-LP-02 RF-LP-04: a file %s says why", async (_, list, text) => {
    const store = await loaded();
    store.tellState(list);
    expect(lastToast()?.text).toBe(text);
  });

  it("RF-AN-04: «Ver» for whoever sees that kind of anomaly, not with another kind's permission", async () => {
    const store = await loaded();
    const waiting = pending({ parserRequest: { on: "07/12", state: "waiting" } });
    myPermissions.value = new Set(["lists.import", "anomalies.errors"]);
    store.tellState(waiting);
    expect(lastToast()?.action).toBeUndefined();
    myPermissions.value = new Set(["lists.import", "anomalies.view"]);
    store.tellState(waiting);
    myPermissions.value = null;
    expect(lastToast()?.action?.label).toBe("Ver");
  });

  it("RF-AN-04: «Ver» goes to Anomalías", async () => {
    (await loaded()).tellState(pending({ state: "rejected" }));
    lastToast()?.action?.onClick();
    expect(go).toHaveBeenCalledWith("/anomalies");
  });

  it("RF-US-22: without «Anomalías del negocio» it says why, without «Ver»", async () => {
    const store = await loaded();
    myPermissions.value = new Set(["lists.import"]);
    store.tellState(pending({ parserRequest: { on: "07/12", state: "notRecognized" } }));
    myPermissions.value = null;
    expect(lastToast()?.text).toBe("El lector nuevo no la reconoce: sigue en Anomalías");
    expect(lastToast()?.action).toBeUndefined();
  });

  it("CU-04: a list in force says nothing", async () => {
    const store = await loaded();
    store.tellState(store.lists.value[1] as SupplierList);
    expect(lastToast()).toBeUndefined();
  });

  it("RF-LP-18: «Descargar» gets the file as uploaded", async () => {
    const store = await loaded();
    const [list] = store.lists.value as [SupplierList];
    store.download(list);
    expect(api.getSheetFile).toHaveBeenCalledWith(list);
    expect(lastToast()).toMatchObject({ text: "Se descargó «Lista ERPA diciembre.xlsx»" });
  });

  it("RF-LP-10: choosing a file imports it", async () => {
    const store = await loaded();
    const picker = runHook(useListFile, (inner) => h(ListsContext.Provider, { value: store }, inner));
    const field = { files: [file], value: "C:\\lista.xlsx" };
    (picker.input.props as { onChange: (event: unknown) => void }).onChange({ currentTarget: field });
    expect(api.importSheet).toHaveBeenCalledWith(file, expect.any(String));
  });
});
