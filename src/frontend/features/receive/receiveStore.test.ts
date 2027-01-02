// The store of Recepción (CU-13, ADR-0046 «Stores del frontend»): reading the photo, checking it against the
// open order and loading it by hand.
import { h } from "preact";
import { describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import type { ReceivedLine } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import * as api from "./api";
import { erpaDeliveryNote } from "./mocks/erpaDeliveryNote";
import { CHECK_LOOK, lineNote, orderedNote } from "./lineTexts";
import { ReceiveContext } from "./ReceiveContext";
import { doneText, priceText, shortText, totalText } from "./receiveTexts";
import { loaded, photo, read, resetEachTest } from "./receiveTestStore";
import { useReceive } from "./useReceive";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

type Four = [ReceivedLine, ReceivedLine, ReceivedLine, ReceivedLine];
const [llave, suprabond, cinta, pinza] = erpaDeliveryNote.lines as Four;
const order = { id: "P-0042", status: "sent" as const };
const product = { id: "p9", name: "Martillo", listPrice: 9000 } as Product;

describe("reading the delivery note", () => {
  it("CU-13 step 2: what was read is checked against the supplier's open order", async () => {
    const store = await loaded();
    expect(store.step.value).toBe("photo");
    await read(store);
    expect([store.step.value, store.supplier.value, store.readingId.value]).toEqual(["verify", "ERPA", "r1"]);
    expect([store.order.value, store.warnings.value, store.confirmStop.value]).toEqual([order, 3, null]);
    expect(api.readDeliveryNote).toHaveBeenCalledExactlyOnceWith(photo, expect.any(Function));
  });

  it("RF-GE-09: a reading that fails leaves «No se pudo leer la foto», and reads the same photo again", async () => {
    const store = await loaded();
    vi.mocked(api.readDeliveryNote).mockRejectedValueOnce(new Error("no answer"));
    await store.read(photo);
    expect(store.step.value).toBe("failed");
    vi.mocked(api.readDeliveryNote).mockResolvedValueOnce({ ...erpaDeliveryNote, readingId: null });
    await store.read();
    expect(api.readDeliveryNote).toHaveBeenLastCalledWith(photo, expect.any(Function));
    expect(store.step.value).toBe("verify");
  });

  it("RF-GE-09: with no photo taken there is nothing to read", async () => {
    const store = await loaded();
    await store.read();
    expect(api.readDeliveryNote).not.toHaveBeenCalled();
  });

  it("CU-13: every piece of Recepción reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useReceive, (inner) => h(ReceiveContext.Provider, { value: store }, inner))).toBe(store);
  });
});

describe("correcting it", () => {
  it("RF-CO-07: a quantity goes up and down, never under 0", async () => {
    const store = await loaded();
    await read(store);
    store.stepLine(0, 1);
    expect(store.lines.value[0]?.quantity).toBe(6);
    expect(store.warnings.value).toBe(2);
    store.stepLine(2, -1);
    store.stepLine(2, -1);
    store.stepLine(2, -1);
    expect(store.lines.value[2]?.quantity).toBe(0);
  });

  it("CU-13: the supplier list opens next to what was tapped", async () => {
    const store = await loaded();
    const target = {} as HTMLElement;
    store.pickSupplier({ currentTarget: target } as unknown as MouseEvent);
    expect(store.supplierAnchor.value).toBe(target);
  });
});

describe("loading it by hand", () => {
  it("RF-GE-08 RF-GE-09: «Cargar a mano» discards the reading and starts with nothing", async () => {
    const store = await loaded();
    await read(store);
    store.manual();
    expect(api.discardReading).toHaveBeenCalledExactlyOnceWith("r1");
    expect([store.step.value, store.isManual.value, store.lines.value, store.confirmStop.value]).toEqual([
      "verify",
      true,
      [],
      "Primero elegí el proveedor.",
    ]);
    store.supplier.value = "ERPA";
    expect(store.confirmStop.value).toBe("Primero agregá lo que llegó.");
  });

  it("CU-13: a product found is a line with one; found again, one more; the number is typed", async () => {
    const store = await loaded();
    store.manual();
    store.addLine(product);
    store.addLine({ ...product, id: "p10" });
    store.addLine(product);
    store.setNumber("0001-1");
    expect(store.lines.value.map(({ productId, quantity }) => [productId, quantity])).toEqual([
      ["p9", 2],
      ["p10", 1],
    ]);
    expect(store.note.value?.number).toBe("0001-1");
  });

  it("CU-13: with nothing read, typing a number changes nothing", async () => {
    const store = await loaded();
    store.setNumber("0001-1");
    expect(store.note.value).toBeNull();
  });
});

describe("what the lines say", () => {
  it("RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09: why a line is not «Coincide», or what a box adds", () => {
    expect([llave, suprabond, cinta, pinza].map((line) => lineNote(line, order))).toEqual([
      "Pediste 6",
      "En el pedido: $ 6.660",
      "2 cajas = 20 un. al stock",
      "Sin producto: se crea provisorio",
    ]);
    expect(lineNote({ ...llave, quantity: 6 }, order)).toBe("");
    expect(lineNote({ ...suprabond, orderPrice: null }, order)).toBe("");
    expect(CHECK_LOOK.new.label).toBe("Nuevo");
  });

  it("RF-CO-07: under the quantity, what was ordered", () => {
    expect([llave, pinza].map((line) => orderedNote(line, order))).toEqual(["pedido: 6", "no se pidió"]);
    expect(orderedNote(llave, null)).toBeNull();
    expect(orderedNote({ ...llave, orderedQuantity: null }, order)).toBeNull();
  });

  it("RF-CO-07 RF-CO-09: what came short and at another price", () => {
    expect(shortText(llave)).toBe("Llegaron 5 llaves de 6 pedidas");
    expect(shortText({ ...suprabond, quantity: 1, shortName: "metal" })).toBe("Llegó 1 metal de 12 pedidos");
    expect(shortText({ ...suprabond, quantity: 2, shortName: "metal", orderedQuantity: null })).toBe(
      "Llegaron 2 metales de 0 pedidos",
    );
    expect(priceText(suprabond)).toBe("El Suprabond vino a $ 7.128 y en el pedido estaba a $ 6.660");
    expect(priceText({ ...llave, orderPrice: null })).toBe(
      "La llave vino a $ 8.478 y en el pedido estaba a $ 0",
    );
  });

  it("RF-CO-06 RF-IN-09: the total, and what became of the order", () => {
    const lines = erpaDeliveryNote.lines;
    expect(totalText(lines)).toMatch(/^4 renglones · 39 un\. · \$ /);
    expect(doneText(order, lines, 3)).toBe("El pedido P-0042 quedó recibido parcial · 3 avisos en Anomalías");
    expect(doneText(null, lines, 1)).toBe("Se recibió sin pedido · 1 aviso en Anomalías");
  });
});
