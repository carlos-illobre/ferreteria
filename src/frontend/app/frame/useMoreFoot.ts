// CU-01: the phone's «Más» ends with «Salir»: the session ends and Ingreso opens.
import type { MenuItem } from "@modules/ui-kit/client/ui/index";
import { session } from "../session";
import { useGo } from "../useGo";

export const useMoreFoot = (): MenuItem[] => {
  const go = useGo();
  const leave = (): void => {
    session.signOut();
    go("login");
  };
  return [{ icon: "log-out", label: "Salir", sub: session.user.name, isDanger: true, onClick: leave }];
};
