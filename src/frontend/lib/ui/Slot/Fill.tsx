import { createPortal, type ComponentChildren, type JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";

export interface FillProps {
  name: string;
  children: ComponentChildren;
}

// Renders a screen's content into the frame's Slot of the same name.
export const Fill = ({ name, children }: FillProps): JSX.Element | null => {
  const [slot, setSlot] = useState<Element | null>(null);
  useLayoutEffect(() => setSlot(document.querySelector(`[data-slot="${name}"]`)), [name]);
  return slot && createPortal(<>{children}</>, slot);
};
