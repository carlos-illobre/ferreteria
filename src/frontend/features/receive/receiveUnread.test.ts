// The store of Recepción with no AI chosen (RF-GE-10, ADR-0034 §1): the photo is not read; the delivery note is
// typed by hand beside it, and its reading is kept so that confirming makes it an example.
import { afterEach, describe, expect, it, vi } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import * as api from "./api";
import { erpaDeliveryNote } from "./mocks/erpaDeliveryNote";
import { receivingOf } from "./receivingOf";
import { loaded, photo, resetEachTest } from "./receiveTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

afterEach(() => {
  aiSpend.value = "ok";
});

describe("with no AI chosen", () => {
  it("RF-GE-10: the photo taken opens the delivery note by hand, with the photo kept and its reading", async () => {
    const store = await loaded();
    vi.mocked(api.readDeliveryNote).mockImplementationOnce(async () => {
      aiSpend.value = "notChosen";
      return { ...erpaDeliveryNote, lines: [], supplier: "", readingId: "e1" };
    });
    await store.read(photo);
    expect([store.step.value, store.isManual.value, store.lines.value, store.photo.value]).toEqual([
      "verify",
      true,
      [],
      photo,
    ]);
    expect(store.readingId.value).toBe("e1");
    store.addLine({ id: "p9", name: "Martillo", listPrice: 9000 } as never);
    expect(receivingOf(store).reading).toEqual({ readingId: "e1", isCorrected: true });
  });
});
