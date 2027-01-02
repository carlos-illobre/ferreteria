// CU-11 RF-VE-18: what Inventario loaded (minimums, what was sold, what was counted today) is in the units the products had then: once another
// screen or device changes one, it is asked again. Until the returned function stops it.
import { effect } from "@preact/signals";
import { getCountData } from "./api";
import type { Count } from "./createCount";

const unitsOf = ({ products }: Count): string =>
  JSON.stringify(
    products.value.flatMap(({ id, unit, content }) => (content === undefined ? [] : [[id, unit, content]])),
  );

const askAgain = async (store: Count): Promise<void> => {
  const { places, facts, today } = await getCountData();
  store.places.value = places;
  store.facts.value = facts;
  store.today.value = today;
};

export const followCountUnits = (store: Count): (() => void) => {
  let known = unitsOf(store);
  return effect(() => {
    const now = unitsOf(store);
    if (now === known) return;
    known = now;
    // Without an answer, the next time the screen opens.
    askAgain(store).catch(() => undefined);
  });
};
