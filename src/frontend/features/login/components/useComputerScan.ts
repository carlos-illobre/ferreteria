// RF-US-02, RF-US-29 on the phone (ADR-0031 §4 steps 2–3, ADR-0047 §8): the computer's code, read with this camera or
// brought by the link any other one opened. To come in, the fingerprint is asked at once, over which computer asks; to
// confirm a change, only after its owner says it is theirs. The fingerprint also unlocks this phone for the day. What
// is missing is done on the way, with the same code while it lasts: signing in with Google, registering the fingerprint
// (RF-US-33). A fingerprint cancelled, or that the browser only takes from a tap, waits for the button. Anything else
// closes, saying why; leaving a code to confirm tells the computer (RF-AU-10).
import { useEffect, useRef, useState } from "preact/hooks";
import { HttpError } from "@lib/http/HttpError";
import { isCeremonyCancelled } from "@modules/signin/client/passkeyCeremony";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { CodeComputer, CodePurpose } from "@modules/signin/shared/types";
import { saveCodeApproval, saveCodeRead, saveCodeRefusal } from "../api";
import { computerLink } from "../computerLink";
import { googleTrip } from "../googleTrip";
import { registerFingerprint } from "../registerFingerprint";
import { scanNotice } from "../scanFailure";

// Aiming at the code; looking at the computer that asked, to say it is theirs or to put the fingerprint by hand; putting
// it; registering it first; signing in with Google first.
export type ScanStep = "aim" | "check" | "fingerprint" | "register" | "google";

export interface ComputerScan {
  step: ScanStep;
  isBusy: boolean;
  // The computer that asked for the code read; null until then.
  computer: CodeComputer | null;
  // What the camera read.
  read: (text: string) => void;
  // The step's button: the fingerprint, registering it, or Google.
  go: () => void;
  // Its owner says it is not, or closes the sheet.
  cancel: () => void;
}

const done: Record<CodePurpose, string> = {
  enter: "Listo: la compu ya entró",
  confirm: "Listo: confirmaste. El cambio sigue en la compu.",
};

// Nothing waits for it: a code the computer does not hear about runs out by itself.
const refuse = (code: string): void => {
  void saveCodeRefusal(code).catch(() => undefined);
  showToast({ text: "No se confirmó nada en la compu", icon: "undo-2" });
};

// Where a failure goes on, instead of closing.
const nextStepOf = (error: unknown): ScanStep | null => {
  if (error instanceof HttpError) return ({ 401: "google", 409: "register" } as const)[error.status] ?? null;
  return isCeremonyCancelled(error) ? "check" : null;
};

const notOurs = (): HttpError =>
  new HttpError({ kind: "saveFailed", status: 400, code: null, message: "not a computer's code" });

interface Scan {
  code: string;
  onClose: () => void;
  setStep: (step: ScanStep) => void;
}

const approve = async ({ code, onClose, setStep }: Scan, purpose: CodePurpose): Promise<void> => {
  setStep("fingerprint");
  try {
    await saveCodeApproval(code, purpose);
    showToast({ text: done[purpose], isOk: true, icon: "monitor-smartphone" });
    onClose();
  } catch (error) {
    const next = nextStepOf(error);
    if (next) return setStep(next);
    scanNotice(error, purpose);
    onClose();
  }
};

const register = async (scan: Scan, purpose: CodePurpose): Promise<void> => {
  const outcome = await registerFingerprint();
  if (outcome === "saved") await approve(scan, purpose);
  if (outcome === "google") scan.setStep("google");
};

type Action = (scan: Scan, purpose: CodePurpose) => Promise<void>;

// What each step's button does.
const actions: Partial<Record<ScanStep, Action>> = {
  check: approve,
  register,
  google: async ({ code }) => googleTrip.start({ code }),
};

const useIsOpen = (): { current: boolean } => {
  const isOpen = useRef(true);
  useEffect(() => () => void (isOpen.current = false), []);
  return isOpen;
};

export const useComputerScan = (linked: string | null, onClose: () => void): ComputerScan => {
  const [computer, setComputer] = useState<CodeComputer | null>(null);
  const [step, setStep] = useState<ScanStep>("aim");
  const [isBusy, setIsBusy] = useState(false);
  const code = useRef(linked ?? "");
  const isOpen = useIsOpen();
  const purpose = computer?.purpose ?? "enter";
  const scan = (): Scan => ({ code: code.current, onClose, setStep });
  const failed = (error: unknown): void => {
    if (nextStepOf(error) === "google") return setStep("google");
    scanNotice(error, purpose);
    onClose();
  };
  const look = async (): Promise<void> => {
    const asking = await saveCodeRead(code.current).catch(failed);
    if (!asking || !isOpen.current) return;
    setComputer(asking);
    if (asking.purpose === "enter") await approve(scan(), "enter");
    else setStep("check");
  };
  useEffect(() => void (linked && look()), []);
  const read = (text: string): void => {
    const found = computerLink.read(text);
    if (!found) return failed(notOurs());
    code.current = found;
    void look();
  };
  const go = async (): Promise<void> => {
    setIsBusy(true);
    await actions[step]?.(scan(), purpose);
    setIsBusy(false);
  };
  const cancel = (): void => {
    onClose();
    if (purpose === "confirm") refuse(code.current);
  };
  return { step, isBusy, computer, read, go: () => void go(), cancel };
};
