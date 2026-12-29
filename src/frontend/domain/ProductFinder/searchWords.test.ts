// RF-VE-14: the plural is the same word, and what is typed goes first where the name has it earlier.
import { describe, expect, it } from "vitest";
import { markedParts } from "./markedParts";
import { counted, product, search, soldInOrder } from "./searchFixtures";

describe("RF-VE-14, 1: the plural is the same word", () => {
  it.each([
    ["tornillo 8", "Tornillos Parker 8x1/4", "Tornillo hormigón 7,3x80"],
    ["pincel 3", "Set pinceles 3", "Pincel 30"],
    ["llaves", "Llave", "Llavesita"],
    ["pinceles", "Pincel", "Pincelesco"],
  ])("«%s»: «%s» before «%s»", (typed, first, second) => {
    const list = [second, first].map((name) => product(name));
    expect(search(typed, list)).toEqual([first, second]);
  });

  it("only the singular as a whole word is found too: nothing else more than before", () => {
    const list = ["Pintura gris", "Grifo", "Gripper", "Tornillo", "Atornillador", "Tornillo2"].map((name) =>
      product(name),
    );
    expect(search("gris", list)).toEqual(["Pintura gris"]);
    expect(search("tornillos", list)).toEqual(["Tornillo"]);
  });

  it("while a word is being typed, its plural is not taken for it", () => {
    const list = ["Llaves", "Llave", "Cables", "Cable", "Pintura gris", "Grifo"].map((name) => product(name));
    expect(search("llav", list)).toEqual(["Llave", "Llaves"]);
    expect(search("cabl", list)).toEqual(["Cable", "Cables"]);
    expect(search("gri", list)).toEqual(["Grifo", "Pintura gris"]);
  });
});

describe("RF-VE-14, 4: what is typed, earlier in the name", () => {
  const list = ["Cinta de silicona", "Silicona neutra", "Barbijo silicona"].map((name) => product(name));

  it("goes first, before the alphabetical order; also when the singular is what the name has", () => {
    expect(search("silicona", list)).toEqual(["Silicona neutra", "Barbijo silicona", "Cinta de silicona"]);
    expect(search("siliconas", list)[0]).toBe("Silicona neutra");
  });

  it("the first word typed is the one that counts", () => {
    const two = ["Neutra silicona", "Silicona neutra"].map((name) => product(name));
    expect(search("silicona neutra", two)[0]).toBe("Silicona neutra");
    expect(search("neutra silicona", two)[0]).toBe("Neutra silicona");
  });

  it("never over the match, the stock or the sales", () => {
    expect(search("silicona", list, { ranks: soldInOrder("Cinta de silicona") })[0]).toBe(
      "Cinta de silicona",
    );
    expect(search("silicona", [counted("Silicona agotada", 0), ...list]).at(-1)).toBe("Silicona agotada");
    expect(search("silicona", [product("Siliconado"), ...list]).at(-1)).toBe("Siliconado");
  });
});

describe("RF-VE-14: which letters go in bold", () => {
  const bold = (typed: string, name: string): string =>
    markedParts(name, typed.split(" "))
      .map(({ text, isMarked }) => (isMarked ? `[${text}]` : text))
      .join("");

  it.each([
    ["tornillos", "Tornillo largo", "[Tornillo] largo"],
    ["pinceles", "Set Pincel 3", "Set [Pincel] 3"],
    ["tornillo", "Set Tornillos", "Set [Tornillo]s"],
    ["llave 8", "Llave serie 800 18x8mm", "[Llave] serie 800 18x[8]mm"],
    ["union", "Unión doble", "[Unión] doble"],
    ["gris", "Grifo", "Grifo"],
    ["bulit", "Llave", "Llave"],
  ])("«%s» in «%s»", (typed, name, marked) => {
    expect(bold(typed, name)).toBe(marked);
  });
});
