// What Recepción leaves in the audit (RF-AU-03, RF-AU-05, RF-AU-08, RF-AU-10, RF-AU-14, RF-AN-03; ADR-0050 §1 and
// §3): a photo read and left unused, and the goods received with the note and its lines as confirmed (what was read
// next to it), its supplier only by id, how many lines and whether what was read was corrected. Reading a photo, or
// passing it between devices, writes nothing: no entry.
import { describe, expect, it } from "vitest";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import { postJson } from "@backend/app/postJson";
import { webpPhoto } from "@backend/reading/testReading";
import { confirmed, receiveApp, receiveIds } from "./receiveFixtures";

describe("Recepción in the audit", () => {
  it("RF-AU-03, RF-AU-05, RF-AU-14: the photo read is no entry; the goods received are one with the note, its lines and its supplier", async () => {
    const app = await receiveApp();
    const { readingId, document } = await app.readNote();
    await app.save(confirmed(document, readingId));
    const [saved, ...others] = await shownEntries(app.db);
    expect(others).toEqual([]);
    const lines = document.lines.length;
    expect(saved).toMatchObject({
      type: "receive.saved",
      text: `Recibió mercadería: ${lines} renglones`,
      counts: { lines },
      targets: [{ kind: "supplier", id: receiveIds.supplier, name: null }],
    });
    expect(saved?.changes[0]).toMatchObject({
      table: "receiving",
      kind: "insert",
      fields: { number: [null, document.number] },
    });
    const readTexts = saved?.changes
      .slice(1)
      .map(({ table, fields }) => [table, (fields["read_text"] as [null, string])[1]]);
    expect(readTexts?.sort()).toEqual(
      document.lines.map(({ readText }) => ["receiving_line", readText]).sort(),
    );
  });

  it("RF-AU-05, RF-AN-03: what was read and then corrected says so", async () => {
    const app = await receiveApp();
    const { readingId, document } = await app.readNote();
    const one = { ...confirmed(document), lines: confirmed(document).lines.slice(0, 1) };
    await app.save({ ...one, reading: { readingId, isCorrected: true } });
    expect((await shownEntries(app.db))[0]).toMatchObject({
      text: "Recibió mercadería: 1 renglón, corrigiendo lo leído de la foto",
      counts: { lines: 1, corrected: 1 },
    });
  });

  it("RF-AU-10: goods of a supplier not in the list are not received, with the code", async () => {
    const app = await receiveApp();
    const { document } = await app.readNote();
    expect((await app.save({ ...confirmed(document), supplier: "Otro" })).status).toBe(400);
    expect((await shownEntries(app.db))[0]).toMatchObject({
      type: "receive.saved",
      outcome: "rejected",
      outcomeCode: "unknown_supplier",
      changes: [],
    });
  });

  it("RF-AU-05, RF-AU-08: a photo read and left unused, by whoever may receive goods", async () => {
    const app = await receiveApp();
    const { readingId } = await app.readNote();
    await app.request("/api/reading/discard", postJson({ readingId }));
    expect((await shownEntries(app.db))[0]).toMatchObject({
      type: "reading.discarded",
      text: "Dejó sin usar una foto leída",
      group: "Fotos leídas",
      outcome: "done",
      reasons: [{ permission: "receive.save" }],
    });
  });

  it("RF-AU-03: the computer asking the phone for a photo, and the phone sending it, write nothing: no entry", async () => {
    const app = await receiveApp();
    await app.request("/api/receive/askPhoto", postJson({ isOpen: true }));
    const photo = { method: "POST", body: webpPhoto(5), headers: { "Content-Type": "image/webp" } };
    await app.request("/api/receive/phonePhoto", photo);
    expect(await shownEntries(app.db)).toEqual([]);
  });
});
