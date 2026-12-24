// Navigates to a screen by id.
import { useNavigate } from "@lib/router/useNavigate";
import { goToScreen } from "@modules/ui-kit/client/frame/goToScreen";
import { screens } from "./screens";

export const useGo = (): ((screenId: string) => void) => goToScreen(screens, useNavigate());
