// CU-25 RF-SC-32 RF-SC-34 (ADR-0060 §10): what Ingreso says of selling without internet: how to come in during a cut, and that
// something waits for whoever made it. Without a key nothing is known of it but that it is there.
import { addDays } from "@modules/es-ar/shared/addDays";
import type { OfflineBand } from "./offlineBand";

export interface EntryNow {
  // With the function on in this device.
  isCut: boolean;
  // How many wait, of whoever it is; the last day something was kept, and today (ISO).
  waiting: number;
  keptOn: string | null;
  today: string;
}

export const entryBand = ({ isCut, waiting, keptOn, today }: EntryNow): OfflineBand | null => {
  if (isCut)
    return {
      ...{ tone: "urgent", icon: "wifi-off", head: "Sin internet." },
      rest: "Para entrar, compartí los datos del celular con esta compu. Después podés cortarlos.",
    };
  if (waiting === 0) return null;
  const isYesterday = keptOn === addDays(today, -1);
  return {
    ...{ tone: "info", icon: "info" },
    head: `Hay ventas ${isYesterday ? "de ayer " : ""}sin mandar en esta compu.`,
    rest: "Salen cuando entre quien las hizo. Si ya no tiene cuenta, las saca quien puede «Resolver anomalías del negocio».",
  };
};
