// RF-PN-05, RF-PN-16: what the editor draws at screen size over the chosen element (chosenTools): its buttons and the
// handle of a chosen lane or, while a name is written, its text box.
import type { JSX } from "preact";
import type { BpmnModel } from "../shared/types";
import { canvasCommands } from "./canvasCommands";
import type { BpmnCanvasTexts } from "./canvasTexts";
import { chosenTools } from "./chosenTools";
import { ElementPad } from "./ElementPad";
import { LabelEditor } from "./LabelEditor";
import { LaneHandle } from "./LaneHandle";
import { screenBox } from "./screenBox";
import type { CanvasPointer } from "./useCanvasPointer";
import type { CanvasStore } from "./useCanvasStore";

interface ToolsProps {
  model: BpmnModel;
  store: CanvasStore;
  pointer: CanvasPointer;
  texts: BpmnCanvasTexts;
}

export const CanvasTools = ({ model, store, pointer, texts }: ToolsProps): JSX.Element | null => {
  const { state, get, set, size } = store;
  const tools = chosenTools(model, state);
  if (!tools) return null;
  const box = screenBox(tools.box, state.view);
  if (tools.kind === "name") {
    const done = (value: string | null): void =>
      set(value === null ? { ...get(), naming: null } : canvasCommands.commitName(get(), tools.id, value));
    return <LabelEditor key={tools.id} box={box} text={tools.text} label={texts.nameBox} onDone={done} />;
  }
  const lane = tools.lane && (
    <LaneHandle
      box={screenBox(tools.lane, state.view)}
      label={texts.resizeLane}
      isTouch={pointer.isTouch}
      onPress={(event) => pointer.onLaneHandle(tools.id, event)}
    />
  );
  return (
    <g class="bpmnTools" key={state.selected.join(" ")}>
      {lane}
      <ElementPad
        actions={tools.actions}
        box={box}
        screen={size}
        texts={texts}
        isTouch={pointer.isTouch}
        onAction={pointer.onPad}
      />
    </g>
  );
};
