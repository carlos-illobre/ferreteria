// CU-22 RF-PN-01 RF-PN-08: the open diagram's drawing in the viewer (computer) and its page (phone), to move and zoom;
// one someone else deleted stays faded under its notice. S6 UI-3 RF-PN-19: a drawing the device cannot read is said
// in its place, never shown empty, so nobody edits and saves over it; «Versiones» still offers the earlier ones.
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { useProcesses } from "../useProcesses";
import { HeardNotice } from "./HeardNotice";
import { LazyCanvas } from "./LazyCanvas";
import { ZoomButtons } from "./ZoomButtons";
import styles from "./Viewer.module.css";

export const unreadableText =
  "No se pudo abrir el dibujo de este diagrama. Podés volver a una versión anterior desde «Versiones».";

const Unreadable = ({ class: className }: { class: string }): JSX.Element => (
  <div class={`${className} ${styles.unreadable}`}>
    <Notice tone="error" icon="circle-alert">
      {unreadableText}
    </Notice>
  </div>
);

export const DiagramDrawing = ({ class: className }: { class: string }): JSX.Element | null => {
  const store = useProcesses();
  const opened = store.opened.value;
  if (!opened) return null;
  if (opened.isUnreadable) return <Unreadable class={className} />;
  const isGone = store.heard.value?.kind === "deleted";
  return (
    <LazyCanvas
      key={`canvas-${opened.id}`}
      xml={opened.xml}
      mode="view"
      canvasRef={store.canvas}
      class={`${className} ${isGone ? styles.gone : ""}`}
    >
      <HeardNotice />
      <ZoomButtons />
    </LazyCanvas>
  );
};
