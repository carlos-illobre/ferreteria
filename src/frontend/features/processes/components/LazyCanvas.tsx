// CU-22 RF-PN-21: the canvas loads apart, with import(), the first time a diagram opens: neither the first load nor
// the list carry the editor. Meanwhile the sheet breathes; then the canvas fills it, with its buttons on top.
import type { ComponentChildren, ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Icon } from "@modules/ui-kit/client/ui/index";
import type { DiagramCanvasProps } from "./DiagramCanvas";
import styles from "./DiagramCanvas.module.css";

type Canvas = ComponentType<DiagramCanvasProps>;

const useCanvas = (): Canvas | null => {
  const [Canvas, setCanvas] = useState<Canvas | null>(null);
  useEffect(() => {
    void import("./DiagramCanvas").then((m) => setCanvas(() => m.DiagramCanvas));
  }, []);
  return Canvas;
};

export interface LazyCanvasProps extends DiagramCanvasProps {
  class?: string | undefined;
  // What goes over the drawing: the zoom buttons, a notice.
  children?: ComponentChildren;
}

export const LazyCanvas = ({ class: className = "", children, ...canvas }: LazyCanvasProps): JSX.Element => {
  const Canvas = useCanvas();
  return (
    <div class={`${styles.frame} ${className}`}>
      {Canvas ? (
        <Canvas {...canvas} />
      ) : (
        <div class={styles.loading} aria-hidden="true">
          <Icon name="workflow" size="xl" />
        </div>
      )}
      {children}
    </div>
  );
};
