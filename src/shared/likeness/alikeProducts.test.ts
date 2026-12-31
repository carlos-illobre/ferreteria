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
