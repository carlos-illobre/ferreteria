// RF-GE-10: what each example's answer says in words, for the owner to check it against its photo.
import { describe, expect, it } from "vitest";
import { exampleFacts } from "./exampleFacts";
import { inventedDocuments } from "./mocks/inventedDocuments";

describe("exampleFacts", () => {
  it("RF-GE-10: a delivery note: its supplier, number, day, each line and the invoice that came with it", () => {
    expect(exampleFacts.deliveryNote(inventedDocuments.deliveryNote)).toEqual([
      ["Proveedor", "Proveedor de prueba"],
      ["Número", "R 0001-00001234"],
      ["Fecha", "16/12/2026"],
      ["Renglón 1", "2 × Tornillo autoperforante 8x1 (x100) · código 1001 · $ 4.500"],
      ["Renglón 2", "10 × Cinta aisladora 20 m negra · código 1002 · $ 1.200"],
      ["Renglón 3", "1 × Llave térmica 2x16 A · Sin cargar"],
      ["Factura", "A 0001-00005678 · $ 33.015 · vence 15/01/2027"],
    ]);
  });

  it("RF-GE-10: what was left empty says so", () => {
    const empty = { supplier: null, number: " ", date: null, invoice: null };
    expect(
      exampleFacts.deliveryNote({
        ...empty,
        lines: [{ code: null, text: "Lija", quantity: null, price: null }],
      }),
    ).toEqual([
      ["Proveedor", "Sin cargar"],
      ["Número", "Sin cargar"],
      ["Fecha", "Sin cargar"],
      ["Renglón 1", "? × Lija · Sin cargar"],
    ]);
  });

  it("RF-GE-10: an invoice and a receipt, field by field", () => {
    expect(exampleFacts.invoice(inventedDocuments.invoice)).toEqual([
      ["Proveedor", "Proveedor sin cargar"],
      ["Número", "A 0001-00005679"],
      ["Total", "$ 125.000"],
      ["Vence", "15/01/2027"],
    ]);
    expect(exampleFacts.receipt(inventedDocuments.receipt)).toEqual([
      ["Qué fue", "Gas · factura de noviembre"],
      ["Categoría", "Servicios"],
      ["Monto", "$ 24.600"],
      ["Se pagó el", "10/12/2026"],
    ]);
  });

  it("RF-GE-10: a notebook page: its day and each sale with how it was paid and, on account, who", () => {
    const line = { written: "", product: "Lija 120", quantity: 2.5, price: 1200 };
    expect(
      exampleFacts.notebook({
        day: "2026-12-15",
        lines: [
          { ...line, paymentMethod: "account", customer: "Cliente de prueba" },
          { ...line, paymentMethod: null, customer: null },
        ],
      }),
    ).toEqual([
      ["Día", "15/12/2026"],
      ["Renglón 1", "2,5 × Lija 120 · $ 1.200 · Cuenta corriente · Cliente de prueba"],
      ["Renglón 2", "2,5 × Lija 120 · $ 1.200"],
    ]);
  });
});
