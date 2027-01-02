// RF-VE-19 RF-GE-06: the window that says why the microphone cannot be used, as the camera's does.
import type { JSX } from "preact";
import { Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "../CameraBlocked/CameraBlocked";

export interface VoiceBarredProps {
  why: "blocked" | "missing";
  onRetry: () => void;
  onClose: () => void;
}

export const VoiceBarred = ({ why, onRetry, onClose }: VoiceBarredProps): JSX.Element => (
  <Overlay
    title="Buscar por voz"
    icon="mic"
    isIconDesktopOnly
    foot={<OverlayFoot back={{ label: "Cerrar", onClick: onClose }} />}
    onClose={onClose}
  >
    <CameraBlocked device="mic" problem={why} onRetry={onRetry} />
  </Overlay>
);
