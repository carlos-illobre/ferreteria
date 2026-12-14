import { viewTransition } from "@lib/motion/viewTransition";

// The thumbnail that opened the photo: the photo goes back into it (T3: added to the mockup's motion).
let thumb: Element | null = null;

const big = (): Element | null => document.querySelector("[data-photo-big]");
const shot = (): Element | null => document.querySelector("[data-photo-shot]");
const opener = (): Element | null => (thumb?.isConnected ? thumb : null);

// The tapped thumbnail grows into «La foto»; without a photo the camera opens as usual.
const open = (from: Element, show: () => void): void => {
  thumb = from;
  if (from.querySelector("img"))
    viewTransition(show, { types: ["photo"], morph: { from: () => from, to: big } });
  else show();
};

// Closing «La foto», it shrinks back into the thumbnail.
const close = (hide: () => void): void =>
  viewTransition(hide, { types: ["photo"], morph: { from: big, to: opener } });

// «Usar esta foto»: the new photo flies from the camera into the thumbnail.
const keep = (save: () => void): void =>
  viewTransition(save, { types: ["photo"], morph: { from: shot, to: opener } });

export const photoMorph = { open, close, keep };
