// CU-22 RF-PN-06: whether what is on screen is saved, said beside «Guardar».
import type { JSX } from "preact";
import { useProcesses } from "../useProcesses";
import styles from "./Editor.module.css";

export const EditState = ({ class: className = "" }: { class?: string | undefined }): JSX.Element => {
  const isDirty = useProcesses().isDirty.value;
  return (
    <span key={String(isDirty)} class={`${styles.state} ${isDirty ? styles.isDirty : ""} ${className}`}>
      {isDirty ? "Sin guardar" : "Guardado"}
    </span>
  );
};
