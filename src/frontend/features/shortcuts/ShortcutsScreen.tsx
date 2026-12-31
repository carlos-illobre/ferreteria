// CU-24 RF-TE-26 RF-TE-27 RF-TE-28 (P-25)
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Columns, Empty, HeadActions, useViewport } from "@modules/ui-kit/client/ui/index";
import { myKeyTable } from "@domain/Shortcuts/myKeyTable";
import { takeShortcuts } from "@domain/Shortcuts/myShortcuts";
import { getShortcuts } from "./api";
import { PlaceCard } from "./components/PlaceCard";
import { ShortcutsSide } from "./components/ShortcutsSide";
import { createShortcuts } from "./createShortcuts";
import { ShortcutsContext, type ShortcutsStore } from "./ShortcutsContext";
import { shortcutsActions } from "./shortcutsActions";
import styles from "./components/ShortcutsLayout.module.css";

export interface ShortcutsScreenProps {
  // Whether the person may open a screen: only those are listed.
  canOpenPlace: (id: string) => boolean;
}

const useLeaving = (store: ShortcutsStore | null | undefined): void => {
  useEffect(() => store?.cancel, [store]);
  // The cursor in a field anywhere else (the search, a report): what is typed there is not the new key.
  useEffect(() => {
    const onFocus = ({ target }: FocusEvent): void => {
      if (target instanceof HTMLElement && target.matches("input, textarea")) store?.cancel();
    };
    document.addEventListener("focusin", onFocus);
    return () => document.removeEventListener("focusin", onFocus);
  }, [store]);
};

const ResetAll = ({ store }: { store: ShortcutsStore }): JSX.Element | null =>
  store.choices.value.length > 0 ? (
    <HeadActions
      actions={[{ label: "Volver todo a como viene", icon: "rotate-ccw", onClick: store.resetAll }]}
    />
  ) : null;

// RF-TE-01: only on the computer; an address opened on the phone says so.
const OnlyComputer = (): JSX.Element => (
  <Empty icon="keyboard" title="Los atajos son para la computadora">
    <p>Entrá desde una computadora para verlos y cambiarlos.</p>
  </Empty>
);

// «Atajos de teclado»: the keys of each screen, and changing them.
export const ShortcutsScreen = ({ canOpenPlace }: ShortcutsScreenProps): JSX.Element | null => {
  const store = useLoaded(async () => {
    await takeShortcuts(getShortcuts);
    const shortcuts = createShortcuts(myKeyTable(canOpenPlace));
    return { ...shortcuts, ...shortcutsActions(shortcuts) };
  });
  useLeaving(store);
  if (useViewport().isPhone.value) return <OnlyComputer />;
  if (!store) return null;
  return (
    <ShortcutsContext.Provider value={store}>
      <ResetAll store={store} />
      <Columns side={<ShortcutsSide />} sideWidth="340px" isSideFirst gap="s5" class={styles.columns}>
        <PlaceCard />
      </Columns>
    </ShortcutsContext.Provider>
  );
};
