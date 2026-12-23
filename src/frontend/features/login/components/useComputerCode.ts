// RF-US-02 (ADR-0031 §4, ADR-0030 §4; lineamientos «Ingreso en la computadora» [OK]): the computer's one-time code,
// its countdown and what the phone does with it. At 0 the code changes, with a fade. Once the phone reads it the
// countdown stops while the fingerprint is put, as long as the server keeps the read code (computerCodeSeconds of
// securityLimits, the same number the server uses); approved, the computer goes in.
import { useEffect, useRef, useState } from "preact/hooks";
import { securityLimits } from "@shared/security/securityLimits";
import { saveComputerCode, saveComputerSignIn, simulatedCodeRead, waitComputerCode } from "../api";
import type { ComputerQr } from "../computerQr";

const QR_EVERY = securityLimits.computerCodeSeconds;
const FADE_MS = 280;
// Without an answer for a new code (no connection), it asks again after these seconds.
const RETRY_LEFT = 5;

export interface ComputerCode {
  left: number;
  // What is left of the code's time, from 1 to 0 (the ring).
  share: number;
  modules: string;
  isRenewing: boolean;
  isRead: boolean;
  // Mocks only: tapping the sample code plays the phone reading it.
  onSimulatedRead: (() => void) | null;
}

interface CodeState {
  qr: ComputerQr | null;
  left: number;
  isRenewing: boolean;
  // When the phone read it (Date.now()); null while nobody did.
  readAt: number | null;
}

interface Follow {
  secret: string;
  signal: AbortSignal;
  onRead: () => void;
  onIn: () => void;
  onLost: () => void;
}

// The steps of one code, on the computer's own channel; a code that changed (aborted) stops following.
const follow = async ({ secret, signal, onRead, onIn, onLost }: Follow): Promise<void> => {
  let step = await waitComputerCode(secret, "new", signal);
  if (step === "read" && !signal.aborted) {
    onRead();
    step = await waitComputerCode(secret, "read", signal);
  }
  if (step !== "approved" || signal.aborted) return;
  await saveComputerSignIn(secret).then(onIn, onLost);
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

export const useComputerCode = (onIn: () => void): ComputerCode => {
  const [code, setCode] = useState<CodeState>({ qr: null, left: QR_EVERY, isRenewing: false, readAt: null });
  const renew = async (): Promise<void> => {
    setCode((now) => ({ ...now, left: QR_EVERY, isRenewing: now.qr !== null, readAt: null }));
    // The first code shows as soon as it arrives; a new one, after the old one faded out.
    const [qr] = await Promise.all([saveComputerCode().catch(() => null), code.qr && fade()]);
    setCode((now) => ({
      ...now,
      isRenewing: false,
      ...(qr ? { qr, left: qr.seconds } : { left: RETRY_LEFT }),
    }));
  };
  useEffect(() => void renew(), []);
  useEverySecond(() => {
    if (code.isRenewing) return;
    if (isTimeUp(code)) void renew();
    else if (code.readAt === null) setCode({ ...code, left: code.left - 1 });
  });
  useEffect(() => {
    if (!code.qr) return undefined;
    const stop = new AbortController();
    const onRead = (): void => setCode((now) => ({ ...now, readAt: Date.now() }));
    const lost = (): void => void renew();
    void follow({ secret: code.qr.secret, signal: stop.signal, onRead, onIn, onLost: lost }).catch(
      () => undefined,
    );
    return () => stop.abort();
  }, [code.qr]);
  return {
    left: code.left,
    share: code.left / QR_EVERY,
    modules: code.qr?.modules ?? "",
    isRenewing: code.isRenewing,
    isRead: code.readAt !== null,
    onSimulatedRead: simulatedCodeRead,
  };
};
