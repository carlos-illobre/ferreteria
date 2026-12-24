// CU-22 RF-PN-02 RF-PN-05 RF-PN-16 RF-PN-17 RF-PN-21: the BPMN module's canvas with Ferrebress's words, limits and motion
// setting. It is the only piece that imports the editor, and it loads apart (LazyCanvas), when a diagram opens. In
// view mode the drawing follows the saved one; the editor keeps the one it opened with, and its changes go up.
import type { JSX, RefObject } from "preact";
import { useMemo, useRef } from "preact/hooks";
import { BpmnCanvas } from "@modules/bpmn/client/BpmnCanvas";
import type { BpmnCanvasApi } from "@modules/bpmn/client/useCanvasApi";
import { readBpmn } from "@modules/bpmn/shared/readBpmn";
import { emptyModel } from "@modules/bpmn/shared/emptyModel";
import type { BpmnModel, BpmnRefusal } from "@modules/bpmn/shared/types";
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { processLimits } from "@shared/processes/processLimits";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { canvasWords } from "../canvasWords";
import styles from "./DiagramCanvas.module.css";

export interface DiagramCanvasProps {
  xml: string;
  mode: "view" | "edit";
  canvasRef?: RefObject<BpmnCanvasApi | null> | undefined;
  onChange?: ((model: BpmnModel) => void) | undefined;
  onRefusal?: ((refusal: BpmnRefusal) => void) | undefined;
}

const limits = processLimits(paramCatalog.diagramVersions.initial);

// What the server stored is always drawable; anything else draws an empty diagram rather than breaking the screen.
const modelOf = (xml: string): BpmnModel => {
  const read = readBpmn(xml, limits);
  return "model" in read ? read.model : emptyModel();
};

// RF-PN-16: on the phone a wide drawing opens no smaller than this, its names readable at 390 px; «Ver todo» fits it.
const readableOn = (isPhone: boolean): { readableScale?: number } => (isPhone ? { readableScale: 0.8 } : {});

export const DiagramCanvas = ({
  xml,
  mode,
  canvasRef,
  onChange,
  onRefusal,
}: DiagramCanvasProps): JSX.Element => {
  const listeners = {
    ...readableOn(useViewport().isPhone.value),
    ...(onChange && { onChange }),
    ...(onRefusal && { onRefusal }),
    ...(canvasRef && { ref: canvasRef }),
  };
  const opening = useRef(xml).current;
  const source = mode === "edit" ? opening : xml;
  const model = useMemo(() => modelOf(source), [source]);
  return (
    <div key={source} class={styles.drawing}>
      <BpmnCanvas
        model={model}
        mode={mode}
        texts={canvasWords}
        limits={limits}
        motion={!isMotionReduced()}
        {...listeners}
      />
    </div>
  );
};
