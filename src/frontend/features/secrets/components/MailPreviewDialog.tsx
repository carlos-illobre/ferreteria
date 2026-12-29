// CU-28 RF-CR-12: where no mail goes out, how this one would have: to whom, its subject and its text.
import type { JSX } from "preact";
import { Notice, Overlay } from "@modules/ui-kit/client/ui/index";
import { useGmail } from "../useGmail";
import styles from "./MailPreviewDialog.module.css";

export const MailPreviewDialog = (): JSX.Element | null => {
  const store = useGmail();
  const preview = store.data.value.lastTest?.preview;
  if (!preview) return null;
  return (
    <Overlay title="Cómo salía" icon="mail" isIconDesktopOnly width={440} onClose={store.close}>
      <div class={styles.body}>
        <Notice tone="info" icon="info" isInline>
          Es una instalación de prueba: no se mandó nada.
        </Notice>
        <dl class={styles.head}>
          <dt>Para</dt>
          <dd>{preview.to}</dd>
          <dt>Asunto</dt>
          <dd>{preview.subject}</dd>
        </dl>
        <p class={styles.text}>{preview.text}</p>
      </div>
    </Overlay>
  );
};
