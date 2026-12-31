// CU-18 RF-GE-08 RF-GE-10: the receipt's box before a photo: what it is for, the 80 % of the month's AI cap and the
// two ways in: the camera (on the computer, the window that offers the phone's too, RF-GE-19) and a saved image. With no AI chosen it does not promise a reading.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, Tile, useViewport } from "@modules/ui-kit/client/ui/index";
import type { DocumentKind } from "@shared/reading/types";
import { LazyDocumentPhoto } from "../PhotoWindow/LazyDocumentPhoto";
import type { AiSpend } from "./aiSpend";
import { PickFile } from "./PickFile";
import { ReceiptText } from "./ReceiptText";
import { SpendNear } from "./SpendNear";
import styles from "./ReceiptUpload.module.css";

export interface ReceiptIdleProps {
  title: string;
  hint: string;
  spend: AiSpend;
  photoOf?: DocumentKind | undefined;
  fileShortcut?: string | undefined;
  onFile: (file: File) => void;
}

const UNREAD_HINT = "La foto queda a la vista para cargar los datos";

interface TakeProps extends Pick<ReceiptIdleProps, "onFile"> {
  kind: DocumentKind;
}

// The phone opens its camera straight away.
const TakeOnPhone = ({ onFile }: Pick<TakeProps, "onFile">): JSX.Element => (
  <PickFile accept="image/*" isCamera variant="soft" onFile={onFile}>
    <Icon name="camera" size="s" />
    Sacarle una foto
  </PickFile>
);

const TakeOnComputer = ({ kind, onFile }: TakeProps): JSX.Element => {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button variant="soft" size="sm" onClick={() => setOpen(true)}>
        <Icon name="camera" size="s" />
        Sacarle una foto
      </Button>
      {isOpen && <LazyDocumentPhoto kind={kind} onPhoto={onFile} onClose={() => setOpen(false)} />}
    </>
  );
};

const ComputerWays = ({
  photoOf,
  fileShortcut,
  onFile,
}: Pick<ReceiptIdleProps, "photoOf" | "fileShortcut" | "onFile">): JSX.Element => (
  <>
    {photoOf && <TakeOnComputer kind={photoOf} onFile={onFile} />}
    <PickFile accept="image/*" variant="plain" shortcut={fileShortcut} onFile={onFile}>
      <Icon name="upload" size="s" />
      Subir un archivo
    </PickFile>
  </>
);

export const ReceiptIdle = ({ title, hint, spend, ...ways }: ReceiptIdleProps): JSX.Element => (
  <>
    <Tile icon="receipt-text" tone="muted" />
    <span class={styles.grow}>
      <ReceiptText title={title} note={spend === "notChosen" ? UNREAD_HINT : hint} />
      <SpendNear spend={spend} class={styles.near} />
    </span>
    {useViewport().isPhone.value ? <TakeOnPhone onFile={ways.onFile} /> : <ComputerWays {...ways} />}
  </>
);
