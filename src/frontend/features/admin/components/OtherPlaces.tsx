// CU-02: under what the search of Parámetros finds, the parts of Administración that are not parameters: a row that takes there.
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { GoRow } from "@modules/ui-kit/client/ui/index";
import type { OtherPlace } from "../otherPlaces";
import styles from "./ParamsCard.module.css";

export const OtherPlaces = ({ places }: { places: OtherPlace[] }): JSX.Element | null => {
  const navigate = useNavigate();
  if (!places.length) return null;
  return (
    <div class={styles.places}>
      {places.map(({ name, detail, icon, path }) => (
        <GoRow key={name} icon={icon} detail={detail} onClick={() => navigate(path)}>
          {name}
        </GoRow>
      ))}
    </div>
  );
};
