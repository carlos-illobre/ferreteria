// CU-13 RF-CO-02
import type { JSX } from "preact";
import { ActionBar, Button, Stack } from "@lib/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { useReceive } from "../useReceive";
import { CameraCard } from "./CameraCard";
import { DoneView } from "./DoneView";
import { PhoneVerify } from "./PhoneVerify";
import { PhotoDesk } from "./PhotoDesk";
import { ReceiveSteps } from "./ReceiveSteps";
import styles from "./ReceivePhone.module.css";

const LABELS = {
  photo: "Sacar la foto",
  reading: "Leyendo…",
  verify: "Confirmar y sumar",
  done: "Recibir otro",
};

// The main action of each step, in the bar at the bottom.
const MainAction = (): JSX.Element => {
  const receive = useReceive();
  const navigate = useNavigate();
  const step = receive.step.value;
  const actions = {
    photo: receive.shoot,
    reading: () => undefined,
    verify: () => receive.confirm(navigate),
    done: receive.retake,
  };
  return (
    <ActionBar>
      <Button
        variant="primary"
        size="lg"
        isBlock
        isDisabled={step === "reading"}
        isBusy={receive.isShooting.value || receive.isConfirming.value}
        onClick={actions[step]}
      >
        {LABELS[step]}
      </Button>
    </ActionBar>
  );
};

const Body = (): JSX.Element => {
  const receive = useReceive();
  const step = receive.step.value;
  const note = receive.note.value;
  if (step === "photo") return <CameraCard />;
  if (step === "reading" || !note) return <PhotoDesk />;
  if (step === "done") return <DoneView />;
  return <PhoneVerify note={note} />;
};

// The phone: the same steps in one column, the main action at the bottom (docs/ux/maqueta/phone/receive).
export const ReceivePhone = (): JSX.Element => (
  <Stack class={styles.stack}>
    <ReceiveSteps />
    <Body />
    <MainAction />
  </Stack>
);
