// RF-PN-18: each key gives its command; while a name is written the letters write; the viewer only walks.
import { describe, expect, it } from "vitest";
import { type KeyPress, keyboardMap } from "./keyboardMap";

const press = (key: string, patch: Partial<KeyPress> = {}): KeyPress => ({
  key,
  isCtrl: false,
  isShift: false,
  isAlt: false,
  ...patch,
});
const editing = { isEdit: true, isNaming: false };

describe("keyboardMap (RF-PN-18)", () => {
  it.each([
    ["Tab", {}, { kind: "tab", isBack: false }],
    ["Tab", { isShift: true }, { kind: "tab", isBack: true }],
    ["ArrowLeft", {}, { kind: "move", by: { x: -10, y: 0 } }],
    ["ArrowRight", {}, { kind: "move", by: { x: 10, y: 0 } }],
    ["ArrowUp", {}, { kind: "move", by: { x: 0, y: -10 } }],
    ["ArrowDown", {}, { kind: "move", by: { x: 0, y: 10 } }],
    ["Enter", {}, { kind: "rename" }],
    ["Delete", {}, { kind: "remove" }],
    ["Backspace", {}, { kind: "remove" }],
    ["z", { isCtrl: true }, { kind: "undo" }],
    ["y", { isCtrl: true }, { kind: "redo" }],
    ["Z", { isCtrl: true, isShift: true }, { kind: "redo" }],
    ["c", { isCtrl: true }, { kind: "copy" }],
    ["v", { isCtrl: true }, { kind: "paste" }],
    ["t", {}, { kind: "append", node: "task" }],
    ["X", { isShift: true }, { kind: "append", node: "exclusive" }],
    ["p", {}, { kind: "append", node: "parallel" }],
    ["f", {}, { kind: "append", node: "end" }],
  ])("%s %o gives its command in the editor", (key, patch, command) => {
    expect(keyboardMap(press(key, patch), editing)).toEqual(command);
  });

  it.each([
    ["a", {}],
    ["t", { isCtrl: true }],
    ["c", { isCtrl: true, isShift: true }],
    ["Tab", { isCtrl: true }],
    ["z", { isCtrl: true, isAlt: true }],
    ["Escape", {}],
  ])("leaves %s %o to the browser", (key, patch) => {
    expect(keyboardMap(press(key, patch), editing)).toBeNull();
  });

  it.each(["t", "Delete", "Enter", "Tab", "ArrowLeft"])("lets %s write while a name is written", (key) => {
    expect(keyboardMap(press(key), { isEdit: true, isNaming: true })).toBeNull();
  });

  it("in the viewer, only walks the elements", () => {
    const viewing = { isEdit: false, isNaming: false };
    expect(keyboardMap(press("Tab"), viewing)).toEqual({ kind: "tab", isBack: false });
    expect(keyboardMap(press("Delete"), viewing)).toBeNull();
    expect(keyboardMap(press("z", { isCtrl: true }), viewing)).toBeNull();
  });
});
