// CU-18 RF-GE-08 RF-GE-09
import type { JSX } from "preact";
import { Button, Tile } from "@modules/ui-kit/client/ui/index";
import styles from "./ReadProblem.module.css";

export interface ReadProblemProps {
  // failed: the reading broke or did not answer in 30 s (RF-GE-09); cut: it broke once it had begun; stopped: «Dejar de leer»; over: the month's AI cap is used up
  // (RF-GE-08), so the form to fill by hand is already open below.
  kind: "failed" | "cut" | "stopped" | "over";
  // Reads the same photo again (the backend does not pay twice).
  onRetry?: (() => void) | undefined;
  onManual?: (() => void) | undefined;
  // A panel in the camera's place, centered; otherwise a row, the photo box of a form.
  isPanel?: boolean;
}

const LOOK = {
  failed: {
    icon: "circle-alert",
    tone: "danger",
    title: "No se pudo leer la foto",
    note: "Probá de nuevo o cargá los datos a mano.",
  },
  cut: {
    icon: "circle-alert",
    tone: "danger",
    title: "La lectura se cortó",
    note: "Probá de nuevo o cargá los datos a mano.",
  },
  stopped: {
    icon: "circle-slash",
    tone: "muted",
    title: "Dejaste de leer la foto",
    note: "Cargá los datos a mano, o seguí leyéndola.",
  },
  over: {
    icon: "circle-slash",
    tone: "muted",
    title: "Este mes ya no se leen las fotos",
    note: "Se llegó al tope de gasto en IA del mes: cargá los datos a mano.",
  },
} as const;

type ActionsProps = Pick<ReadProblemProps, "onRetry" | "onManual">;

const Actions = ({ onRetry, onManual }: ActionsProps): JSX.Element => (
  <span class={styles.actions}>
    {onRetry && (
      <Button variant="soft" size="sm" icon="rotate-ccw" class={styles.retry} onClick={onRetry}>
        Reintentar
      </Button>
    )}
    {onManual && (
      <Button variant="plain" size="sm" icon="pencil" onClick={onManual}>
        Cargar a mano
      </Button>
    )}
  </span>
);

// What the photo box says when a photo cannot be read, with the way out.
export const ReadProblem = ({ kind, onRetry, onManual, isPanel }: ReadProblemProps): JSX.Element => {
  const look = LOOK[kind];
  return (
    <div class={`${styles.problem} ${styles[kind]} ${isPanel ? styles.isPanel : ""}`} role="status">
      <Tile icon={look.icon} tone={look.tone} class={styles.tile} />
      <span class={styles.text}>
        <span class={styles.title}>{look.title}</span>
        <span class={styles.note}>{look.note}</span>
      </span>
      {(onRetry ?? onManual) && <Actions onRetry={onRetry} onManual={onManual} />}
    </div>
  );
};
