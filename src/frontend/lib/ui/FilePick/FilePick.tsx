import type { ComponentChildren, JSX } from "preact";
import { Button, type ButtonProps } from "../Button/Button";
import { useFilePick, type UseFilePick } from "./useFilePick";

export interface FilePickProps extends UseFilePick {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  class?: string | undefined;
  children: ComponentChildren;
}

// A button that opens the camera or the file chooser; its hidden field goes right after it. Replaces
// domain ReceiptUpload PickFile (kept as a re-export) and PhotoCamera FileButton.
export const FilePick = ({
  variant = "default",
  size = "sm",
  children,
  ...pick
}: FilePickProps): JSX.Element => {
  const { open, input } = useFilePick(pick);
  return (
    <>
      <Button variant={variant} size={size} class={pick.class} onClick={open}>
        {children}
      </Button>
      {input}
    </>
  );
};
