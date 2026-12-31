// Confirming a delivery note (CU-13 step 4, RF-CO-04, RNF-08, ADR-0027): the goods show as received at once and
// are sent 5 s later; what fails to send stays to retry.
import { describe, expect, it, vi } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { httpFailure } from "@lib/http/httpFailure";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import { erpaDeliveryNote } from "./mocks/erpaDeliveryNote";
import { receivingOf } from "./receivingOf";
import { loaded, read, resetEachTest, sent } from "./receiveTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
const go = vi.fn<(path: string) => void>();

describe("confirming", () => {
  it("RF-IN-09 RF-CO-04: done at once, the anomalies counted, and sent 5 s later with its reading", async () => {
    const store = await loaded();
    await read(store);
    const receiving = receivingOf(store);
    store.confirm(go);
    expect([store.step.value, openAnomalyCount.value, store.readingId.value]).toEqual(["done", 7, null]);
    expect(lastToast()?.text).toBe("Se sumaron 39 unidades al stock · 3 avisos en Anomalías");
    lastToast()?.action?.onClick();
    expect(go).toHaveBeenCalledWith("/anomalies");
    await sent();
    expect(api.saveReceiving).toHaveBeenCalledExactlyOnceWith(receiving, expect.any(String));
    expect(receiving).toMatchObject({
      supplier: "ERPA",
      number: erpaDeliveryNote.number,
      invoice: erpaDeliveryNote.invoice,
      reading: { readingId: "r1", isCorrected: false },
    });
  });

  it("RF-US-22: without «Anomalías del negocio» the notice has no «Ver»", async () => {
    myPermissions.value = new Set(["receive.save"]);
    const store = await loaded();
    await read(store);
    store.confirm(go);
    expect(lastToast()?.text).toBe("Se sumaron 39 unidades al stock · 3 avisos en Anomalías");
    expect(lastToast()?.action).toBeUndefined();
    myPermissions.value = null;
  });

  it("RF-AN-04: the menu's count adds what the receiving opens only for whoever sees it, whatever else they see", async () => {
    myPermissions.value = new Set(["receive.save", "anomalies.errors"]);
    const store = await loaded();
    await read(store);
    store.confirm(go);
    expect([openAnomalyCount.value, lastToast()?.action]).toEqual([4, undefined]);
    lastToast()?.onUndo?.();
    expect(openAnomalyCount.value).toBe(4);
    myPermissions.value = new Set(["receive.save", "anomalies.view"]);
    store.confirm(go);
    myPermissions.value = null;
    expect(openAnomalyCount.value).toBe(7);
    expect(lastToast()).toMatchObject({ action: { label: "Ver" } });
  });

  it("RNF-08: «Deshacer» takes the delivery note back to revision and nothing is sent", async () => {
    const store = await loaded();
    await read(store);
    store.confirm(go);
    lastToast()?.onUndo?.();
    await sent();
    expect([store.step.value, openAnomalyCount.value, store.readingId.value]).toEqual(["verify", 4, "r1"]);
    expect(api.saveReceiving).not.toHaveBeenCalled();
  });

  it.each(failures)("RF-GE-05: not sent (%s), «Reintentar» sends it again", async (kind) => {
    const store = await loaded();
    await read(store);
    vi.mocked(api.saveReceiving).mockRejectedValueOnce(httpFailure(kind));
    store.confirm(go);
    await sent();
    expect(lastToast()?.text).toBe("No se pudo sumar al stock el remito de ERPA");
    await lastToast()?.failure?.onRetry();
    expect(api.saveReceiving).toHaveBeenCalledTimes(2);
  });
});

describe("what confirming sends", () => {
  it("RF-GE-07: the reading says the user corrected a quantity", async () => {
    const store = await loaded();
    await read(store);
    store.stepLine(0, 1);
    expect(receivingOf(store).reading).toEqual({ readingId: "r1", isCorrected: true });
  });

  it("RF-GE-07: or the supplier, or a line added", async () => {
    const store = await loaded();
    await read(store);
    store.supplier.value = "3GE";
    expect([store.order.value, store.warnings.value]).toEqual([null, 1]);
    expect(receivingOf(store).reading?.isCorrected).toBe(true);
    store.supplier.value = "ERPA";
    store.addLine({ id: "p9", name: "Martillo", listPrice: 9000 } as never);
    expect(receivingOf(store).reading?.isCorrected).toBe(true);
  });

  it("CU-13: loaded by hand, it carries no reading", async () => {
    const store = await loaded();
    store.manual();
    store.supplier.value = "ERPA";
    expect(receivingOf(store)).toMatchObject({ supplier: "ERPA", lines: [], reading: null, invoice: null });
  });
});
