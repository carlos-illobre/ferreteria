// CU-01: the phone's «Más» ends with the computer's code, to let one in or confirm a change on it (RF-US-02,
// RF-US-29), and «Salir»: the session ends and Ingreso opens.
import type { MenuItem } from "@modules/ui-kit/client/ui/index";
import { session } from "../session";
import { frameAlerts } from "./frameAlerts";
import { useGo } from "../useGo";

export const useMoreFoot = (): MenuItem[] => {
  const go = useGo();
  const leave = (): void => {
    session.signOut();
    go("login");
  };
  const scan = (): void => void (frameAlerts.isScanningComputer.value = true);
  return [
    { icon: "qr-code", label: "Escanear código QR", sub: "Entrar o confirmar en la compu", onClick: scan },
    { icon: "log-out", label: "Salir", sub: session.user.name, isDanger: true, onClick: leave },
  ];
};
