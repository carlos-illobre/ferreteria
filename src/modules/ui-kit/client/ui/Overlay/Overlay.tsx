// ADR-0009: a dialog on the desktop, a bottom sheet on the phone.
import type { ComponentChildren, JSX } from "preact";
import { useViewport } from "../useViewport/useViewport";
import { Dialog } from "./Dialog";
import { FootStack } from "./FootStack";
import type { OverlayProps } from "./overlayProps";
import { Sheet } from "./Sheet";

export type { OverlayProps };

const footOf = ({ foot, isFootStacked }: OverlayProps): ComponentChildren =>
  isFootStacked && foot ? <FootStack>{foot}</FootStack> : foot;

export const Overlay = (props: OverlayProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const icon = isPhone && props.isIconDesktopOnly ? undefined : props.icon;
  const Form = isPhone ? Sheet : Dialog;
  return <Form {...props} icon={icon} foot={footOf(props)} onOutside={props.onOutside ?? props.onClose} />;
};
