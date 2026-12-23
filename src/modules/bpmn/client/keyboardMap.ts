// RF-PN-18 (ADR-0051 §3): which key does what on the canvas. Tab and Shift+Tab walk the elements (the viewer too);
// in the editor the arrows move the chosen ones 10 px, Enter opens the name and Delete (or Backspace) deletes;
// Ctrl+Z undoes, Ctrl+Y and Ctrl+Shift+Z redo, Ctrl+C copies and Ctrl+V pastes (⌘ on a Mac); T, X, P and F add the
// next task, exclusive gateway, parallel gateway or end event. While a name is written, every key writes. null: the
// key is not the canvas's, and the browser keeps it.
import type { NodeKind, Point } from "../shared/types";

export type KeyCommand =
  | { kind: "tab"; isBack: boolean }
  | { kind: "move"; by: Point }
  | { kind: "append"; node: NodeKind }
  | { kind: "rename" }
  | { kind: "remove" }
  | { kind: "undo" }
  | { kind: "redo" }
  | { kind: "copy" }
  | { kind: "paste" };

export interface KeyPress {
  key: string;
  isCtrl: boolean;
  isShift: boolean;
  isAlt: boolean;
}

const step = 10;

const plain = new Map<string, KeyCommand>(
  Object.entries({
    arrowleft: { kind: "move", by: { x: -step, y: 0 } },
    arrowright: { kind: "move", by: { x: step, y: 0 } },
    arrowup: { kind: "move", by: { x: 0, y: -step } },
    arrowdown: { kind: "move", by: { x: 0, y: step } },
    enter: { kind: "rename" },
    delete: { kind: "remove" },
    backspace: { kind: "remove" },
    t: { kind: "append", node: "task" },
    x: { kind: "append", node: "exclusive" },
    p: { kind: "append", node: "parallel" },
    f: { kind: "append", node: "end" },
  } satisfies Record<string, KeyCommand>),
);

const withCtrl = new Map<string, KeyCommand>(
  Object.entries({
    z: { kind: "undo" },
    "shift+z": { kind: "redo" },
    y: { kind: "redo" },
    c: { kind: "copy" },
    v: { kind: "paste" },
  } satisfies Record<string, KeyCommand>),
);

const edited = ({ key, isCtrl, isShift }: KeyPress): KeyCommand | null =>
  isCtrl ? (withCtrl.get(isShift ? `shift+${key}` : key) ?? null) : (plain.get(key) ?? null);

const tabOf = ({ isCtrl, isShift }: KeyPress): KeyCommand | null =>
  isCtrl ? null : { kind: "tab", isBack: isShift };

export const keyboardMap = (
  press: KeyPress,
  now: { isEdit: boolean; isNaming: boolean },
): KeyCommand | null => {
  if (now.isNaming || press.isAlt) return null;
  const key = press.key.toLowerCase();
  if (key === "tab") return tabOf(press);
  return now.isEdit ? edited({ ...press, key }) : null;
};
