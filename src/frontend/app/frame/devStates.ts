// RF-GE-01 RF-GE-02 RF-GE-03 RF-GE-04 RF-GE-05 RF-US-10
import { showFailure } from "@modules/ui-kit/client/ui/index";
import { mockDelay } from "@lib/dev/mockDelay";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import { myPermissions } from "@domain/Access/myPermissions";
import { mockPermissionsOf, mockUserRoles } from "@domain/mocks/roles";
import { askToLeave, leaving, type UnsavedItem } from "../leaving";
import { frameAlerts } from "./frameAlerts";

// Development only (AppFrame imports it under import.meta.env.DEV): the mocks never fail, so
// ?estado=<name>[,<name>] shows each common state on any screen, e.g. /sell?estado=sin-conexion.

// A retry that fails the first time and works the second: both answers can be seen.
const flaky = (): (() => Promise<boolean>) => {
  let tries = 0;
  return async () => {
    await mockDelay(900);
    tries += 1;
    return tries % 2 === 0;
  };
};

const people = ["Ana Pérez", "Juan Gómez"];

// RF-US-22 RF-US-23 RF-US-28 RF-US-29 (CU-19): the notices without permission, with invented names (the sample user
// may do everything, so its menu stays whole), the confirmation of a change of power, and the sample user with only
// the SuperAdministrador (its menu, Administración and Roles as that role sees them).
const roleStates: Record<string, () => void> = {
  "sin-permiso": () => {
    frameAlerts.lacking.value = { kind: "screen", roles: ["Encargado"], people };
  },
  "sin-permiso-varios": () => {
    frameAlerts.lacking.value = { kind: "screen", roles: ["Encargado", "Gerencia"], people: ["Ana Pérez"] };
  },
  "sin-roles": () => {
    frameAlerts.lacking.value = { kind: "noRoles", people };
  },
  confirmar: () => (frameAlerts.isConfirmAsked.value = true),
  "solo-superadmin": () => {
    mockUserRoles["usuario1@ejemplo.com"] = ["superAdmin"];
    myPermissions.value = new Set(mockPermissionsOf("usuario1@ejemplo.com"));
  },
};

// S11 NEW-7: «Salir» with something not saved, in its three cases; sent again, it still fails; none: it never answers.
const unsavedSale: UnsavedItem = {
  ...{ id: "1", tab: "", text: "No se pudo guardar el cobro de $ 12.500" },
  ...{ kind: "sale", state: "failed" },
};
const severalUnsaved: UnsavedItem[] = [
  { ...unsavedSale, state: "unsure" },
  {
    id: "2",
    tab: "",
    text: "No se pudo guardar el conteo de Cemento de contacto Fixnova 250 cc",
    state: "failed",
  },
  { id: "3", tab: "", text: "No se pudo guardar la baja", state: "waiting" },
];
const askLeaving = (items: UnsavedItem[]): void => {
  let left = items;
  void askToLeave(async (act) => {
    if (items.length === 0) return new Promise(() => undefined);
    await mockDelay(leaving.value ? 1500 : 0);
    if (act && !act.isRetry) left = left.filter(({ id }) => id !== act.id);
    return left;
  });
};

const states: Record<string, () => void> = {
  ...roleStates,
  "sin-conexion": () => (frameAlerts.isOffline.value = true),
  "volvio-la-conexion": () => {
    frameAlerts.isOffline.value = true;
    setTimeout(() => (frameAlerts.isOffline.value = false), 1500);
  },
  "version-nueva": () => (frameAlerts.hasNewVersion.value = true),
  "no-cargo": () => (loadFailure.value = { error: null, retry: flaky() }),
  "no-guardo": () =>
    showFailure({
      text: "No se pudo guardar el cliente",
      retriedText: "Se guardó el cliente",
      isClosable: true,
      onRetry: flaky(),
    }),
  "deshacer-fallo": () =>
    showFailure({
      text: "No se pudo guardar el cobro de $ 95.000",
      retriedText: "Se guardó el cobro de $ 95.000",
      onRetry: flaky(),
    }),
  "salir-guardando": () => askLeaving([]),
  "salir-sin-guardar": () => askLeaving([unsavedSale]),
  "salir-sin-guardar-varios": () => askLeaving(severalUnsaved),
  "sesion-vencida": () => (frameAlerts.isSessionExpired.value = true),
};

export const applyDevStates = (): void => {
  const url = new URL(location.href);
  const names = url.searchParams.get("estado")?.split(",") ?? [];
  names.forEach((name) => states[name]?.());
  // Out of the address: «Actualizar» reloads without the state.
  url.searchParams.delete("estado");
  if (names.length) history.replaceState(history.state, "", url);
};
