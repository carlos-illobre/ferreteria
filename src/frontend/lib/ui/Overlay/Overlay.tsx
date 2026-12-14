import type { JSX } from "preact";
import { useViewport } from "../useViewport/useViewport";
import { Dialog } from "./Dialog";
import type { OverlayProps } from "./overlayProps";
import { Sheet } from "./Sheet";

export type { OverlayProps };

// ADR-0009: a dialog on the desktop, a bottom sheet on the phone.
export const Overlay = (props: OverlayProps): JSX.Element =>
  useViewport().isPhone.value ? <Sheet {...props} /> : <Dialog {...props} />;
