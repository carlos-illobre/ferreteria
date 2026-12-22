// CU-20 RF-CF-08 RF-CF-12 ADR-0048 §2 §3: how the copies are connected, never with the account's email, with the last
// and the next copy; and, back from Google, what came of it.
import type { JSX } from "preact";
import { Notice, Pill } from "@lib/ui/index";
import type { DriveConnectResult } from "@shared/backup/types";
import { useBackup } from "../useBackup";
import { LastCopyStat, NextCopyStat } from "./CopyStats";
import styles from "./Connection.module.css";

const returns: Record<DriveConnectResult, { tone: "success" | "error" | "neutral"; text: string }> = {
  connected: { tone: "success", text: "Listo: Google Drive conectado." },
  otherAccount: {
    tone: "error",
    text: "Esa cuenta de Google no es la del responsable. Entrá con la cuenta del responsable.",
  },
  cancelled: { tone: "neutral", text: "No se conectó Google Drive." },
};

export const DriveReturnNotice = (): JSX.Element | null => {
  const result = useBackup().driveReturn;
  if (!result) return null;
  const { tone, text } = returns[result];
  return (
    <Notice tone={tone} icon={tone === "success" ? "circle-check" : "circle-alert"} class={styles.return}>
      {text}
    </Notice>
  );
};

// In the card's head: how the copies are connected, never with the account's email (RF-CF-08).
const pills = {
  unconfigured: { text: "Sin configurar", tone: "neutral", icon: "cloud-off" },
  disconnected: { text: "Sin conectar", tone: "urgent", icon: "cloud-off" },
  connected: { text: "Drive conectado", tone: "success", icon: "shield-check" },
} as const;

export const ConnectionPill = (): JSX.Element => {
  const pill = pills[useBackup().data.value.connection];
  return (
    <Pill size="sm" tone={pill.tone} icon={pill.icon} class={styles.pill}>
      {pill.text}
    </Pill>
  );
};

const Line = ({ title, detail }: { title: string; detail: string }): JSX.Element => (
  <span class={styles.line}>
    <b class={styles.title}>{title}</b>
    <span class={styles.detail}>{detail}</span>
  </span>
);

// Connected: the last and the next copy; otherwise, why there are none.
export const Connection = (): JSX.Element => {
  const { connection } = useBackup().data.value;
  if (connection === "connected")
    return (
      <div class={styles.stats}>
        <LastCopyStat />
        <NextCopyStat />
      </div>
    );
  if (connection === "disconnected")
    return (
      <Line
        title="Las copias no están conectadas."
        detail="Conectá el Google Drive del responsable para que se hagan copias."
      />
    );
  return (
    <Line
      title="Las copias no están configuradas en el servidor."
      detail="Hay que hacerlo por la terminal."
    />
  );
};
