// RF-CF-32 ADR-0048 §17: what the copies would take in each Google Drive with what is chosen, as it changes: now and in a year, of what,
// and whether it fits in what each one has free. An estimate from real sizes: it says when there is too little history.
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { driveName } from "@shared/backup/driveSlots";
import type { SpaceEstimate } from "@shared/backup/estimateSpace";
import { sizeText } from "@shared/backup/sizeText";
import { fileKindLooks } from "../backupSettingLooks";
import { lackingRoom } from "../lackingRoom";
import { useBackup } from "../useBackup";
import styles from "./SpaceNeeded.module.css";

const Parts = ({ estimate }: { estimate: SpaceEstimate }): JSX.Element => {
  const parts = [
    { name: `La base, ${estimate.copies} copias`, bytes: estimate.database },
    ...estimate.files.map(({ kind, bytes }) => ({ name: fileKindLooks[kind].name, bytes })),
  ];
  return (
    <ul class={styles.parts}>
      {parts.map(({ name, bytes }) => (
        <li key={name} class={styles.part}>
          <span>{name}</span>
          <b>{sizeText(bytes)}</b>
        </li>
      ))}
    </ul>
  );
};

// In each Drive there is a whole set: only the ones where it would not fit are told.
const Room = ({ estimate }: { estimate: SpaceEstimate }): JSX.Element => {
  const lacking = lackingRoom(useBackup().data.value.drives, estimate);
  return (
    <>
      {lacking.map(({ slot, room, when }) => (
        <Notice key={slot} tone="urgent" icon="triangle-alert" isInline>
          {`En ${driveName(slot)} ${when === "today" ? "no entra" : "en un año no va a entrar"}: hay lugar para ${sizeText(room)}.`}
        </Notice>
      ))}
    </>
  );
};

export const SpaceNeeded = (): JSX.Element => {
  const store = useBackup();
  const estimate = store.estimate.value;
  const hasHistory = store.data.value.space?.monthlyGrowthBytes !== null;
  if (!estimate)
    return (
      <div class={styles.needed}>
        <span class={styles.label}>Cuánto ocuparía</span>
        <span class={styles.note}>Se va a poder calcular cuando salga la primera copia.</span>
      </div>
    );
  return (
    <div class={styles.needed} aria-live="polite">
      <span class={styles.label}>En cada Google Drive, hoy ocuparía</span>
      <b class={styles.today}>{sizeText(estimate.today)}</b>
      <span class={styles.later}>
        En un año, unos <b>{sizeText(estimate.inAYear)}</b>
      </span>
      <Parts estimate={estimate} />
      <Room estimate={estimate} />
      <span class={styles.note}>
        {hasHistory
          ? "Es un cálculo con el tamaño de las copias hechas y cuánto crecieron."
          : "Es un cálculo. Todavía hay pocas copias para saber cuánto crecen."}
      </span>
    </div>
  );
};
