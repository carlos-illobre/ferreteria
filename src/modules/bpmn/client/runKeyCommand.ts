// RF-PN-18, RF-PN-05: what each key of keyboardMap does on the canvas, with the same rules as the mouse: the next
// element is added already connected and chosen; moving, deleting and pasting are one step each to undo; what adds
// something is checked against the limits (acceptChange), and a refusal leaves everything as it was. Each change is
// said and says where the focus goes (keyDone). null: the key does nothing here, and the browser keeps it.
import type { NodeKind, Point } from "../shared/types";
import { appendNext } from "./appendNext";
import { canvasCommands } from "./canvasCommands";
import type { CanvasState } from "./canvasState";
import { clipboard } from "./clipboard";
import { type KeyContext, type KeyDone, keyDone } from "./keyDone";
import type { KeyCommand } from "./keyboardMap";
import { keyFocus } from "./keyFocus";
import { moveElements } from "./moveElements";
import { nameText } from "./nameText";
import { removeElements } from "./removeElements";

type Run<C extends KeyCommand = KeyCommand> = (
  state: CanvasState,
  command: C,
  context: KeyContext,
) => KeyDone | null;

const { done, changed } = keyDone;

const tab: Run<{ kind: "tab"; isBack: boolean }> = (state, { isBack }, context) => {
  const id = keyFocus.tabFrom(state.steps.present, context.focused, isBack);
  if (id === null) return null;
  return done(keyFocus.on({ ...state, selected: [] }, id, context), context, { focus: id });
};

const move: Run<{ kind: "move"; by: Point }> = (state, { by }, context) => {
  const model = state.steps.present;
  const movable = new Set([...model.nodes, ...model.annotations, ...model.participants].map(({ id }) => id));
  const [focus] = state.selected.filter((id) => movable.has(id));
  if (focus === undefined) return null;
  const next = moveElements(model, state.selected, by);
  const said = { change: "moved" as const, model: next, id: focus };
  return changed(state, { model: next, selected: state.selected, adds: false }, { context, said, focus });
};

const append: Run<{ kind: "append"; node: NodeKind }> = (state, { node }, context) => {
  const [from] = state.selected;
  const added = state.selected.length === 1 && appendNext(state.steps.present, from as string, node);
  if (!added) return null;
  const said = { change: "added" as const, model: added.model, id: added.id };
  return changed(
    state,
    { model: added.model, selected: [added.id], adds: true },
    { context, said, focus: added.id },
  );
};

const remove: Run = (state, _command, context) => {
  const model = state.steps.present;
  const [first] = state.selected;
  if (first === undefined) return null;
  const next = removeElements(model, state.selected);
  const focus = keyFocus.afterRemove(model, next, first);
  const said = { change: "removed" as const, model, id: first };
  return changed(state, { model: next, selected: [], adds: false }, { context, said, focus });
};

const rename: Run = (state, _command, context) => {
  const [id] = state.selected;
  const isOne = state.selected.length === 1 && nameText(state.steps.present, id as string) !== null;
  return isOne ? done({ ...state, naming: id as string }, context) : null;
};

// Undo and redo keep the focus on the element it was on, if it is still there; else on the canvas.
const walk =
  (way: "undo" | "redo"): Run =>
  (state, _command, context) => {
    const next = canvasCommands[way](state);
    if (next.steps === state.steps) return done(state, context);
    const model = next.steps.present;
    const focus = keyFocus.kept(model, context.focused);
    const said = { change: way === "undo" ? ("undone" as const) : ("redone" as const), model, id: null };
    return done(focus ? keyFocus.on(next, focus, context) : next, context, { said, focus });
  };

const copy: Run = (state, _command, context) => {
  const model = state.steps.present;
  const clip = clipboard.copy(model, state.selected);
  if (!clip.nodes.length && !clip.annotations.length) return null;
  return done(state, context, { clip, said: { change: "copied", model, id: null } });
};

const paste: Run = (state, _command, context) => {
  if (!context.clip) return null;
  const pasted = clipboard.paste(state.steps.present, context.clip);
  const [focus = null] = pasted.ids;
  const said = { change: "pasted" as const, model: pasted.model, id: focus };
  const result = changed(
    state,
    { model: pasted.model, selected: pasted.ids, adds: true },
    { context, said, focus },
  );
  return result.refusal ? result : { ...result, clip: pasted.clip };
};

const runs: { [K in KeyCommand["kind"]]: Run<Extract<KeyCommand, { kind: K }>> } = {
  tab,
  move,
  append,
  rename,
  remove,
  undo: walk("undo"),
  redo: walk("redo"),
  copy,
  paste,
};

export const runKeyCommand = (state: CanvasState, command: KeyCommand, context: KeyContext): KeyDone | null =>
  (runs[command.kind] as Run)(state, command, context);
