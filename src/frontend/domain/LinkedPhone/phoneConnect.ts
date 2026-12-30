// RF-US-06: how the computer shows to connect a phone when none is: the frame's piece with the code of Ingreso
// (app/frame/ConnectPhone), given by app/main.tsx, since a business piece knows nothing of the sign-in.
import type { ComponentType } from "preact";

export interface ConnectPhoneProps {
  isLinked: boolean;
  // The phone is connected and its owner is done with it: it can scan.
  onLinked: () => void;
}

export const phoneConnect: { View: ComponentType<ConnectPhoneProps> | null } = { View: null };
