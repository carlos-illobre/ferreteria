// A layer that closes leaves at once for the app; a still copy of it plays the way out and goes away.
import type { RefObject } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { isMotionReduced } from "../../motion/isMotionReduced";

export interface Exit {
  // The class that holds the layer in place: the copy loses it to play the way out.
  isIn: string | undefined;
  // The way out, when it differs from the way in.
  isOut?: string | undefined;
  // When the copy goes away (the layer is removed after this).
  ms: number;
}

// The copy starts where the layer was: same scroll inside it.
const keepScroll = (from: Element, to: Element): void => {
  const copies = to.querySelectorAll("*");
  from.querySelectorAll("*").forEach((each, index) => {
    const copy = copies[index];
    if (each.scrollTop && copy) copy.scrollTop = each.scrollTop;
  });
};

// The copy keeps no id: while it plays out, a layer opened again has the same ids, and a label (for=) or a lookup by
// id would find the copy, which comes first, instead of the field of the layer now open.
const withoutIds = (copy: HTMLElement): void => {
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((each) => each.removeAttribute("id"));
};

// Cloning a field copies what was typed. A hidden field (a key, S3 PAN-4) keeps only as many dots as it showed: the
// same look on the way out, without the secret. A visible field already showed its text.
const withoutSecrets = (copy: HTMLElement): void => {
  copy.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach((field) => {
    field.value = "•".repeat(field.value.length);
  });
};

const playOut = (layer: HTMLElement, exit: Exit): void => {
  const copy = layer.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  withoutIds(copy);
  withoutSecrets(copy);
  layer.after(copy);
  keepScroll(layer, copy);
  // Flush the styles so the class change below runs as a transition.
  copy.getBoundingClientRect();
  if (exit.isIn) copy.classList.remove(exit.isIn);
  if (exit.isOut) copy.classList.add(exit.isOut);
  setTimeout(() => copy.remove(), exit.ms);
};

export const useExit = <T extends HTMLElement>(ref: RefObject<T | null>, exit: Exit): void => {
  useLayoutEffect(() => {
    const layer = ref.current;
    return () => {
      if (layer?.isConnected && !isMotionReduced()) playOut(layer, exit);
    };
  }, []);
};
