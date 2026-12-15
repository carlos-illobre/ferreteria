import type { JSX } from "preact";
import { FilePick } from "../FilePick/FilePick";
import { Icon } from "../Icon/Icon";
import { useViewport } from "../useViewport/useViewport";
import styles from "./ShutterRow.module.css";

export interface ShutterRowProps {
  // What is being photographed, small on the left.
  name: string;
  shutterLabel?: string;
  // Taken and can shoot again: the ring turns grey.
  isAgain?: boolean;
  // Taken and cannot shoot again (it is being read).
  isDisabled?: boolean;
  onShoot: () => void;
  // On the computer a saved image also works: «Elegir un archivo» on the right.
  onFile?: (file: File) => void;
  fileLabel?: string;
  accept?: string;
}

// «Elegir un archivo», only on the computer and only when a file is taken.
const FileSide = ({
  onFile,
  fileLabel = "Elegir un archivo",
  accept = "image/*",
}: ShutterRowProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  if (isPhone || !onFile) return <span />;
  return (
    <FilePick accept={accept} variant="plain" onFile={onFile}>
      <Icon name="upload" size="s" />
      {fileLabel}
    </FilePick>
  );
};

// Under the viewfinder: the name, the shutter in the middle and, on the computer, a saved file. Replaces
// domain ProductPhoto PhotoCamera ShotRow and invoices InvoiceCamera's row.
export const ShutterRow = (props: ShutterRowProps): JSX.Element => (
  <div class={styles.row}>
    <span class={styles.name}>{props.name}</span>
    <button
      type="button"
      class={`${styles.shutter} ${props.isAgain ? styles.isAgain : ""}`}
      aria-label={props.shutterLabel ?? "Sacar la foto"}
      disabled={props.isDisabled}
      onClick={props.onShoot}
    />
    <FileSide {...props} />
  </div>
);
