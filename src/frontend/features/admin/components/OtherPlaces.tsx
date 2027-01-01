// CU-02: under what the search of Parámetros finds, the parts of Administración that are not parameters: a row that takes there.
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { GoRow } from "@modules/ui-kit/client/ui/index";
import type { OtherPlace } from "../otherPlaces";
import styles from "./ParamsCard.module.css";

// The focus brings it into view and marks it.
const showSystem = (): void => document.querySelector<HTMLElement>("[data-system]")?.focus();

export const OtherPlaces = ({ places }: { places: OtherPlace[] }): JSX.Element | null => {
  const navigate = useNavigate();
  if (!places.length) return null;
  return (
    <div class={styles.places}>
      {places.map(({ name, detail, icon, path }) => (
        <GoRow key={name} icon={icon} detail={detail} onClick={() => (path ? navigate(path) : showSystem())}>
          {name}
        </GoRow>
      ))}
    </div>
  );
};
