// ui-kit/client/ui FilePick, full width on the phone (the receipt's two ways in).
import type { ComponentChildren, JSX } from "preact";
import { FilePick } from "@modules/ui-kit/client/ui/index";
import styles from "./ReceiptUpload.module.css";

export interface PickFileProps {
  accept: string;
  // The phone opens its camera straight away.
  isCamera?: boolean;
  variant: "soft" | "plain";
  // Its data-shortcut.
  shortcut?: string | undefined;
  children: ComponentChildren;
  onFile: (file: File) => void;
}

export const PickFile = (props: PickFileProps): JSX.Element => <FilePick {...props} class={styles.pick} />;
