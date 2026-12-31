// ADR-0034 §1 and §7: the model that reads the photos, next to its key, and whether its account is free or paid; without
// one, the key waits for it, since it is tried with it. With a free account the warning stays in sight.
import type { JSX } from "preact";
import { LinkButton } from "@modules/ui-kit/client/ui/index";
import { aiModels } from "@shared/reading/aiModels";
import type { AiChosen } from "@shared/secrets/types";
import { FreeAccountNotice } from "./FreeAccountNotice";
import styles from "./SecretRow.module.css";

export interface AiModelLineProps {
  ai: AiChosen | null;
  onChange: () => void;
}

export const AiModelLine = ({ ai, onChange }: AiModelLineProps): JSX.Element => {
  if (!ai)
    return (
      <p class={styles.first}>
        Primero hay que elegir el modelo: la clave se prueba con él.{" "}
        <LinkButton onClick={onChange}>Elegir el modelo</LinkButton>
      </p>
    );
  return (
    <>
      <span class={styles.project}>
        Modelo: <b class={styles.repo}>{aiModels[ai.model].name}</b>, con cuenta{" "}
        <b class={styles.repo}>{ai.plan === "free" ? "gratis" : "paga"}</b>{" "}
        <LinkButton onClick={onChange}>Cambiar el modelo</LinkButton>
      </span>
      {ai.plan === "free" && <FreeAccountNotice />}
    </>
  );
};
