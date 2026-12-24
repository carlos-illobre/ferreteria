// The column the phone's board shows (CU-03, CU-17 on the phone, ADR-0009): the screen may set it, and hears
// when the person changes it. Vitest runs in Node: the hook is mounted as a screen would (boardPageFixtures).
import { describe, expect, it, vi } from "vitest";
import { mountHook } from "./boardPageFixtures";
import type { BoardColumn } from "./boardTypes";
import { usePhoneColumn } from "./usePhoneColumn";

const columns: BoardColumn<"open" | "doing" | "done">[] = [
  { id: "open", title: "Abiertas", icon: "inbox" },
  { id: "doing", title: "En curso", icon: "inbox" },
  { id: "done", title: "Resueltas", icon: "inbox" },
];

interface Props {
  column?: "open" | "doing" | "done";
  onChange?: (id: string) => void;
}

const mounted = (props: Props): ReturnType<typeof mountHook<Props, ReturnType<typeof usePhoneColumn>>> =>
  mountHook((p: Props) => usePhoneColumn(columns, p.column, p.onChange), props);

describe("usePhoneColumn", () => {
  it("CU-03: it starts on the column the screen asks for, or on the first one", () => {
    expect(mounted({ column: "done" }).value().active).toBe(2);
    expect(mounted({}).value().active).toBe(0);
  });

  it("CU-17: the screen moves it to another column", () => {
    const hook = mounted({ column: "open" });
    hook.update({ column: "doing" });
    expect(hook.value().active).toBe(1);
    hook.update({});
    expect([hook.value().active, hook.value().activeRef.current]).toEqual([1, 1]);
  });

  it("CU-03: the person changes it and the screen hears it, only when it is another column", () => {
    const onChange = vi.fn();
    const hook = mounted({ onChange });
    hook.value().go(0);
    hook.value().go(2);
    expect(onChange.mock.calls).toEqual([["done"]]);
    hook.update({ onChange });
    expect(hook.value().active).toBe(2);
    mounted({}).value().go(1);
  });
});
