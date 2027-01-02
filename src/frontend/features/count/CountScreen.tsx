// CU-11 RF-IN-04 RF-IN-05 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-10 RF-IN-11 RF-IN-12 RF-IN-13 RF-VE-10 RNF-08
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { getCountData } from "./api";
import { countActions } from "./countActions";
import { CountContext, type CountStore } from "./CountContext";
import { CountDesktop } from "./components/CountDesktop";
import { CountHead } from "./components/CountHead";
import { CountLayers } from "./components/CountLayers";
import { CountPhone } from "./components/CountPhone";
import { createCount } from "./createCount";
import { followCountUnits } from "./followCountUnits";
import { useCountKeys } from "./useCountKeys";

// ADR-0029: the products are the device's catalog.
const loadCount = async (): Promise<CountStore> => {
  const store = createCount(await getCountData(), deviceRows);
  return { ...store, ...countActions(store) };
};

// Inventario: scan a product of the shelf, type how many there are and go on with the next one.
export const CountScreen = (): JSX.Element | null => {
  // Before the paint: the data is in before the View Transition that brings the screen captures it.
  const count = useLoaded(loadCount, [], { isBeforePaint: true }) ?? null;
  useDeviceCatalog();
  const isPhone = useViewport().isPhone.value;
  useCountKeys(count, isPhone);
  useEffect(() => (count ? followCountUnits(count) : undefined), [count]);
  if (!count) return null;
  return (
    <CountContext.Provider value={count}>
      <CountHead />
      {isPhone ? <CountPhone /> : <CountDesktop />}
      <CountLayers />
    </CountContext.Provider>
  );
};
