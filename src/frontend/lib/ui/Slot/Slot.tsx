import type { JSX } from "preact";

export interface SlotProps {
  name: string;
  class?: string | undefined;
}

// A place in the frame that a screen fills with Fill (its own header actions). Empty, CSS can hide it.
export const Slot = ({ name, class: className }: SlotProps): JSX.Element => (
  <div class={className} data-slot={name} />
);
