// A button that opens the camera or the file chooser; its hidden field goes right after it.
import type { ComponentChildren, JSX } from "preact";
import { Button, type ButtonProps } from "../Button/Button";
import { useFilePick, type UseFilePick } from "./useFilePick";

export interface FilePickProps extends UseFilePick {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  class?: string | undefined;
  // The data-shortcut of its button.
  shortcut?: string | undefined;
  children: ComponentChildren;
}

export const FilePick = ({
  variant = "default",
  size = "sm",
  shortcut,
  children,
  ...pick
}: FilePickProps): JSX.Element => {
  const { open, input } = useFilePick(pick);
  return (
    <>
      <Button variant={variant} size={size} class={pick.class} data-shortcut={shortcut} onClick={open}>
        {children}
      </Button>
      {input}
    </>
  );
};
