// CU-20 RF-CF-10 RF-CF-12: how many copies of each kind are kept and how much they take in Drive, with the total.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { sumBy } from "@shared/arrays/sumBy";
import { copyKindNames } from "@shared/backup/copyKindNames";
import { sizeText } from "@shared/backup/sizeText";
import { useBackup } from "../useBackup";
import styles from "./KeptCopies.module.css";

export const KeptCopies = (): JSX.Element => {
  const { kept, connection } = useBackup().data.value;
  if (!kept.length)
    return (
      <p class={styles.none}>
        {connection === "connected"
          ? "Todavía no hay copias en Drive."
          : "Sin conectar no se ven las copias."}
      </p>
    );
  return (
    <div class={styles.kept}>
      {kept.map(({ kind, count, bytes }) => (
        <div key={kind} class={styles.kind}>
          <span class={styles.name}>{copyKindNames[kind].many}</span>
          <b class={styles.count}>{countText(count, "copia")}</b>
          <span class={styles.size}>{sizeText(bytes)}</span>
        </div>
      ))}
      <div class={styles.total}>
        <span>En total</span>
        <b>{sizeText(sumBy(kept, ({ bytes }) => bytes))}</b>
      </div>
    </div>
  );
};
