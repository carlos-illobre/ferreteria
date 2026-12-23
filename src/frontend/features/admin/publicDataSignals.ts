// RF-CF-16 ADR-0049 §4: «Datos públicos» in Administración's store: the values in use and as typed; a valid change
// waits for «Guardar cambios» with the parameters.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { is } from "valibot";
import { publicSettings, type PublicSettingId } from "@shared/admin/publicSettings";
import type { PublicData } from "@shared/admin/types";

export interface PublicDataSignals {
  // ADR-0047 §3: sent with the parameters, only to whoever may change them.
  hasPublic: boolean;
  savedPublic: Signal<PublicData>;
  typedPublic: Signal<PublicData>;
  // Typed, valid and different from the value in use; and those that break their rule.
  changedPublic: ReadonlySignal<PublicSettingId[]>;
  invalidPublic: ReadonlySignal<PublicSettingId[]>;
}

const ids = Object.keys(publicSettings) as PublicSettingId[];

const none: PublicData = { contactEmail: "", issuesRepo: "" };

export const isPublicValid = (id: PublicSettingId, text: string): boolean =>
  is(publicSettings[id].schema, text);

export const publicDataSignals = (data: PublicData | undefined): PublicDataSignals => {
  const savedPublic = signal(data ?? none);
  const typedPublic = signal(data ?? none);
  const isValid = (id: PublicSettingId): boolean => isPublicValid(id, typedPublic.value[id]);
  return {
    hasPublic: Boolean(data),
    savedPublic,
    typedPublic,
    changedPublic: computed(() =>
      ids.filter((id) => isValid(id) && typedPublic.value[id] !== savedPublic.value[id]),
    ),
    invalidPublic: computed(() => ids.filter((id) => !isValid(id))),
  };
};
