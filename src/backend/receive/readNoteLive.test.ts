// A delivery note seen while its photo is read, against the real server (CU-13 step 2, RF-CO-02, RF-CO-07; ADR-0034 §9).
import { afterEach, describe, expect, it, vi } from "vitest";
import { inventedDocuments } from "@backend/reading/mocks/inventedDocuments";
import { reader } from "@backend/reading/reader";
import { webpPhoto } from "@backend/reading/testReading";
import type { DeliveryNote, SeenNoteLine } from "@shared/receive/types";
import { type ReceiveApp, receiveApp, receiveIds } from "./receiveFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("seen while it is read (ADR-0034 §9)", () => {
  const seen = async (app: ReceiveApp) => {
    const response = await app.request("/api/receive/read", {
      method: "POST",
      body: webpPhoto(4),
      headers: { "Content-Type": "image/webp", Accept: "text/event-stream" },
    });
    const events = [...(await response.text()).matchAll(/^data: (.*)$/gm)].map(
      ([, data]) =>
        JSON.parse(String(data)) as {
          told?: { element?: SeenNoteLine };
          answer?: { body: string };
        },
    );
    const { document } = JSON.parse(events.at(-1)?.answer?.body ?? "") as { document: DeliveryNote };
    return { told: events.flatMap(({ told }) => told?.element ?? []), document };
  };
  const writes = (written: unknown): void => {
    vi.spyOn(reader, "read").mockImplementationOnce(async (_kind, _image, { onText }) => {
      onText(JSON.stringify(written));
      return { output: inventedDocuments.deliveryNote, costUsdE6: 1000 };
    });
  };

  it("RF-CO-02 RF-CO-07: each line comes linked as at the end, with its supplier, number and day", async () => {
    const { told, document } = await seen(await receiveApp());
    expect(told.map(({ line }) => line)).toEqual(document.lines);
    const { supplier, number, date, takenAt } = document;
    expect(told[0]).toMatchObject({ supplier, number, date, takenAt });
    expect(supplier).toBe("Proveedor de prueba");
  });

  it("RF-CO-02: what was not read yet, or is no supplier, comes empty, and the answer is the one that counts", async () => {
    const { lines } = inventedDocuments.deliveryNote;
    writes({ toString: 1, supplier: 12, number: null, lines, date: "2026-12-01" });
    const { told, document } = await seen(await receiveApp());
    expect(told).toHaveLength(3);
    expect(told[0]).toMatchObject({
      supplier: "",
      number: "",
      date: "2026-12-16",
      line: { productId: null },
    });
    expect(document.lines[0]?.productId).toBe(receiveIds.screws);
  });
});
