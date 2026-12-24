// CU-22 RF-PN-03 RF-PN-05 RF-PN-16: «Agregar»: choosing an element waits for a press on the drawing where it goes;
// «Agregar carril» adds it at once (the first one makes the participant). On the computer, a rail beside the drawing;
// on the phone, a sheet that closes once something is chosen.
import type { JSX } from "preact";
import type { PlacedKind } from "@modules/bpmn/client/canvasState";
import { Overlay } from "@modules/ui-kit/client/ui/index";
import { type AddChoice, addChoices } from "../addChoices";
import type { ProcessesStore } from "../ProcessesContext";
import { useProcesses } from "../useProcesses";
import { ShapeIcon } from "./ShapeIcon";
import styles from "./AddElements.module.css";

// Choosing the one already chosen lets it go.
const place = (store: ProcessesStore, kind: PlacedKind, name: string): void => {
  const isAgain = store.placing.value === name;
  store.placing.value = isAgain ? null : name;
  store.canvas.current?.startCreate(isAgain ? null : kind);
};

const choose = (store: ProcessesStore, { kind, name }: AddChoice): void => {
  if (store.layer.value === "add") store.layer.value = null;
  if (kind !== "lane") return place(store, kind, name);
  store.placing.value = null;
  store.canvas.current?.addLane();
};

const Choice = ({ choice }: { choice: AddChoice }): JSX.Element => {
  const store = useProcesses();
  const isChosen = store.placing.value === choice.name;
  const kindClass = choice.kind === "lane" ? styles.lane : "";
  return (
    <button
      type="button"
      class={`${styles.choice} ${kindClass} ${isChosen ? styles.isChosen : ""}`}
      aria-pressed={isChosen}
      onClick={() => choose(store, choice)}
    >
      <ShapeIcon kind={choice.kind} />
      <span>
        <span class={styles.name}>{choice.name}</span>
        <span class={styles.what}>{choice.what}</span>
      </span>
    </button>
  );
};

const Choices = (): JSX.Element => (
  <>
    {addChoices.map((choice) => (
      <Choice key={choice.kind} choice={choice} />
    ))}
  </>
);

export const AddRail = (): JSX.Element => (
  <nav class={styles.rail} aria-label="Agregar">
    <h3 class={styles.title}>Agregar</h3>
    <Choices />
  </nav>
);

export const AddSheet = (): JSX.Element | null => {
  const store = useProcesses();
  if (store.layer.value !== "add") return null;
  return (
    <Overlay
      title="Agregar"
      subtitle="Elegí qué agregar y tocá dónde va"
      onClose={() => (store.layer.value = null)}
    >
      <div class={styles.sheet}>
        <Choices />
      </div>
    </Overlay>
  );
};
