// RF-GE-10, ADR-0034 §1: a delivery note typed by hand from its photo while no AI is chosen is kept as an example
// with what was confirmed, as its reading should have said it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { noProviderChosen } from "@backend/reading/exampleFixtures";
import { keptAnswer } from "@backend/reading/keptAnswer";
import type { ReceivedLine } from "@shared/receive/types";
import { confirmed, receiveApp } from "./receiveFixtures";

afterEach(() => {
  vi.stubEnv("AI_READER", "invented");
});

describe("a delivery note typed from its photo", () => {
  it("RF-GE-10: the photo is not read, and confirming keeps each line with its supplier's code, name, quantity and price", async () => {
    const app = await receiveApp();
    const { document: note } = await app.readNote();
    noProviderChosen();
    const read = (await (await app.read()).json()) as { readingId: string; document: unknown };
    expect(read.document).toBeNull();
    const [listed, asRead, provisional] = note.lines as [ReceivedLine, ReceivedLine, ReceivedLine];
    const lines = [
      { ...listed, readText: "" },
      asRead,
      provisional,
      { ...provisional, provisionalName: "Llave térmica de 16 A" },
      { ...provisional, readText: "Cinta aisladora negra", provisionalName: null },
    ];
    const body = { ...confirmed({ ...note, lines }, read.readingId), number: "" };
    expect((await app.save(body)).status).toBe(200);
    const productOf = async (line: ReceivedLine) =>
      await app.db
        .selectFrom("product")
        .select(["code", "name"])
        .where("id", "=", line.productId as string)
        .executeTakeFirstOrThrow();
    const product = await productOf(listed);
    const other = await productOf(asRead);
    expect(await keptAnswer(app.db, read.readingId)).toEqual({
      supplier: note.supplier,
      number: null,
      date: note.date,
      lines: [
        { code: product.code, text: product.name, quantity: listed.quantity, price: listed.price },
        { code: other.code, text: asRead.readText, quantity: asRead.quantity, price: asRead.price },
        {
          code: null,
          text: "Llave térmica 2x16 A",
          quantity: provisional.quantity,
          price: provisional.price,
        },
        {
          code: null,
          text: "Llave térmica de 16 A",
          quantity: provisional.quantity,
          price: provisional.price,
        },
        {
          code: null,
          text: "Cinta aisladora negra",
          quantity: provisional.quantity,
          price: provisional.price,
        },
      ],
      invoice: note.invoice,
    });
  });
});
