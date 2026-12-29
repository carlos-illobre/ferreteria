// CU-26: a window with a form: «Cancelar» and «Guardar», which closes it and saves.
import type { ComponentChildren, JSX } from "preact";
import type { ButtonProps } from "@modules/ui-kit/client/ui/Button/Button";
import { Button, type IconName, Overlay, OverlayFoot, Stack } from "@modules/ui-kit/client/ui/index";

export interface SaveDialogProps {
  title: string;
  subtitle?: string;
  icon: IconName;
  width?: number;
  saveText?: string;
  // How the button that saves looks, when it is not the usual one.
  saveLook?: Partial<Pick<ButtonProps, "variant" | "icon">>;
  // What goes after «Cancelar».
  start?: ComponentChildren;
  // Null while what is typed cannot be saved.
  onSave: (() => void) | null;
  onClose: () => void;
  children: ComponentChildren;
}

export const SaveDialog = (props: SaveDialogProps): JSX.Element => {
  const {
    title,
    subtitle,
    icon,
    width,
    saveText = "Guardar",
    saveLook,
    start,
    onSave,
    onClose,
    children,
  } = props;
  const save = (): void => {
    onClose();
    onSave?.();
  };
  return (
    <Overlay
      {...{ title, icon, onClose, ...(subtitle ? { subtitle } : {}), ...(width ? { width } : {}) }}
      foot={
        <OverlayFoot back={{ onClick: onClose }} start={start}>
          <Button
            data-shortcut="window.main"
            variant="soft"
            {...saveLook}
            isDisabled={!onSave}
            onClick={save}
          >
            {saveText}
          </Button>
        </OverlayFoot>
      }
    >
      <Stack isOneColumn>{children}</Stack>
    </Overlay>
  );
};
