// RF-SC-02: what the switch of selling without internet says under its name.
import { shopTime } from "@shared/shopHours/shopTime";

export interface OfflineFacts {
  isOn: boolean;
  // This device has all it needs to go on.
  isReady: boolean;
  isCut: boolean;
  // The last answer of the server, and whether that was today.
  heard: Date;
  isToday: boolean;
}

export const offlineDetail = ({ isOn, isReady, isCut, heard, isToday }: OfflineFacts): string => {
  if (!isOn) return "Apagado: en un corte se vende en papel.";
  if (!isReady) return isCut ? "Necesita internet para prepararse." : "Preparando esta compu…";
  return `Lista en esta compu, con los datos de ${isToday ? "hoy" : "ayer"}, ${shopTime.clockOf(heard)}.`;
};
