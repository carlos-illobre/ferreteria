// RF-GE-14: a window with a form: «Cancelar» and its main button, which says what is missing instead of being off.
import type { ComponentChildren, JSX } from "preact";
import type { ButtonProps } from "../Button/Button";
import { Overlay } from "../Overlay/Overlay";
import { OverlayFoot, type OverlayFootProps } from "../Overlay/OverlayFoot";
import type { OverlayProps } from "../Overlay/overlayProps";
import { FormBody } from "./FormBody";
import { FormButton } from "./FormButton";
import { FormCheck } from "./FormCheck";
import type { FormProblem } from "./formProblems";

export interface FormDialogProps extends Omit<OverlayProps, "foot" | "isFootStacked"> {
  saveText?: string;
  // How the button that saves looks, when it is not the usual one.
  saveLook?: Partial<Pick<ButtonProps, "variant" | "icon" | "isBusy" | "offWhy">>;
  // Instead of «Cancelar», which closes it.
  back?: OverlayFootProps["back"];
  // What goes after «Cancelar».
  start?: ComponentChildren;
  // What keeps it from being saved, in the order of the boxes.
  problems?: readonly FormProblem[];
  onSave: () => void;
}

export const FormDialog = (props: FormDialogProps): JSX.Element => {
  const { saveText = "Guardar", saveLook, problems = [], onSave, children, ...others } = props;
  const { back = { onClick: others.onClose }, start, ...window } = others;
  const foot = (
    <OverlayFoot back={back} start={start}>
      <FormButton {...saveLook} onSave={onSave}>
        {saveText}
      </FormButton>
    </OverlayFoot>
  );
  return (
    <FormCheck problems={problems}>
      <Overlay {...window} foot={foot}>
        <FormBody>{children}</FormBody>
      </Overlay>
    </FormCheck>
  );
};
