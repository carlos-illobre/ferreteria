// CU-25 RF-SC-32 RF-SC-34: the band of Ingreso: how to come in during a cut, and what waits for whoever made it.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { enteredInCut } from "@domain/Offline/enteredInCut";
import { entryBand } from "@domain/Offline/entryBand";
import { isCutHere } from "@domain/Offline/isCutHere";
import { keptHere } from "@domain/Offline/keptHere";
import { lastKeptDay } from "@domain/Offline/lastKeptDay";
import { Banner } from "@modules/ui-kit/client/ui/index";
import { shopTime } from "@shared/shopHours/shopTime";

export const EntryOfflineBand = (): JSX.Element | null => {
  const isCut = isCutHere();
  useEffect(() => void keptHere.refresh(), []);
  useEffect(() => {
    if (isCut) enteredInCut.note();
  }, [isCut]);
  const { sales, others } = keptHere.now.value;
  const band = entryBand({
    isCut,
    waiting: sales.length + others,
    keptOn: lastKeptDay.read(),
    today: shopTime.dayOf(new Date()),
  });
  if (!band) return null;
  return (
    <Banner isShown tone={band.tone} icon={band.icon}>
      <b>{band.head}</b> {band.rest}
    </Banner>
  );
};
