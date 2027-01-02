// CU-13 CU-18 RF-CO-02 RF-GE-09
import type { JSX } from "preact";
import { ActionBar, Button, Stack } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import type { ReceiveStep } from "../createReceive";
import type { ReceiveStore } from "../ReceiveContext";
import { useReceive } from "../useReceive";
import { CameraCard } from "./CameraCard";
import { DoneView } from "./DoneView";
import { NoteStrip } from "./NoteStrip";
import { PhoneVerify } from "./PhoneVerify";
import { PhotoDesk } from "./PhotoDesk";
import { ReceiveSteps } from "./ReceiveSteps";
import { WaitingLines } from "./WaitingLines";

const LABELS = {
  photo: "Sacar la foto",
  reading: "Leyendo…",
  failed: "Reintentar",
  verify: "Confirmar y sumar",
  done: "Recibir otro",
};

// Off while reading, and to confirm without a supplier or a line.
const stopOf = (receive: ReceiveStore): string | null => {
  const isChecked = receive.step.value === "verify" || receive.step.value === "reading";
  return isChecked ? receive.confirmStop.value : null;
};

// The main action of each step, in the bar at the bottom.
const MainAction = (): JSX.Element => {
  const receive = useReceive();
  const navigate = useNavigate();
  const step = receive.step.value;
  const actions = {
    photo: receive.shoot,
    reading: () => undefined,
    failed: () => void receive.read(),
    verify: () => receive.confirm(navigate),
    done: receive.retake,
  };
  return (
    <ActionBar>
      <Button variant="primary" size="lg" isBlock offWhy={stopOf(receive)} onClick={actions[step]}>
        {step === "reading" && isUnread() ? "Guardando…" : LABELS[step]}
      </Button>
    </ActionBar>
  );
};

// RF-GE-09: the photo, and why it was not read («Reintentar» is the bar's action).
const Failed = (): JSX.Element => (
  <>
    <PhotoDesk />
    <ReadProblem kind="failed" onManual={useReceive().manual} />
  </>
);

const Photo = (): JSX.Element => (
  <>
    <WaitingLines />
    <CameraCard />
  </>
);

// The steps that show one piece, whatever was read.
const PIECES: Partial<Record<ReceiveStep, () => JSX.Element>> = {
  photo: Photo,
  failed: Failed,
  done: DoneView,
};

const Body = (): JSX.Element => {
  const receive = useReceive();
  const Piece = PIECES[receive.step.value];
  if (Piece) return <Piece />;
  const note = receive.note.value;
  // Nothing of it is read yet: the photo.
  return !note ? <PhotoDesk /> : <PhoneVerify note={note} />;
};

// The phone: the same steps in one column, the main action at the bottom.
export const ReceivePhone = (): JSX.Element => (
  <Stack isOneColumn>
    <ReceiveSteps />
    <NoteStrip />
    <Body />
    <MainAction />
  </Stack>
);
