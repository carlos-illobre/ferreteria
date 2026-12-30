// RF-GE-14: when a box says its problem, and what a box that reads what is typed tells its form.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { expect, it, vi } from "vitest";
import { runHook } from "../../store/runHook";
import { boxProblem } from "./boxProblem";
import { FormContext, type FormState } from "./FormContext";
import { useBoxProblem } from "./useBoxProblem";
import { useOwnProblem } from "./useOwnProblem";

const problems = [
  { id: "cuil", name: "el CUIL" },
  { id: "day", name: "la fecha", wrong: "No se entiende." },
  { id: "kind", name: "", line: "Esperá." },
];
const form = (more: Partial<FormState> = {}): FormState => ({
  ...{ problems, isTried: false, hasLeft: () => true },
  ...{ leave: vi.fn(), setOwn: vi.fn(), try: vi.fn(), ...more },
});

it("RF-GE-14: on leaving it, only what is wrong; after a try, also what is missing", () => {
  const said = (state: FormState) =>
    ["cuil", "day", "kind", "other"].map((id) => boxProblem(state, id)?.text);
  expect(said(form())).toEqual([undefined, "No se entiende.", undefined, undefined]);
  expect(said(form({ hasLeft: () => false }))).toEqual([undefined, undefined, undefined, undefined]);
  expect(said(form({ isTried: true }))).toEqual(["Falta el CUIL.", "No se entiende.", undefined, undefined]);
  expect(boxProblem(form(), "day")).toMatchObject({ id: "day-problem", isAlone: true });
  expect(boxProblem(form({ isTried: true }), "day")?.isAlone).toBe(false);
});

it("RF-GE-14: outside a form that is checked nothing is said", () => {
  expect(runHook(() => useBoxProblem("day"))).toBeNull();
  expect(runHook(() => useOwnProblem("day", "No."))).toBe(false);
});

it("RF-GE-14: a box in a form says it through it", () => {
  const state = form({ isTried: true });
  const inForm = <T>(hook: () => T): T =>
    runHook(hook, (inner) => h(FormContext.Provider, { value: state }, inner));
  expect(inForm(() => useBoxProblem("day"))?.text).toBe("No se entiende.");
  expect(inForm(() => useOwnProblem("day", "No."))).toBe(true);
  expect(inForm(() => useOwnProblem(undefined, "No."))).toBe(false);
});

it("RF-GE-14: a box tells its form what is wrong as it is typed, and nothing once it is gone", () => {
  const state = form();
  const Box = ({ id, wrong }: { id?: string; wrong: string | null }): null => {
    useOwnProblem(id, wrong);
    return null;
  };
  const parent = {} as Element;
  const show = (props: Parameters<typeof Box>[0] | null): void =>
    void act(() => render(h(FormContext.Provider, { value: state }, props && h(Box, props)), parent));
  show({ id: "day", wrong: "No." });
  expect(state.setOwn).toHaveBeenLastCalledWith("day", "No.");
  show({ id: "day", wrong: null });
  expect(state.setOwn).toHaveBeenLastCalledWith("day", null);
  show({ id: "day", wrong: "No." });
  show(null);
  expect(state.setOwn).toHaveBeenLastCalledWith("day", null);
  const { length } = vi.mocked(state.setOwn).mock.calls;
  show({ wrong: "No." });
  expect(state.setOwn).toHaveBeenCalledTimes(length);
});
