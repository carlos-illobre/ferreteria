// RF-PN-05, RF-PN-16, CU-22 steps 3 and 4: the buttons beside the chosen element (padActions), at screen size over
// the drawing, coming in one after the other. Connecting starts on press, so the line follows the pointer; the rest
// act on click. A chosen lane also gets a handle on its bottom edge to make it taller or shorter.
import type { JSX } from "preact";
import type { Bounds } from "../shared/types";
import type { BpmnCanvasTexts } from "./canvasTexts";
import type { PadAction } from "./padActions";
import { padLayout } from "./padLayout";
import type { ScreenSize } from "./viewport";

const size = 28;

// Each icon in a 20 × 20 box.
const icons: Record<PadAction, JSX.Element> = {
  task: <rect class="bpmnPadIconLine" x="3" y="5" width="14" height="10" rx="3" />,
  exclusive: (
    <path class="bpmnPadIconLine" d="M10,2 L18,10 L10,18 L2,10 Z M7.5,7.5 L12.5,12.5 M12.5,7.5 L7.5,12.5" />
  ),
  end: <circle class="bpmnPadIconThick" cx="10" cy="10" r="6" />,
  connect: <path class="bpmnPadIconLine" d="M3,17 L16,4 M10,4 L16,4 L16,10" />,
  changeKind: <path class="bpmnPadIconLine" d="M4,7 L16,7 L13,4 M16,13 L4,13 L7,16" />,
  rename: <path class="bpmnPadIconLine" d="M4,16 L5,12 L13,4 L16,7 L8,15 Z M11,6 L14,9" />,
  remove: <path class="bpmnPadIconLine" d="M4,6 L16,6 M8,6 L8,4 L12,4 L12,6 M6,6 L7,17 L13,17 L14,6" />,
};

const labels: Record<PadAction, keyof BpmnCanvasTexts> = {
  task: "appendTask",
  exclusive: "appendExclusive",
  end: "appendEnd",
  connect: "connect",
  changeKind: "changeKind",
  rename: "rename",
  remove: "remove",
};

export interface ElementPadProps {
  actions: PadAction[];
  box: Bounds;
  screen: ScreenSize;
  texts: BpmnCanvasTexts;
  onAction: (action: PadAction, event: PointerEvent) => void;
}

export const ElementPad = ({ actions, box, screen, texts, onAction }: ElementPadProps): JSX.Element => {
  const places = padLayout(actions.length, { size, box, screen });
  return (
    <g class="bpmnPad">
      {actions.map((action, at) => (
        <g
          key={action}
          class={`bpmnPadButton bpmnPadButton-${action}`}
          role="button"
          aria-label={texts[labels[action]]}
          transform={`translate(${places[at]?.x ?? 0} ${places[at]?.y ?? 0})`}
          onPointerDown={(event) => {
            event.stopPropagation();
            onAction(action, event);
          }}
        >
          <g class="bpmnPadFace">
            <rect class="bpmnPadBack" width={size} height={size} rx="8" />
            <g transform="translate(4 4)">{icons[action]}</g>
          </g>
        </g>
      ))}
    </g>
  );
};
