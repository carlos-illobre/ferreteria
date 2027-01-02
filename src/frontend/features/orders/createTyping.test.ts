// RF-CO-05: what is typed in a box of discounts: it counts once, whole, or stays and says why.
import { signal } from "@preact/signals";
import { describe, expect, it, vi } from "vitest";
import { chainProblems } from "@shared/orders/parseChain";
import { createTyping, type TypingFacts } from "./createTyping";

const box = (given: Partial<Omit<TypingFacts, "onChange" | "onType">> = {}) => {
  const facts = {
    id: "order",
    chain: [1000],
    unread: signal<ReadonlySet<string>>(new Set()),
    ...given,
    onType: vi.fn(),
    onChange: vi.fn(),
  };
  return { facts, typing: createTyping(() => facts) };
};

describe("typing in a box of discounts", () => {
  it("RF-CO-05: each letter shows what it would be; it is saved once, on leaving", () => {
    const { facts, typing } = box();
    for (const text of ["1", "10", "10+", "10+5"]) typing.write(text);
    expect(facts.onType.mock.calls).toEqual([[[100]], [[1000]], [[1000]], [[1000, 500]]]);
    expect(facts.onChange).not.toHaveBeenCalled();
    typing.save();
    typing.save();
    expect(facts.onChange.mock.calls).toEqual([[[1000, 500]]]);
    expect(facts.onType).toHaveBeenLastCalledWith(null);
    expect([typing.text.value, typing.said.value]).toEqual([null, "10 y 5. Descuento real 14,5 por ciento"]);
  });

  it("RF-CO-05: what is not understood stays, says why and is not saved, until it is written again", () => {
    const { facts, typing } = box({ unread: signal<ReadonlySet<string>>(new Set(["p3"])) });
    typing.write("-10 -5 +21");
    expect(facts.onType).toHaveBeenLastCalledWith(null);
    typing.save();
    typing.save();
    expect([typing.text.value, typing.problem.value]).toEqual(["-10 -5 +21", chainProblems.vat]);
    expect([...facts.unread.value]).toEqual(["p3", "order"]);
    expect(facts.onChange).not.toHaveBeenCalled();
    typing.write("10+5");
    expect([typing.problem.value, [...facts.unread.value]]).toEqual([null, ["p3"]]);
  });

  it("RF-CO-05: «Sumar otro» goes on from what there is, or from what is typed", () => {
    const { typing } = box();
    expect(typing.addOne()).toBe("10+");
    typing.write("10+5");
    expect(typing.addOne()).toBe("10+5+");
  });

  it("RF-CO-05: left empty it is none, or what the box says; the same again is not saved", () => {
    const { facts, typing } = box();
    typing.write(" ");
    typing.save();
    expect(facts.onChange).toHaveBeenLastCalledWith([]);
    const { facts: line } = box({ whenEmpty: [1000, 500] });
    const own = createTyping(() => ({ ...line, onType: undefined }));
    own.write("");
    own.save();
    expect(line.onChange).toHaveBeenLastCalledWith([1000, 500]);
    const same = box();
    same.typing.write("10 %");
    same.typing.save();
    expect(same.facts.onChange).not.toHaveBeenCalled();
  });

  it("RF-CO-05: changed from somewhere else, what was typed is over", () => {
    const { facts, typing } = box();
    typing.drop();
    expect(facts.onType).not.toHaveBeenCalled();
    typing.write("+100");
    typing.save();
    typing.drop();
    expect([typing.text.value, typing.problem.value, facts.unread.value.size]).toEqual([null, null, 0]);
  });
});
