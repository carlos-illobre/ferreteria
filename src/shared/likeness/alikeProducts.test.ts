// RF-VE-16, ADR-0034 §4: invented lines of a notebook against an invented catalog: which are chosen, which are shown to pick from and
// which are left to be searched. A wrong product chosen is a failure whatever the rest does.
import { describe, expect, it } from "vitest";
import { alikeProducts } from "./alikeProducts";
import { type Choice, chooseAlike } from "./chooseAlike";
import { likeliest } from "./likeliest";
import { likenessCatalog } from "./likenessCatalogFixtures";
import { likenessIndex } from "./likenessIndex";
import { type Expected, notebookLines } from "./notebookLinesFixtures";
import { type LikenessProduct, readProduct } from "./readProduct";
import { trickyMissing, trickyPresent, trickyProducts } from "./trickyLinesFixtures";

const choiceIn = (catalog: LikenessProduct[]): ((line: string) => Choice<LikenessProduct>) => {
  const index = likenessIndex(catalog.map(readProduct));
  const sellsAt = (): number => 1;
  return (line) =>
    chooseAlike(likeliest(alikeProducts(index, line), sellsAt), { sellsAt, isNearPrice: () => false });
};
const choose = choiceIn(likenessCatalog);

// What came of a line, said as the table does.
const outcome = (line: string, expected: Expected): Expected => {
  const { chosen, options } = choose(line);
  if (chosen) return { chosen: chosen.name };
  if (!options.length) return { nothing: true };
  const names = options.map(({ name }) => name);
  const wanted = "shown" in expected ? expected.shown : "";
  return { shown: names.includes(wanted) ? wanted : names.join(" | ") };
};

describe("the lines of a notebook", () => {
  it.each(notebookLines)("RF-VE-16: «%s»", (line, expected) => {
    expect(outcome(line, expected)).toEqual(expected);
  });

  it("RF-VE-16: no more than five are shown", () => {
    expect(choose("tornillos").options).toHaveLength(5);
  });

  it("RF-VE-16: the name of a product, whole or cut short, never chooses another", () => {
    const cut = (name: string): string => name.replace(/\p{L}{6,}/gu, (word) => `${word.slice(0, 4)}.`);
    const wrong = likenessCatalog.flatMap(({ name }) =>
      [name, cut(name)].flatMap((text) => {
        const { chosen } = choose(text);
        return chosen && chosen.name !== name ? [`${text} → ${chosen.name}`] : [];
      }),
    );
    expect(wrong).toEqual([]);
  });

  it("RF-VE-16: the name of a product the shop no longer has chooses none in its place", () => {
    const wrong = likenessCatalog.flatMap((gone) => {
      const { chosen } = choiceIn(likenessCatalog.filter((product) => product !== gone))(gone.name);
      return chosen ? [`${gone.name} → ${chosen.name}`] : [];
    });
    expect(wrong).toEqual([]);
  });

  it("RF-VE-16: a product without brand, presentation nor a word in its name breaks nothing", () => {
    const odd = { id: "odd", name: "25", brand: null, presentation: null, isDiscontinued: false };
    const { chosen } = choiceIn([odd, { ...odd, id: "nail", name: "Clavo" }])("clavo");
    expect(chosen?.id).toBe("nail");
  });
});

describe("lines written to deceive", () => {
  const chooseTricky = choiceIn([...likenessCatalog, ...trickyProducts]);
  const chosenOf = (line: string): string | null => chooseTricky(line).chosen?.name ?? null;

  it.each(trickyPresent)("RF-VE-16: «%s», which the shop has", (line, expected) => {
    expect(chosenOf(line)).toBe(expected);
    expect(chooseTricky(line).options.length > 0).toBe(expected === null);
  });

  it.each(trickyMissing)("RF-VE-16: «%s», which the shop does not have, chooses none", (line) => {
    expect(chosenOf(line)).toBeNull();
  });

  const named = (name: string, more: Partial<LikenessProduct> = {}): LikenessProduct => ({
    ...{ id: name, name, brand: null, presentation: null, isDiscontinued: false, ...more },
  });

  // The only product of the shop with those words: alone, nothing else holds it back.
  it.each([
    ["llave T 6", "Llave L 6"],
    ["perfil L 10", "Perfil U 10"],
    ["perfil C aluminio 10", "Perfil U aluminio 10"],
    ["lampara E 27", "Lámpara G 27"],
    ["ramal y pvc 110", "Ramal T PVC 110"],
    ["cinta 3M", "Cinta métrica 3 m"],
    ["cinta 3 m", "Cinta 3M"],
    ["cinta 3", "Cinta 3M"],
    ["tarugo 10", "Tarugo 6 mm x 10 un"],
    ["tarugo 10", "Tarugo (x 10)"],
    ["clavo 1", 'Clavo 2" x 1 kg'],
    ["clavos 2 kg", "Clavo N° 2"],
    ["cable 2,5", "Cable 2 x 2,5 mm²"],
    ["cable 2,5 mm", "Cable 2 x 2,5 mm²"],
    ["cable 2 mm", "Cable 2 x 2,5 mm²"],
    ["codo 90", "Codo 90° 50 mm"],
    ["pica 10", 'Pico de loro 10"'],
    ["cerradura manija", "Cerradura SIN manija"],
    ["mecha .8", "Mecha 8 mm"],
    ["mecha ,8", "Mecha 8 mm"],
    ["llave luz un punto", "Llave de luz dos puntos"],
    ["conector 1/2", 'Colector 1/2"'],
    ["pincel 3", 'Pinceleta 3"'],
  ])("RF-VE-16: «%s» is not «%s»", (line, only) => {
    expect(choiceIn([named(only), named("Balde")])(line).chosen).toBeNull();
  });

  it.each([
    ["Silicona 280 ml", "SILIC. 280 ml"],
    ["silic. 280", "Silicona 280 ml", "SILIC. 280 ml"],
    ["silicona 280", "Silicona 280 ml", "SIL. 280 ml"],
  ])("RF-VE-16: «%s», two products equal but for how they are cut short: both are shown", (line, ...some) => {
    const names = some.length > 1 ? some : [line, ...some];
    const { chosen, options } = choiceIn([...names, "Balde"].map((name) => named(name)))(line);
    expect(chosen).toBeNull();
    expect(options.map(({ name }) => name).sort()).toEqual([...names].sort());
  });

  it("RF-VE-16: «3M» is the brand too; if it may be the metres of another, both are shown", () => {
    const tapes = [named("Cinta aisladora", { brand: "3M" }), named("Cinta métrica 5 m")];
    expect(choiceIn(tapes)("cinta 3M").chosen?.name).toBe("Cinta aisladora");
    expect(choiceIn([...tapes, named("Cinta métrica 3 m")])("cinta 3M").options).toHaveLength(2);
  });
});
