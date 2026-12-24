// CU-01 RF-US-01 RF-US-02 RF-US-03 RF-US-05 RF-US-07 RF-US-08
import type { JSX } from "preact";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { LoginDesktop } from "./components/LoginDesktop";
import { LoginPhone } from "./components/LoginPhone";

// Ingreso: sign in, and, for whoever does not know Ferrebress, see at a glance what it does. No frame:
// nobody is in yet.
export const LoginScreen = (): JSX.Element =>
  useViewport().isPhone.value ? <LoginPhone /> : <LoginDesktop />;
