// RF-US-02, RF-US-29 (ADR-0031 §4, ADR-0030 §4; lineamientos «Ingreso en la computadora» [OK]): the computer's one-time
// code, its countdown and what the phone does with it, to come in or to confirm who acts. At 0 the code changes, with a
// fade. Once the phone reads it the countdown stops while the fingerprint is put, as long as the server keeps the read
// code (computerCodeSeconds of securityLimits, the same number the server uses); approved, the computer goes on. A code
// read that is not approved changes too, unless the use says that it ends (endsOnce): then the screen says why.
import { useEffect, useRef, useState } from "preact/hooks";
import type { CodeStep } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import { simulatedCodeRead, waitComputerCode } from "../api";
import type { QrDrawing } from "@domain/QrCode/qrDrawing";
import type { ComputerQr } from "../computerQr";

const QR_EVERY = securityLimits.computerCodeSeconds;
const FADE_MS = 280;
// Without an answer for a new code (no connection), it asks again after these seconds.
const RETRY_LEFT = 5;

// Why a code read was not approved.
export type CodeEnd = Exclude<CodeStep, "read" | "approved">;

// What the code is for: how to ask for one, and what to do once approved (a failure shows a new one).
export interface CodeUse {
  ask: () => Promise<ComputerQr>;
  approved: (secret: string) => Promise<void>;
  endsOnce?: boolean;
}

export interface ComputerCode extends QrDrawing {
  left: number;
  // What is left of the code's time, from 1 to 0 (the ring).
  share: number;
  isRenewing: boolean;
  isRead: boolean;
  // Only with endsOnce, until `renew`.
  end: CodeEnd | null;
  renew: () => void;
  // Mocks only: tapping the sample code plays the phone reading it.
  onSimulatedRead: (() => void) | null;
}

interface CodeState {
  qr: ComputerQr | null;
  left: number;
  isRenewing: boolean;
  // When the phone read it (Date.now()); null while nobody did.
  readAt: number | null;
  end: CodeEnd | null;
}

const fresh = { left: QR_EVERY, readAt: null, end: null };

type OnLast = (step: CodeStep, secret: string) => void;

interface Follow {
  secret: string;
  signal: AbortSignal;
  onRead: () => void;
  onLast: (step: CodeStep) => void;
}

// The steps of one code, on the computer's own channel; a code that changed (aborted) stops following.
const follow = async ({ secret, signal, onRead, onLast }: Follow): Promise<void> => {
  let step = await waitComputerCode(secret, "new", signal);
  if (step === "read" && !signal.aborted) {
    onRead();
    step = await waitComputerCode(secret, "read", signal);
  }
  if (!signal.aborted) onLast(step);
};

// Unread, its countdown reached 0; read, the server's time for the fingerprint passed (instants compared).
const isTimeUp = ({ left, readAt }: CodeState): boolean =>
  readAt === null ? left <= 1 : Date.now() - readAt >= QR_EVERY * 1000;

const fade = (): Promise<void> => new Promise((done) => setTimeout(done, FADE_MS));

const useEverySecond = (onTick: () => void): void => {
  const latest = useRef(onTick);
  latest.current = onTick;
  useEffect(() => {
    const timer = setInterval(() => latest.current(), 1000);
    return () => clearInterval(timer);
  }, []);
};

const drawingOf = (qr: ComputerQr | null): QrDrawing => {
  const { modules, size } = qr ?? { modules: "", size: 29 };
  return { modules, size };
};

// Follows the code shown until it changes or leaves the screen.
const useFollow = (qr: ComputerQr | null, on: Pick<Follow, "onRead"> & { onLast: OnLast }): void =>
  useEffect(() => {
    if (!qr) return undefined;
    const stop = new AbortController();
    const { secret } = qr;
    const onLast = (step: CodeStep): void => on.onLast(step, secret);
    void follow({ secret, signal: stop.signal, onRead: on.onRead, onLast }).catch(() => undefined);
    return () => stop.abort();
  }, [qr]);

export const useComputerCode = ({ ask, approved, endsOnce = false }: CodeUse): ComputerCode => {
  const [code, setCode] = useState<CodeState>({ ...fresh, qr: null, isRenewing: false });
  const renew = async (): Promise<void> => {
    setCode((now) => ({ ...now, ...fresh, isRenewing: now.qr !== null }));
    // The first code shows as soon as it arrives; a new one, after the old one faded out.
    const [qr] = await Promise.all([ask().catch(() => null), code.qr && fade()]);
    setCode((now) => ({
      ...now,
      isRenewing: false,
      ...(qr ? { qr, left: qr.seconds } : { left: RETRY_LEFT }),
    }));
  };
  const setEnd = (end: CodeEnd): void => setCode((now) => ({ ...now, end }));
  const timeUp = (): void => {
    if (endsOnce && code.readAt !== null) setEnd("expired");
    else void renew();
  };
  useEffect(() => void renew(), []);
  useEverySecond(() => {
    if (code.isRenewing || code.end) return;
    if (isTimeUp(code)) timeUp();
    else if (code.readAt === null) setCode({ ...code, left: code.left - 1 });
  });
  useFollow(code.qr, {
    onRead: () => setCode((now) => ({ ...now, readAt: Date.now() })),
    onLast: (step, secret) => {
      if (step === "approved") void approved(secret).catch(renew);
      else if (step === "refused" || step === "otherAccount") setEnd(step);
    },
  });
  return {
    left: code.left,
    share: code.left / QR_EVERY,
    ...drawingOf(code.qr),
    isRenewing: code.isRenewing,
    isRead: code.readAt !== null,
    end: code.end,
    renew: () => void renew(),
    onSimulatedRead: simulatedCodeRead,
  };
};
