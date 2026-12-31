// RF-US-06: how the computer shows to connect a phone when none is: the frame's piece with a code
// (app/frame/ConnectPhone), given by app/main.tsx, since a business piece knows nothing of the sign-in.
import type { ComponentType } from "preact";

export interface ConnectPhoneProps {
  // What the phone is for, as its owner is told: «Conectá el tuyo y escaneá con él».
  todo: string;
  isLinked: boolean;
  // The phone is connected and its owner is done with it: it can be used.
  onLinked: () => void;
}

export const phoneConnect: { View: ComponentType<ConnectPhoneProps> | null } = { View: null };
