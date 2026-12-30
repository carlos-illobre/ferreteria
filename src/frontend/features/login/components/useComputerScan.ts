// RF-US-02, RF-US-29 on the phone (ADR-0031 §4 steps 2–3, ADR-0047 §8): the computer's code, read with this camera or
// brought by the link any other one opened. To come in, or to connect this phone (RF-US-06), the fingerprint is asked at once, over which computer asks; to
// confirm a change, only after its owner says it is theirs. It takes no session on this phone: the fingerprint says who
// it is. Only a phone without a fingerprint does what is missing on the way, with the same code while it lasts: signing
// in with Google, registering it (RF-US-33). On a phone that has one, a fingerprint cancelled waits for the button; the
// second time, or on a phone that never had one, it is taken as missing. Once the computer is in, so is this phone.
// Anything else closes, saying why; leaving a code to confirm tells the computer (RF-AU-10).
import { useEffect, useRef, useState } from "preact/hooks";
import { HttpError } from "@lib/http/HttpError";
import { isCeremonyCancelled } from "@modules/signin/client/passkeyCeremony";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { CodeComputer, CodePurpose } from "@modules/signin/shared/types";
import { saveCodeApproval, saveCodeRead, saveCodeRefusal } from "../api";
import { computerLink } from "../computerLink";
import { fingerprintMark } from "../fingerprintMark";
import { googleTrip } from "../googleTrip";
import { entryNotices } from "../keptNotices";
import { leftSession } from "../leftSession";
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
  enter: entryNotices.computerIn.text,
  confirm: "Listo: confirmaste. El cambio sigue en la compu.",
  connect: entryNotices.phoneIn.text,
};

// Nothing waits for it: a code the computer does not hear about runs out by itself.
const refuse = (code: string): void => {
  void saveCodeRefusal(code).catch(() => undefined);
  showToast({ text: "No se confirmó nada en la compu", icon: "undo-2" });
};

// This phone has none of the fingerprints asked for, or the server no longer knows the one it put.
const lacksIt = (error: unknown): boolean =>
  error instanceof HttpError && (error.status === 409 || error.code === "fingerprint_rejected");

const notOurs = (): HttpError =>
  new HttpError({ kind: "saveFailed", status: 400, code: null, message: "not a computer's code" });

export interface ScanEnds {
  onClose: () => void;
  // After letting the computer in, this phone is in too (RF-US-02).
  onIn: () => void;
}

interface Scan extends ScanEnds {
  code: string;
  isSignedIn: boolean;
  // How many times the fingerprint was asked for this code.
  asked: { current: number };
  setStep: (step: ScanStep) => void;
}

// A fingerprint cancelled once on a phone that has one: it waits for the button.
const mayPutAgain = ({ asked }: Scan): boolean => fingerprintMark.isHere() && asked.current === 1;

const missingStep = ({ isSignedIn }: Scan): ScanStep => {
  fingerprintMark.forget();
  return isSignedIn ? "register" : "google";
};

// Where a failure goes on, instead of closing (null).
const nextStepOf = (error: unknown, scan: Scan): ScanStep | null => {
  if (lacksIt(error)) return missingStep(scan);
  if (!isCeremonyCancelled(error)) return null;
  return mayPutAgain(scan) ? "check" : missingStep(scan);
};

// Unlocked with the same session it may have left without network.
const comeIn = ({ onIn }: Scan): void => {
  leftSession.comeBack();
  onIn();
};

const approve = async (scan: Scan, purpose: CodePurpose): Promise<void> => {
  scan.setStep("fingerprint");
  scan.asked.current += 1;
  try {
    const { passkeyId, isPhoneIn } = await saveCodeApproval(scan.code, purpose, fingerprintMark.id());
    fingerprintMark.set(passkeyId);
    showToast({ text: done[purpose], isOk: true, icon: "monitor-smartphone" });
    scan.onClose();
    if (isPhoneIn) comeIn(scan);
  } catch (error) {
    const next = nextStepOf(error, scan);
    if (next) return scan.setStep(next);
    scanNotice(error, purpose);
    scan.onClose();
  }
};

const register = async (scan: Scan, purpose: CodePurpose): Promise<void> => {
  const outcome = await registerFingerprint();
  if (outcome === "saved") await approve({ ...scan, asked: { current: 0 } }, purpose);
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

const nothingYet: { computer: CodeComputer | null; isSignedIn: boolean } = {
  computer: null,
  isSignedIn: false,
};

export const useComputerScan = (linked: string | null, ends: ScanEnds): ComputerScan => {
  const [{ computer, isSignedIn }, setFound] = useState(nothingYet);
  const [step, setStep] = useState<ScanStep>("aim");
  const [isBusy, setIsBusy] = useState(false);
  const code = useRef(linked ?? "");
  const asked = useRef(0);
  const isOpen = useIsOpen();
  const purpose = computer?.purpose ?? "enter";
  const scan = (now = isSignedIn): Scan => ({ ...ends, code: code.current, isSignedIn: now, asked, setStep });
  const failed = (error: unknown): void => {
    scanNotice(error, purpose);
    ends.onClose();
  };
  const look = async (): Promise<void> => {
    const now = await saveCodeRead(code.current).catch(failed);
    if (!now || !isOpen.current) return;
    setFound(now);
    if (now.computer.purpose === "confirm") setStep("check");
    else await approve(scan(now.isSignedIn), now.computer.purpose);
  };
  useEffect(() => void (linked && look()), []);
  const read = (text: string): void => {
    const own = computerLink.read(text);
    if (!own) return failed(notOurs());
    code.current = own;
    void look();
  };
  const go = async (): Promise<void> => {
    setIsBusy(true);
    await actions[step]?.(scan(), purpose);
    setIsBusy(false);
  };
  const cancel = (): void => {
    ends.onClose();
    if (purpose === "confirm") refuse(code.current);
  };
  return { step, isBusy, computer, read, go: () => void go(), cancel };
};
