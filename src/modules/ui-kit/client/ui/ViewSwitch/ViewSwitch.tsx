// «Lista | Tablero»: the same data as a list or as a board; only
// the icons on the phone. Pair it with useStoredView, which remembers the choice per screen.
import type { JSX } from "preact";
import { Segmented } from "../Segmented/Segmented";
import { useViewport } from "../useViewport/useViewport";
import type { ViewChoice } from "./useStoredView";
import styles from "./ViewSwitch.module.css";

export interface ViewSwitchProps {
  value: ViewChoice;
  onChange: (value: ViewChoice) => void;
  label?: string;
  listLabel?: string;
  boardLabel?: string;
  listTip?: string;
  boardTip?: string;
  class?: string | undefined;
  // The data-shortcut of the view not shown.
  shortcut?: string | undefined;
}

const TEXTS = {
  label: "Vista",
  listLabel: "Lista",
  boardLabel: "Tablero",
  listTip: "Ver como lista",
  boardTip: "Ver como tablero, una columna por estado",
};

export const ViewSwitch = (props: ViewSwitchProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const texts = { ...TEXTS, ...props };
  return (
    <Segmented<ViewChoice>
      label={texts.label}
      value={props.value}
      isIconOnly={isPhone}
      class={`${styles.switch} ${isPhone ? styles.isPhone : ""} ${props.class ?? ""}`}
      options={[
        { value: "list", label: texts.listLabel, icon: "rows-3", tip: texts.listTip },
        { value: "board", label: texts.boardLabel, icon: "layout-grid", tip: texts.boardTip },
      ]}
      shortcut={props.shortcut}
      onChange={props.onChange}
    />
  );
};
