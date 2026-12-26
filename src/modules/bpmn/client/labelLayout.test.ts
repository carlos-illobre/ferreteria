// ADR-0051 §3, RNF-30: a name in lines that fit its shape, broken between words, and cut inside a word only when the
// word is longer than a line.
import { describe, expect, it } from "vitest";
import { growth } from "../shared/cpuFixtures";
import { labelLayout } from "./labelLayout";

describe("labelLayout (RNF-30)", () => {
  it.each([
    { text: "Cobrar", length: 16, lines: ["Cobrar"] },
    { text: "Revisar el pedido del cliente", length: 16, lines: ["Revisar el", "pedido del", "cliente"] },
    { text: "  Armar   el\npedido ", length: 16, lines: ["Armar el pedido"] },
    { text: "Desarmadorparatornillos", length: 10, lines: ["Desarmador", "paratornil", "los"] },
    { text: "Él pagó 😀😀", length: 4, lines: ["Él", "pagó", "😀😀"] },
    { text: "a b", length: 0, lines: ["a", "b"] },
    { text: "   ", length: 16, lines: [] },
  ])("lays «$text» in lines of $length", ({ text, length, lines }) => {
    expect(labelLayout(text, length)).toEqual(lines);
  });

  it("fits a name of 200 letters without spaces in lines of the length", () => {
    const lines = labelLayout("x".repeat(200), 13);
    expect(lines).toHaveLength(16);
    expect(lines.every((line) => line.length <= 13)).toBe(true);
  });

  it("S6 UI-1 RF-PN-21: a long text is laid out in one pass: four times the words take about four times as long, never sixteen", () => {
    expect(labelLayout("ab ".repeat(100_000), 20)).toHaveLength(Math.ceil(100_000 / 7));
    expect(growth((words) => labelLayout("ab ".repeat(words), 20), 100_000)).toBeLessThan(8);
  });
});
