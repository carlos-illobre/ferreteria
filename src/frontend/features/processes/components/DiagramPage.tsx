// CU-22 RF-PN-01 RF-PN-16: the open diagram on the phone, in its page: the whole drawing to move and zoom with the
// fingers, what can be done with it in a row, and «Editar» at hand.
import type { JSX } from "preact";
import { Page } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { changedText } from "../changedText";
import { useProcesses } from "../useProcesses";
import { DiagramButtons, EditButton, useStillOpen } from "./DiagramButtons";
import { HeardNotice } from "./HeardNotice";
import { LazyCanvas } from "./LazyCanvas";
import { ZoomButtons } from "./ZoomButtons";
import styles from "./Phone.module.css";

const Body = (): JSX.Element | null => {
  const store = useProcesses();
  const opened = store.opened.value;
  if (!opened) return null;
  return (
    <div class={styles.page}>
      <div class={styles.about}>
        {opened.description && <p class={styles.description}>{opened.description}</p>}
        <span class={styles.changed}>{changedText(opened)}</span>
      </div>
      <div class={styles.buttons}>
        <DiagramButtons variant="soft" />
      </div>
      <LazyCanvas
        key={opened.id}
        xml={opened.xml}
        mode="view"
        canvasRef={store.canvas}
        class={`${styles.canvas} ${store.heard.value?.kind === "deleted" ? styles.gone : ""}`}
      >
        <HeardNotice />
        <ZoomButtons />
      </LazyCanvas>
    </div>
  );
};

// While it loads the title is the list's name; once open, the diagram's own.
const usePageTitle = (): string => {
  const store = useProcesses();
  const row = store.diagrams.value.find(({ id }) => id === store.openId.value);
  return store.opened.value?.name ?? row?.name ?? "";
};

export const DiagramPage = (): JSX.Element | null => {
  const store = useProcesses();
  const opened = useStillOpen();
  const canEdit = canDo("processes.edit") && opened !== null;
  return (
    <Page
      title={usePageTitle()}
      back="Procesos"
      foot={canEdit ? <EditButton isBlock /> : undefined}
      onClose={store.closePage}
    >
      <Body />
    </Page>
  );
};
