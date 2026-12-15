import type { ComponentChildren, JSX } from "preact";
import { useRef } from "preact/hooks";
import { Button } from "@lib/ui/index";
import styles from "./ReceiptUpload.module.css";

export interface PickFileProps {
  accept: string;
  // The phone opens its camera straight away.
  isCamera?: boolean;
  variant: "soft" | "plain";
  children: ComponentChildren;
  onFile: (file: File) => void;
}

// A button that opens the camera or the file chooser (a hidden file field it clicks).
export const PickFile = ({ accept, isCamera, variant, children, onFile }: PickFileProps): JSX.Element => {
  const input = useRef<HTMLInputElement>(null);
  const picked = (event: Event): void => {
    const field = event.currentTarget as HTMLInputElement;
    const file = field.files?.[0];
    field.value = "";
    if (file) onFile(file);
  };
  return (
    <>
      <Button variant={variant} size="sm" class={styles.pick} onClick={() => input.current?.click()}>
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        capture={isCamera ? "environment" : undefined}
        hidden
        data-receipt-file
        onChange={picked}
      />
    </>
  );
};
