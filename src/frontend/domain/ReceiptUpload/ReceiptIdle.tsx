// CU-18 RF-GE-08 RF-GE-10: the receipt's box before a photo: what it is for, the 80 % of the month's AI cap and the
// two ways in (the phone, only its camera). With no AI chosen it does not promise a reading.
import type { JSX } from "preact";
import { Icon, Tile, useViewport } from "@modules/ui-kit/client/ui/index";
import type { AiSpend } from "./aiSpend";
import { PickFile } from "./PickFile";
import { ReceiptText } from "./ReceiptText";
import { SpendNear } from "./SpendNear";
import styles from "./ReceiptUpload.module.css";

export interface ReceiptIdleProps {
  title: string;
  hint: string;
  spend: AiSpend;
  fileShortcut?: string | undefined;
  onFile: (file: File) => void;
}

const UNREAD_HINT = "La foto queda a la vista para cargar los datos";

export const ReceiptIdle = ({ title, hint, spend, fileShortcut, onFile }: ReceiptIdleProps): JSX.Element => (
  <>
    <Tile icon="receipt-text" tone="muted" />
    <span class={styles.grow}>
      <ReceiptText title={title} note={spend === "notChosen" ? UNREAD_HINT : hint} />
      <SpendNear spend={spend} class={styles.near} />
    </span>
    <PickFile accept="image/*" isCamera variant="soft" onFile={onFile}>
      <Icon name="camera" size="s" />
      Sacarle una foto
    </PickFile>
    {!useViewport().isPhone.value && (
      <PickFile accept="image/*" variant="plain" shortcut={fileShortcut} onFile={onFile}>
        <Icon name="upload" size="s" />
        Subir un archivo
      </PickFile>
    )}
  </>
);
