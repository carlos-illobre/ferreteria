// RF-US-06 (ADR-0030 §3): who the linked phone belongs to, for «Escanear con el celular» on the computer; null while
// no phone of the user has its channel open. The frame starts listening with the app, so a screen opened later
// still knows what the server said when the channel opened.
import { signal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import { getOwner, listenPresence } from "./linkedPhoneApi";

const isConnected = signal(false);
const owner = signal<string | null>(null);
let ownerAsked: Promise<void> | null = null;
let isWatching = false;

// Asked once per visit (again only if that failed).
const askOwner = (): void => {
  ownerAsked ??= getOwner().then(
    (name) => void (owner.value = name),
    () => void (ownerAsked = null),
  );
};

// Once per visit; it keeps the channel open while the screen is visible (listenServerEvent closes it when hidden).
export const watchLinkedPhone = (): void => {
  if (isWatching) return;
  isWatching = true;
  listenPresence((presence) => {
    isConnected.value = presence.isPhoneConnected;
    if (presence.isPhoneConnected) askOwner();
  });
};

export const useLinkedPhone = (): string | null => {
  useEffect(watchLinkedPhone, []);
  return isConnected.value ? owner.value : null;
};
