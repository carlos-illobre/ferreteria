// CU-11 RF-IN-04 RF-IN-05 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-10 RF-IN-11 RF-IN-12 RF-IN-13 RF-VE-10 RNF-08
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { getCountData } from "./api";
import { countActions } from "./countActions";
import { CountContext, type CountState } from "./CountContext";
import { CountDesktop } from "./components/CountDesktop";
import { CountHead } from "./components/CountHead";
import { CountLayers } from "./components/CountLayers";
import { CountPhone } from "./components/CountPhone";
import { createCount } from "./createCount";
import { useCountKeys } from "./useCountKeys";

// Inventario: scan a product of the shelf, type how many there are and go on with the next one.
export const CountScreen = (): JSX.Element | null => {
  const [count, setCount] = useState<CountState | null>(null);
  const isPhone = useViewport().isPhone.value;
  // A layout effect: the data is in before the View Transition that brings the screen captures it.
  useLayoutEffect(() => {
    void getCountData().then((data) => {
      const store = createCount(data);
      setCount({ ...store, ...countActions(store) });
    });
  }, []);
  useCountKeys(count, isPhone);
  if (!count) return null;
  return (
    <CountContext.Provider value={count}>
      <CountHead />
      {isPhone ? <CountPhone /> : <CountDesktop />}
      <CountLayers />
    </CountContext.Provider>
  );
};
