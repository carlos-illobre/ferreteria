// Mocks mode (ADR-0046): the user's phone is connected; the simulated camera reads for the computer
// (BarcodeScanner useScanRead), so nothing is asked nor heard.
import { linkedPhoneOwner } from "../../mocks/linkedPhoneOwner";
import type { ServerEvents } from "@shared/events/types";

const stop = (): void => undefined;

export const listenPresence = (listener: (presence: ServerEvents["presence"]) => void): (() => void) => {
  listener({ isPhoneConnected: true, isComputerConnected: true });
  return stop;
};

export const getOwner = async (): Promise<string> => linkedPhoneOwner;

export const askPhoneScan: (isOpen: boolean) => Promise<void> = async () => undefined;

export const listenScan: (listener: (code: string) => void) => () => void = () => stop;

export const listenPhoneScan: (listener: (isOpen: boolean) => void) => () => void = () => stop;

export const sendScan: (code: string, key: string) => Promise<void> = async () => undefined;
